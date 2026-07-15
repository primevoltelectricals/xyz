"""Primevolt Electricals — Backend API
FastAPI + MongoDB + Resend + Razorpay + JWT admin. File storage lives in MongoDB GridFS
(no external/paid storage service required)."""
from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form, Request, Header, Depends, Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorGridFSBucket
from gridfs.errors import NoFile
import os
import uuid
import hmac
import hashlib
import logging
import asyncio
import secrets
import bcrypt
import jwt
import razorpay
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
import resend

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")
RECIPIENT_EMAIL = os.environ.get("RECIPIENT_EMAIL", "primevoltelectricals26@gmail.com")
APP_NAME = os.environ.get("APP_NAME", "primevolt-electricals")
RAZORPAY_KEY_ID = os.environ.get("RAZORPAY_KEY_ID", "")
RAZORPAY_KEY_SECRET = os.environ.get("RAZORPAY_KEY_SECRET", "")
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@primevolt.local")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "PrimeVolt@2026")
JWT_SECRET = os.environ.get("JWT_SECRET", "pv-secret")
JWT_EXPIRE_HOURS = int(os.environ.get("JWT_EXPIRE_HOURS", "24"))
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3000")

resend.api_key = RESEND_API_KEY

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]
fs_bucket = AsyncIOMotorGridFSBucket(db)

app = FastAPI(title="Primevolt Electricals API")
api_router = APIRouter(prefix="/api")

# ---------- Razorpay ----------
_rzp_client: Optional[razorpay.Client] = None

def rzp() -> razorpay.Client:
    global _rzp_client
    if _rzp_client is None:
        if not RAZORPAY_KEY_ID or not RAZORPAY_KEY_SECRET or RAZORPAY_KEY_SECRET.startswith("REPLACE_"):
            raise HTTPException(status_code=503, detail="Razorpay is not configured. Set RAZORPAY_KEY_SECRET in backend/.env")
        _rzp_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))
    return _rzp_client


# ---------- Object Storage (MongoDB GridFS — no external service needed) ----------
async def put_object(path: str, data: bytes, content_type: str) -> dict:
    # Remove any previous revisions with the same filename so re-uploads don't pile up
    async for old in fs_bucket.find({"filename": path}):
        await fs_bucket.delete(old._id)
    await fs_bucket.upload_from_stream(path, data, metadata={"content_type": content_type})
    return {"path": path}

async def get_object(path: str):
    try:
        stream = await fs_bucket.open_download_stream_by_name(path)
    except NoFile:
        raise HTTPException(status_code=404, detail="File not found")
    data = await stream.read()
    content_type = (stream.metadata or {}).get("content_type", "application/octet-stream")
    return data, content_type


# ---------- Auth ----------
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: str


class LoginRequest(BaseModel):
    email: str
    password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    password: str


class TokenResponse(BaseModel):
    token: str
    user: Dict[str, Any]


def _hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def _verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRE_HOURS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


async def _get_user_from_token(authorization: Optional[str]) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing token")
    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload.get("sub")}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


async def get_current_user(authorization: Optional[str] = Header(None)) -> dict:
    return await _get_user_from_token(authorization)


async def get_current_admin(authorization: Optional[str] = Header(None)) -> dict:
    user = await _get_user_from_token(authorization)
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


# ---------- Models ----------
class ContactCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str
    message: str


class ProductIn(BaseModel):
    name: str
    category: str
    description: str
    price: float
    image: str
    stock: int = 100
    unit: str = "piece"


class ProjectIn(BaseModel):
    title: str
    location: str
    scope: str
    tag: str
    image: str


class CartItem(BaseModel):
    product_id: str
    quantity: int


class OrderCreate(BaseModel):
    items: List[CartItem]
    customer_email: Optional[str] = None
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None


class OrderVerify(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


# ---------- Email helpers ----------
async def send_email_async(subject: str, html: str, to: Optional[str] = None) -> Optional[str]:
    if not RESEND_API_KEY:
        logger.warning("RESEND_API_KEY missing; skipping email")
        return None
    recipient = to or RECIPIENT_EMAIL
    params = {"from": f"Primevolt Website <{SENDER_EMAIL}>", "to": [recipient], "subject": subject, "html": html}
    try:
        result = await asyncio.to_thread(resend.Emails.send, params)
        return result.get("id") if isinstance(result, dict) else None
    except Exception as e:
        logger.error(f"Email send failed: {e}")
        return None


def quote_email_html(q: dict) -> str:
    file_line = f"<p><b>Attachment:</b> {q.get('file_name')} (stored at {q.get('file_path')})</p>" if q.get("file_path") else ""
    return f"""
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:auto">
      <h2 style="color:#1800AD">New Quotation Request</h2>
      <table cellpadding="8" style="border-collapse:collapse;width:100%;border:1px solid #eee">
        <tr><td><b>Name</b></td><td>{q['name']}</td></tr>
        <tr><td><b>Company</b></td><td>{q.get('company','')}</td></tr>
        <tr><td><b>Phone</b></td><td>{q['phone']}</td></tr>
        <tr><td><b>Email</b></td><td>{q['email']}</td></tr>
        <tr><td><b>Service</b></td><td>{q['service']}</td></tr>
        <tr><td><b>Location</b></td><td>{q['location']}</td></tr>
        <tr><td><b>Description</b></td><td>{q['description']}</td></tr>
      </table>
      {file_line}
      <p style="color:#94A3B8;font-size:12px">Sent from primevoltelectricals.com</p>
    </div>
    """


def contact_email_html(c: dict) -> str:
    return f"""
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:auto">
      <h2 style="color:#1800AD">New Contact Message</h2>
      <table cellpadding="8" style="border-collapse:collapse;width:100%;border:1px solid #eee">
        <tr><td><b>Name</b></td><td>{c['name']}</td></tr>
        <tr><td><b>Email</b></td><td>{c['email']}</td></tr>
        <tr><td><b>Phone</b></td><td>{c['phone']}</td></tr>
        <tr><td><b>Message</b></td><td>{c['message']}</td></tr>
      </table>
    </div>
    """


# ---------- Seed data ----------
SEED_PRODUCTS: List[dict] = [
    {"name": "Polycab 1.5 sqmm FR Copper Wire (90m)", "category": "Wires & Cables", "description": "Flame-retardant PVC insulated single core copper wire for domestic wiring. ISI marked, 90 meter coil.", "price": 1650.0, "image": "https://images.unsplash.com/photo-1635335874521-7987db781153", "unit": "coil"},
    {"name": "Havells 2.5 sqmm Copper Wire (90m)", "category": "Wires & Cables", "description": "Heavy-duty 2.5 sqmm FR PVC copper wire ideal for power circuits and AC points.", "price": 2450.0, "image": "https://images.unsplash.com/photo-1635335874521-7987db781153", "unit": "coil"},
    {"name": "LT XLPE Armoured Cable 3.5C x 25 sqmm", "category": "Wires & Cables", "description": "Underground armoured LT cable for industrial power distribution. Per meter.", "price": 485.0, "image": "https://images.unsplash.com/photo-1635335874521-7987db781153", "unit": "meter"},
    {"name": "Legrand Myrius 16A Modular Switch", "category": "Switches & Sockets", "description": "Premium modular 1-way 16A switch, white finish. Fits standard plates.", "price": 165.0, "image": "https://images.pexels.com/photos/430208/pexels-photo-430208.jpeg", "unit": "piece"},
    {"name": "Anchor Roma Modular 6-Module Plate", "category": "Switches & Sockets", "description": "6-module cover plate with mounting frame. Polycarbonate, scratch resistant.", "price": 340.0, "image": "https://images.pexels.com/photos/430208/pexels-photo-430208.jpeg", "unit": "piece"},
    {"name": "Schneider 32A DP MCB C-Curve", "category": "MCBs & Distribution", "description": "Double-pole miniature circuit breaker, 10kA breaking capacity, IEC certified.", "price": 720.0, "image": "https://images.unsplash.com/photo-1544724569-5f546fd6f2b5", "unit": "piece"},
    {"name": "L&T 8-Way SPN Distribution Board", "category": "MCBs & Distribution", "description": "Single phase & neutral MCB distribution board with metal enclosure and door.", "price": 2890.0, "image": "https://images.unsplash.com/photo-1544724569-5f546fd6f2b5", "unit": "piece"},
    {"name": "Siemens 63A 4P MCCB", "category": "MCBs & Distribution", "description": "Molded case circuit breaker for industrial panels. 4-pole, 25kA Icu.", "price": 8450.0, "image": "https://images.unsplash.com/photo-1544724569-5f546fd6f2b5", "unit": "piece"},
    {"name": "GI Perforated Cable Tray 300mm x 2.5m", "category": "Conduits & Trays", "description": "Hot-dip galvanized perforated cable tray, 300mm width, 2.5m length. Powder coated finish available.", "price": 1980.0, "image": "https://images.unsplash.com/photo-1556695736-d287caebc48e", "unit": "length"},
    {"name": "MS Conduit Pipe 25mm (3m)", "category": "Conduits & Trays", "description": "Heavy-duty MS conduit pipe with ISI mark, black enamel finish, threaded ends.", "price": 285.0, "image": "https://images.unsplash.com/photo-1556695736-d287caebc48e", "unit": "length"},
    {"name": "PVC Flexible Conduit 25mm (30m)", "category": "Conduits & Trays", "description": "Corrugated PVC flexible conduit for concealed wiring, 30m roll.", "price": 640.0, "image": "https://images.unsplash.com/photo-1556695736-d287caebc48e", "unit": "roll"},
    {"name": "Hikvision 5MP Dome CCTV Camera", "category": "CCTV & Security", "description": "Turbo HD 5MP indoor/outdoor dome camera, IR night vision up to 20m, IP67 rated.", "price": 2650.0, "image": "https://images.pexels.com/photos/96612/pexels-photo-96612.jpeg", "unit": "piece"},
    {"name": "CP Plus 8-Channel DVR", "category": "CCTV & Security", "description": "H.265+ digital video recorder supporting up to 5MP cameras, mobile monitoring.", "price": 6850.0, "image": "https://images.pexels.com/photos/96612/pexels-photo-96612.jpeg", "unit": "piece"},
    {"name": "Dahua 4MP IP Bullet Camera", "category": "CCTV & Security", "description": "PoE-powered 4MP IP camera with 30m IR range, H.265, WDR.", "price": 4290.0, "image": "https://images.pexels.com/photos/96612/pexels-photo-96612.jpeg", "unit": "piece"},
    {"name": "ABC Dry Powder Fire Extinguisher 6kg", "category": "Fire Safety", "description": "IS-15683 certified ABC fire extinguisher for commercial and industrial use.", "price": 2850.0, "image": "https://images.unsplash.com/photo-1687552626877-f4596995931c", "unit": "piece"},
    {"name": "Addressable Smoke Detector", "category": "Fire Safety", "description": "Photoelectric addressable smoke detector, connects to fire alarm loop.", "price": 3450.0, "image": "https://images.unsplash.com/photo-1687552626877-f4596995931c", "unit": "piece"},
    {"name": "Fire Hydrant Landing Valve 63mm", "category": "Fire Safety", "description": "Gunmetal single outlet landing valve, ISI marked, for fire hydrant systems.", "price": 4650.0, "image": "https://images.unsplash.com/photo-1687552626877-f4596995931c", "unit": "piece"},
    {"name": "Ductable AHU Blower Motor 3HP", "category": "HVAC Components", "description": "Three-phase induction motor for air handling units, IE2 efficiency.", "price": 14500.0, "image": "https://images.unsplash.com/photo-1573838886533-c90767b6e60e", "unit": "piece"},
    {"name": "GI Round Duct 300mm x 3m", "category": "HVAC Components", "description": "Spiral galvanized iron round duct for HVAC ventilation systems.", "price": 1250.0, "image": "https://images.unsplash.com/photo-1573838886533-c90767b6e60e", "unit": "length"},
    {"name": "Fluke 117 Digital Multimeter", "category": "Tools & Instruments", "description": "True-RMS electrician's multimeter with non-contact voltage detection.", "price": 18900.0, "image": "https://images.unsplash.com/photo-1768677903496-becc4be07258", "unit": "piece"},
    {"name": "Kearney Cable Cutter (Heavy Duty)", "category": "Tools & Instruments", "description": "Ratcheting cable cutter for up to 240 sqmm copper/aluminium cables.", "price": 3450.0, "image": "https://images.unsplash.com/photo-1768677903496-becc4be07258", "unit": "piece"},
    {"name": "Insulated Screwdriver Set (7pc)", "category": "Tools & Instruments", "description": "VDE-certified 1000V insulated screwdrivers for live electrical work.", "price": 1650.0, "image": "https://images.unsplash.com/photo-1768677903496-becc4be07258", "unit": "set"},
]

SEED_PROJECTS: List[dict] = [
    {"title": "Narendra Modi Stadium", "location": "Motera, Ahmedabad", "scope": "Electrical infrastructure works", "tag": "Sports Infrastructure", "image": "https://images.unsplash.com/photo-1676746424139-77f8bd8922a8"},
    {"title": "Mumbai–Ahmedabad Metro", "location": "Ahmedabad Corridor", "scope": "Metro corridor electricals & cable systems", "tag": "Metro / Transit", "image": "https://images.unsplash.com/photo-1556695736-d287caebc48e"},
    {"title": "Godrej Project", "location": "Ahmedabad", "scope": "MEPF & industrial wiring works", "tag": "Industrial", "image": "https://images.unsplash.com/photo-1544724569-5f546fd6f2b5"},
    {"title": "Ahmedabad Airport Electrical Works", "location": "Ahmedabad, Gujarat", "scope": "Airport terminal electrical fit-out & panel installation", "tag": "Aviation", "image": "https://images.unsplash.com/photo-1573838886533-c90767b6e60e"},
    {"title": "Dholera Smart City", "location": "Dholera SIR, Gujarat", "scope": "Infrastructure electrical works", "tag": "Infrastructure", "image": "https://images.unsplash.com/photo-1768677903496-becc4be07258"},
    {"title": "Jaipur Airport", "location": "Jaipur, Rajasthan", "scope": "Airport terminal electrical works", "tag": "Aviation", "image": "https://images.unsplash.com/photo-1687552626877-f4596995931c"},
    {"title": "Commercial Tower — SG Highway", "location": "Ahmedabad", "scope": "MEPF & HVAC installation for high-rise commercial", "tag": "Commercial", "image": "https://images.unsplash.com/photo-1573838886533-c90767b6e60e"},
    {"title": "Industrial Park Wiring", "location": "Sanand, Gujarat", "scope": "Factory power distribution & cable trays", "tag": "Industrial", "image": "https://images.unsplash.com/photo-1544724569-5f546fd6f2b5"},
    {"title": "Warehouse CCTV & Fire Systems", "location": "Naroda, Ahmedabad", "scope": "CCTV, hydrant & fire alarm systems", "tag": "Infrastructure", "image": "https://images.unsplash.com/photo-1687552626877-f4596995931c"},
    {"title": "Residential Township MEPF", "location": "Gandhinagar, Gujarat", "scope": "Full MEPF for township phase-1", "tag": "Commercial", "image": "https://images.unsplash.com/photo-1635335874521-7987db781153"},
]


def _slugify(s: str) -> str:
    return "".join(c if c.isalnum() else "-" for c in s.lower()).strip("-")


async def seed_products():
    if await db.products.count_documents({}) > 0:
        return
    docs = []
    for p in SEED_PRODUCTS:
        docs.append({
            "id": str(uuid.uuid4()),
            "name": p["name"],
            "slug": _slugify(p["name"]),
            "category": p["category"],
            "description": p["description"],
            "price": p["price"],
            "image": p["image"],
            "stock": 100,
            "unit": p.get("unit", "piece"),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    await db.products.insert_many(docs)
    logger.info(f"Seeded {len(docs)} products")


async def seed_projects():
    if await db.projects.count_documents({}) > 0:
        return
    docs = []
    for i, p in enumerate(SEED_PROJECTS):
        docs.append({
            "id": str(uuid.uuid4()),
            "slug": _slugify(p["title"]),
            "title": p["title"],
            "location": p["location"],
            "scope": p["scope"],
            "tag": p["tag"],
            "image": p["image"],
            "order": i,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    await db.projects.insert_many(docs)
    logger.info(f"Seeded {len(docs)} projects")


# ---------- Public Routes ----------
@api_router.get("/")
async def root():
    return {"message": "Primevolt Electricals API", "status": "ok"}


@api_router.post("/quote")
async def create_quote(
    name: str = Form(...),
    company: str = Form(""),
    phone: str = Form(...),
    email: str = Form(...),
    service: str = Form(...),
    location: str = Form(...),
    description: str = Form(...),
    file: Optional[UploadFile] = File(None),
):
    file_path = None
    file_name = None
    if file and file.filename:
        ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else "bin"
        if ext not in {"pdf", "png", "jpg", "jpeg", "webp", "dwg", "dxf", "doc", "docx", "xls", "xlsx", "zip"}:
            raise HTTPException(status_code=400, detail="Unsupported file type")
        data = await file.read()
        if len(data) > 20 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File exceeds 20MB")
        path = f"{APP_NAME}/quotes/{uuid.uuid4()}.{ext}"
        try:
            result = await put_object(path, data, file.content_type or "application/octet-stream")
            file_path = result["path"]
            file_name = file.filename
        except Exception as e:
            logger.error(f"File upload failed: {e}")

    doc = {
        "id": str(uuid.uuid4()), "name": name, "company": company, "phone": phone, "email": email,
        "service": service, "location": location, "description": description,
        "file_path": file_path, "file_name": file_name, "status": "new",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.quotes.insert_one(doc)
    email_id = await send_email_async(f"New Quotation - {name} ({service})", quote_email_html(doc))
    return {"id": doc["id"], "email_sent": bool(email_id)}


@api_router.post("/contact")
async def create_contact(payload: ContactCreate):
    doc = {
        "id": str(uuid.uuid4()), "name": payload.name, "email": payload.email, "phone": payload.phone,
        "message": payload.message, "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.contacts.insert_one(doc)
    email_id = await send_email_async(f"New Contact Message - {payload.name}", contact_email_html(doc))
    return {"id": doc["id"], "email_sent": bool(email_id)}


# --- Products (public) ---
@api_router.get("/products")
async def list_products(category: Optional[str] = None, q: Optional[str] = None):
    query: Dict[str, Any] = {}
    if category and category != "All":
        query["category"] = category
    if q:
        query["name"] = {"$regex": q, "$options": "i"}
    return await db.products.find(query, {"_id": 0}).to_list(500)


@api_router.get("/products/categories")
async def list_categories():
    return sorted(await db.products.distinct("category"))


@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    p = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    return p


# --- Projects (public) ---
@api_router.get("/projects")
async def list_projects():
    return await db.projects.find({}, {"_id": 0}).sort("order", 1).to_list(500)


@api_router.get("/projects/tags")
async def list_project_tags():
    return sorted(await db.projects.distinct("tag"))


# ---------- Auth ----------
async def seed_admin():
    target_email = ADMIN_EMAIL.lower()
    # Demote any previous admin(s) that aren't the target — keeps a single admin at ADMIN_EMAIL
    await db.users.update_many(
        {"role": "admin", "email": {"$ne": target_email}},
        {"$set": {"role": "customer"}},
    )
    existing = await db.users.find_one({"email": target_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": target_email,
            "name": "Site Owner",
            "password_hash": _hash_password(ADMIN_PASSWORD),
            "role": "admin",
            "picture": None,
            "google_id": None,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info(f"Seeded admin user: {target_email}")
        return
    # Ensure role is admin (in case this user was previously a customer, e.g. via Google-first sign-in)
    updates = {"role": "admin"}
    # Keep fallback password in sync so email/password login still works as a backup
    if not existing.get("password_hash") or not _verify_password(ADMIN_PASSWORD, existing.get("password_hash", "")):
        updates["password_hash"] = _hash_password(ADMIN_PASSWORD)
    await db.users.update_one({"email": target_email}, {"$set": updates})


def _sanitize_user(u: dict) -> dict:
    out = {k: v for k, v in u.items() if k not in ("_id", "password_hash")}
    return out


@api_router.post("/auth/register", response_model=TokenResponse)
async def register(payload: RegisterRequest):
    email = payload.email.lower().strip()
    if len(payload.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=409, detail="Email already registered")
    doc = {
        "id": str(uuid.uuid4()),
        "email": email,
        "name": payload.name.strip() or email.split("@")[0],
        "password_hash": _hash_password(payload.password),
        "role": "customer",
        "picture": None,
        "google_id": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(doc)
    return TokenResponse(token=create_token(doc["id"], doc["email"], doc["role"]), user=_sanitize_user(doc))


@api_router.post("/auth/login", response_model=TokenResponse)
async def login(payload: LoginRequest):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not user.get("password_hash") or not _verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return TokenResponse(token=create_token(user["id"], user["email"], user["role"]), user=_sanitize_user(user))


@api_router.post("/auth/forgot-password")
async def forgot_password(payload: ForgotPasswordRequest):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    # Always return success (don't leak whether email exists)
    if user:
        token = secrets.token_urlsafe(32)
        await db.password_reset_tokens.insert_one({
            "token": token,
            "user_id": user["id"],
            "email": email,
            "used": False,
            "expires_at": datetime.now(timezone.utc) + timedelta(hours=1),
            "created_at": datetime.now(timezone.utc),
        })
        reset_link = f"{FRONTEND_URL.rstrip('/')}/reset-password?token={token}"
        html = f"""
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px">
          <h2 style="color:#0B132B">Reset your PrimeVolt password</h2>
          <p style="color:#4B5563">Hi {user.get('name', '')}, click the button below to set a new password. This link expires in 1 hour.</p>
          <p style="margin:24px 0"><a href="{reset_link}" style="background:#D4AF37;color:#0B132B;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600">Reset password</a></p>
          <p style="color:#94A3B8;font-size:12px">Or paste this link: {reset_link}</p>
        </div>
        """
        await send_email_async(subject="Reset your PrimeVolt password", html=html, to=email)
    return {"sent": True}


@api_router.post("/auth/reset-password", response_model=TokenResponse)
async def reset_password(payload: ResetPasswordRequest):
    if len(payload.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    tok = await db.password_reset_tokens.find_one({"token": payload.token})
    if not tok or tok.get("used"):
        raise HTTPException(status_code=400, detail="Invalid or already used token")
    exp = tok["expires_at"]
    if isinstance(exp, str):
        exp = datetime.fromisoformat(exp)
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Token expired")
    user = await db.users.find_one({"id": tok["user_id"]})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    await db.users.update_one({"id": user["id"]}, {"$set": {"password_hash": _hash_password(payload.password)}})
    await db.password_reset_tokens.update_one({"token": payload.token}, {"$set": {"used": True, "used_at": datetime.now(timezone.utc)}})
    user = await db.users.find_one({"id": user["id"]})
    return TokenResponse(token=create_token(user["id"], user["email"], user["role"]), user=_sanitize_user(user))


@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


# ---------- Admin: Products ----------
@api_router.post("/admin/products")
async def admin_create_product(p: ProductIn, admin: str = Depends(get_current_admin)):
    doc = {
        "id": str(uuid.uuid4()), "slug": _slugify(p.name),
        "name": p.name, "category": p.category, "description": p.description,
        "price": float(p.price), "image": p.image, "stock": int(p.stock), "unit": p.unit,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.products.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.put("/admin/products/{product_id}")
async def admin_update_product(product_id: str, p: ProductIn, admin: str = Depends(get_current_admin)):
    existing = await db.products.find_one({"id": product_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Product not found")
    update = {"name": p.name, "slug": _slugify(p.name), "category": p.category, "description": p.description,
              "price": float(p.price), "image": p.image, "stock": int(p.stock), "unit": p.unit,
              "updated_at": datetime.now(timezone.utc).isoformat()}
    await db.products.update_one({"id": product_id}, {"$set": update})
    doc = await db.products.find_one({"id": product_id}, {"_id": 0})
    return doc


@api_router.delete("/admin/products/{product_id}")
async def admin_delete_product(product_id: str, admin: str = Depends(get_current_admin)):
    r = await db.products.delete_one({"id": product_id})
    if r.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"deleted": True}


# ---------- Admin: Projects ----------
@api_router.post("/admin/projects")
async def admin_create_project(p: ProjectIn, admin: str = Depends(get_current_admin)):
    count = await db.projects.count_documents({})
    doc = {
        "id": str(uuid.uuid4()), "slug": _slugify(p.title),
        "title": p.title, "location": p.location, "scope": p.scope, "tag": p.tag,
        "image": p.image, "order": count,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.projects.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.put("/admin/projects/{project_id}")
async def admin_update_project(project_id: str, p: ProjectIn, admin: str = Depends(get_current_admin)):
    if not await db.projects.find_one({"id": project_id}):
        raise HTTPException(status_code=404, detail="Project not found")
    update = {"title": p.title, "slug": _slugify(p.title), "location": p.location, "scope": p.scope,
              "tag": p.tag, "image": p.image, "updated_at": datetime.now(timezone.utc).isoformat()}
    await db.projects.update_one({"id": project_id}, {"$set": update})
    return await db.projects.find_one({"id": project_id}, {"_id": 0})


@api_router.delete("/admin/projects/{project_id}")
async def admin_delete_project(project_id: str, admin: str = Depends(get_current_admin)):
    r = await db.projects.delete_one({"id": project_id})
    if r.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"deleted": True}


# --- Admin uploads ---
@api_router.post("/admin/upload")
async def admin_upload(file: UploadFile = File(...), admin: str = Depends(get_current_admin)):
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else "bin"
    if ext not in {"png", "jpg", "jpeg", "webp", "gif"}:
        raise HTTPException(status_code=400, detail="Only images allowed")
    data = await file.read()
    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds 10MB")
    path = f"{APP_NAME}/admin/{uuid.uuid4()}.{ext}"
    result = await put_object(path, data, file.content_type or "image/jpeg")
    return {"path": result["path"], "url": f"/api/files/{result['path']}"}


@api_router.get("/files/{path:path}")
async def download_file(path: str):
    try:
        data, ctype = await get_object(path)
        return Response(content=data, media_type=ctype)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=404, detail=f"File not found: {e}")


# ---------- Razorpay Checkout ----------
@api_router.post("/checkout/order")
async def create_order(payload: OrderCreate):
    if not payload.items:
        raise HTTPException(status_code=400, detail="Cart is empty")
    total_paise = 0
    line_items = []
    for item in payload.items:
        product = await db.products.find_one({"id": item.product_id}, {"_id": 0})
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")
        qty = max(1, int(item.quantity))
        subtotal_paise = int(round(float(product["price"]) * 100)) * qty
        total_paise += subtotal_paise
        line_items.append({"product_id": product["id"], "name": product["name"], "price": float(product["price"]), "quantity": qty})
    if total_paise <= 0:
        raise HTTPException(status_code=400, detail="Invalid total")

    order_id_local = str(uuid.uuid4())[:8]
    rzp_order: Optional[dict] = None
    try:
        rzp_order = await asyncio.to_thread(rzp().order.create, {
            "amount": total_paise,
            "currency": "INR",
            "receipt": f"pv_{order_id_local}",
            "payment_capture": 1,
            "notes": {"customer_email": payload.customer_email or "", "customer_name": payload.customer_name or ""},
        })
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Razorpay order failed: {e}")
        raise HTTPException(status_code=502, detail=f"Payment gateway error: {e}")

    tx = {
        "id": str(uuid.uuid4()), "razorpay_order_id": rzp_order["id"], "razorpay_payment_id": None,
        "amount": total_paise / 100.0, "currency": "INR", "items": line_items,
        "customer_email": payload.customer_email, "customer_name": payload.customer_name, "customer_phone": payload.customer_phone,
        "payment_status": "initiated", "status": rzp_order.get("status", "created"),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.payment_transactions.insert_one(tx)
    return {
        "order_id": rzp_order["id"],
        "amount": total_paise,
        "currency": "INR",
        "key_id": RAZORPAY_KEY_ID,
        "customer": {"name": payload.customer_name, "email": payload.customer_email, "phone": payload.customer_phone},
    }


@api_router.post("/checkout/verify")
async def verify_payment(payload: OrderVerify):
    body = f"{payload.razorpay_order_id}|{payload.razorpay_payment_id}"
    expected = hmac.new(RAZORPAY_KEY_SECRET.encode(), body.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, payload.razorpay_signature):
        await db.payment_transactions.update_one(
            {"razorpay_order_id": payload.razorpay_order_id},
            {"$set": {"payment_status": "failed", "status": "signature_mismatch"}},
        )
        raise HTTPException(status_code=400, detail="Signature verification failed")

    tx = await db.payment_transactions.find_one({"razorpay_order_id": payload.razorpay_order_id}, {"_id": 0})
    if not tx:
        raise HTTPException(status_code=404, detail="Order not found")

    already = tx.get("payment_status") == "paid"
    await db.payment_transactions.update_one(
        {"razorpay_order_id": payload.razorpay_order_id},
        {"$set": {"payment_status": "paid", "razorpay_payment_id": payload.razorpay_payment_id, "status": "captured",
                  "paid_at": datetime.now(timezone.utc).isoformat()}},
    )
    if not already:
        items_html = "".join([f"<tr><td>{i['name']}</td><td>{i['quantity']}</td><td>Rs {i['price']:.2f}</td></tr>" for i in tx.get("items", [])])
        html = f"""
        <div style="font-family:Arial,sans-serif">
          <h2 style="color:#1800AD">New Store Order (Paid via Razorpay)</h2>
          <p><b>Customer:</b> {tx.get('customer_name','')} — {tx.get('customer_email','')} — {tx.get('customer_phone','')}</p>
          <p><b>Amount:</b> Rs {tx['amount']:.2f} INR</p>
          <p><b>Razorpay Order:</b> {payload.razorpay_order_id}<br/><b>Payment ID:</b> {payload.razorpay_payment_id}</p>
          <table cellpadding="6" border="1" style="border-collapse:collapse"><tr><th>Item</th><th>Qty</th><th>Price</th></tr>{items_html}</table>
        </div>
        """
        await send_email_async(f"New Paid Order - Rs {tx['amount']:.2f}", html)
    return {"payment_status": "paid"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    # Indexes
    try:
        await db.users.create_index("email", unique=True)
        await db.password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)
    except Exception as e:
        logger.warning(f"Index create warn: {e}")
    await seed_admin()
    await seed_products()
    await seed_projects()


@app.on_event("shutdown")
async def on_shutdown():
    client.close()
