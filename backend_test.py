"""Backend integration tests for Primevolt Electricals API.
Iteration 5 — Admin identity changed to primevoltelectricals26@gmail.com; old admin removed.
"""
import os
import time
import uuid
import pytest
import requests
from datetime import datetime, timezone, timedelta
from dotenv import load_dotenv

load_dotenv("/app/backend/.env")

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL") or open("/app/frontend/.env").read().split("REACT_APP_BACKEND_URL=")[1].split("\n")[0].strip()
BASE_URL = BASE_URL.rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "primevoltelectricals26@gmail.com"
ADMIN_PASSWORD = "PrimeVolt@2026"
OLD_ADMIN_EMAIL = "admin@primevolt.local"


@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def admin_token(session):
    r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"admin login failed: {r.status_code} {r.text}"
    data = r.json()
    assert "token" in data and "user" in data
    assert data["user"]["email"].lower() == ADMIN_EMAIL.lower()
    assert data["user"]["role"] == "admin"
    return data["token"]


@pytest.fixture(scope="session")
def auth_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


@pytest.fixture(scope="session")
def customer_email():
    return f"test.customer.{int(time.time())}.{uuid.uuid4().hex[:6]}@example.com"


@pytest.fixture(scope="session")
def customer_credentials(session, customer_email):
    """Register a fresh customer and return token + user."""
    payload = {"email": customer_email, "password": "CustPass123", "name": "TEST Customer"}
    r = session.post(f"{API}/auth/register", json=payload)
    assert r.status_code == 200, f"customer register failed: {r.status_code} {r.text}"
    data = r.json()
    return {"token": data["token"], "user": data["user"], "password": payload["password"]}


@pytest.fixture(scope="session", autouse=True)
def cleanup_test_users(customer_email):
    """After all tests, delete any TEST customer accounts we created."""
    yield
    # Best-effort cleanup via direct Mongo
    try:
        from motor.motor_asyncio import AsyncIOMotorClient
        import asyncio
        mongo_url = os.environ.get("MONGO_URL")
        db_name = os.environ.get("DB_NAME")
        if mongo_url and db_name:
            async def cleanup():
                c = AsyncIOMotorClient(mongo_url)
                await c[db_name].users.delete_many({"email": {"$regex": "^test\\.customer\\..*@example\\.com$"}})
                await c[db_name].users.delete_many({"email": {"$regex": "^testreg\\..*@example\\.com$"}})
                await c[db_name].password_reset_tokens.delete_many({"email": {"$regex": "^test\\.customer\\..*@example\\.com$"}})
                c.close()
            asyncio.get_event_loop().run_until_complete(cleanup()) if not asyncio.get_event_loop().is_running() else None
    except Exception as e:
        print(f"cleanup skipped: {e}")


# ---------- Health ----------
class TestHealth:
    def test_root(self, session):
        r = session.get(f"{API}/")
        assert r.status_code == 200
        assert r.json().get("status") == "ok"


# ---------- Products (regression) ----------
class TestProducts:
    def test_list_products_seeded(self, session):
        r = session.get(f"{API}/products")
        assert r.status_code == 200
        products = r.json()
        assert isinstance(products, list) and len(products) >= 22
        for p in products[:3]:
            assert "id" in p and "name" in p and "_id" not in p

    def test_categories(self, session):
        r = session.get(f"{API}/products/categories")
        assert r.status_code == 200
        cats = r.json()
        assert isinstance(cats, list) and len(cats) >= 5


# ---------- Projects (regression) ----------
class TestProjects:
    def test_list_projects(self, session):
        r = session.get(f"{API}/projects")
        assert r.status_code == 200
        projects = r.json()
        assert isinstance(projects, list) and len(projects) >= 10

    def test_project_tags(self, session):
        r = session.get(f"{API}/projects/tags")
        assert r.status_code == 200
        assert isinstance(r.json(), list)


# ---------- Auth: Register ----------
class TestAuthRegister:
    def test_register_success(self, session):
        email = f"testreg.{uuid.uuid4().hex[:8]}@example.com"
        r = session.post(f"{API}/auth/register", json={
            "email": email, "password": "GoodPass123", "name": "TEST New"
        })
        assert r.status_code == 200, r.text
        d = r.json()
        assert "token" in d and "user" in d
        assert d["user"]["email"] == email
        assert d["user"]["role"] == "customer"
        assert "password_hash" not in d["user"]
        assert "_id" not in d["user"]

    def test_register_duplicate(self, session, customer_credentials):
        # Try to register again with same email
        r = session.post(f"{API}/auth/register", json={
            "email": customer_credentials["user"]["email"],
            "password": "AnotherPass123",
            "name": "Dup",
        })
        assert r.status_code == 409

    def test_register_short_password(self, session):
        r = session.post(f"{API}/auth/register", json={
            "email": f"testreg.short.{uuid.uuid4().hex[:6]}@example.com",
            "password": "short",
            "name": "S",
        })
        assert r.status_code == 400


# ---------- Auth: Login ----------
class TestAuthLogin:
    def test_admin_login(self, session):
        r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        d = r.json()
        assert d["user"]["role"] == "admin"
        assert d["user"]["email"].lower() == ADMIN_EMAIL.lower()

    def test_customer_login(self, session, customer_credentials):
        r = session.post(f"{API}/auth/login", json={
            "email": customer_credentials["user"]["email"],
            "password": customer_credentials["password"],
        })
        assert r.status_code == 200
        d = r.json()
        assert d["user"]["role"] == "customer"

    def test_login_wrong_password(self, session):
        r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrongpass"})
        assert r.status_code == 401

    def test_login_unknown_email(self, session):
        r = session.post(f"{API}/auth/login", json={"email": "no-such@primevolt.local", "password": "whatever"})
        assert r.status_code == 401


# ---------- Auth: /me ----------
class TestAuthMe:
    def test_me_with_admin_token(self, session, auth_headers):
        r = session.get(f"{API}/auth/me", headers=auth_headers)
        assert r.status_code == 200
        u = r.json()
        assert u["email"].lower() == ADMIN_EMAIL.lower()
        assert u["role"] == "admin"
        assert "password_hash" not in u
        assert "_id" not in u
        assert "id" in u and "name" in u

    def test_me_with_customer_token(self, session, customer_credentials):
        headers = {"Authorization": f"Bearer {customer_credentials['token']}"}
        r = session.get(f"{API}/auth/me", headers=headers)
        assert r.status_code == 200
        assert r.json()["role"] == "customer"

    def test_me_no_token(self, session):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401


# ---------- Auth: Forgot & Reset password ----------
class TestForgotReset:
    def test_forgot_existing(self, session, customer_credentials):
        r = session.post(f"{API}/auth/forgot-password", json={
            "email": customer_credentials["user"]["email"]
        })
        assert r.status_code == 200
        assert r.json().get("sent") is True

    def test_forgot_nonexistent_still_sent(self, session):
        r = session.post(f"{API}/auth/forgot-password", json={
            "email": f"nope.{uuid.uuid4().hex[:6]}@example.com"
        })
        assert r.status_code == 200
        assert r.json().get("sent") is True

    def test_reset_password_flow(self, session):
        """Full flow: register -> insert token directly -> reset -> verify login."""
        # Register a fresh user
        email = f"test.customer.reset.{uuid.uuid4().hex[:6]}@example.com"
        r = session.post(f"{API}/auth/register", json={
            "email": email, "password": "OrigPass123", "name": "Reset Tester"
        })
        assert r.status_code == 200
        user_id = r.json()["user"]["id"]

        # Trigger forgot-password to get real token created
        r = session.post(f"{API}/auth/forgot-password", json={"email": email})
        assert r.status_code == 200

        # Fetch the token directly from Mongo
        from pymongo import MongoClient
        mongo_url = os.environ["MONGO_URL"]
        db_name = os.environ["DB_NAME"]
        c = MongoClient(mongo_url)
        tok_doc = c[db_name].password_reset_tokens.find_one({"user_id": user_id, "used": False})
        assert tok_doc is not None, "no reset token found in db"
        token = tok_doc["token"]

        # Invalid token
        r = session.post(f"{API}/auth/reset-password", json={"token": "garbage", "password": "NewPass1234"})
        assert r.status_code == 400

        # Short password
        r = session.post(f"{API}/auth/reset-password", json={"token": token, "password": "short"})
        assert r.status_code == 400

        # Success
        r = session.post(f"{API}/auth/reset-password", json={"token": token, "password": "NewPass1234"})
        assert r.status_code == 200, r.text
        d = r.json()
        assert "token" in d and d["user"]["email"] == email

        # Reused token now fails
        r = session.post(f"{API}/auth/reset-password", json={"token": token, "password": "NewPass1234"})
        assert r.status_code == 400

        # Old password fails
        r = session.post(f"{API}/auth/login", json={"email": email, "password": "OrigPass123"})
        assert r.status_code == 401

        # New password works
        r = session.post(f"{API}/auth/login", json={"email": email, "password": "NewPass1234"})
        assert r.status_code == 200

        # Insert an EXPIRED token and verify it fails
        expired_token = uuid.uuid4().hex
        c[db_name].password_reset_tokens.insert_one({
            "token": expired_token,
            "user_id": user_id,
            "email": email,
            "used": False,
            "expires_at": datetime.now(timezone.utc) - timedelta(hours=2),
            "created_at": datetime.now(timezone.utc) - timedelta(hours=3),
        })
        r = session.post(f"{API}/auth/reset-password", json={"token": expired_token, "password": "AnotherPass1"})
        assert r.status_code == 400
        c.close()



# ---------- Admin endpoints: role enforcement ----------
class TestAdminAuthEnforcement:
    def test_no_token_401(self, session):
        r = requests.post(f"{API}/admin/products", json={
            "name": "TEST_UNAUTH", "category": "TEST", "description": "d", "price": 1.0, "image": "x"
        })
        assert r.status_code == 401

    def test_customer_token_403(self, session, customer_credentials):
        headers = {"Authorization": f"Bearer {customer_credentials['token']}", "Content-Type": "application/json"}
        r = requests.post(f"{API}/admin/products", json={
            "name": "TEST_CUSTOMER_TRY", "category": "TEST", "description": "d", "price": 1.0, "image": "x"
        }, headers=headers)
        assert r.status_code == 403


# ---------- Admin Products CRUD (regression w/ new admin token) ----------
class TestAdminProducts:
    def test_crud_flow(self, session, auth_headers):
        payload = {
            "name": f"TEST_Product_{uuid.uuid4().hex[:6]}",
            "category": "TEST_CATEGORY",
            "description": "Automated test product",
            "price": 100.0,
            "image": "https://images.unsplash.com/photo-1544724569-5f546fd6f2b5",
            "stock": 10, "unit": "piece",
        }
        r = requests.post(f"{API}/admin/products", json=payload, headers=auth_headers)
        assert r.status_code == 200, r.text
        pid = r.json()["id"]

        r = requests.get(f"{API}/products/{pid}")
        assert r.status_code == 200

        payload["price"] = 999.0
        r = requests.put(f"{API}/admin/products/{pid}", json=payload, headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["price"] == 999.0

        r = requests.delete(f"{API}/admin/products/{pid}", headers=auth_headers)
        assert r.status_code == 200

        r = requests.get(f"{API}/products/{pid}")
        assert r.status_code == 404


# ---------- Admin Projects CRUD (regression) ----------
class TestAdminProjects:
    def test_crud_flow(self, session, auth_headers):
        payload = {
            "title": f"TEST_Project_{uuid.uuid4().hex[:6]}",
            "location": "Test City", "scope": "Test scope", "tag": "TEST_TAG",
            "image": "https://images.unsplash.com/photo-1544724569-5f546fd6f2b5",
        }
        r = requests.post(f"{API}/admin/projects", json=payload, headers=auth_headers)
        assert r.status_code == 200
        pid = r.json()["id"]

        payload["title"] = payload["title"] + "_UPD"
        r = requests.put(f"{API}/admin/projects/{pid}", json=payload, headers=auth_headers)
        assert r.status_code == 200
        assert "_UPD" in r.json()["title"]

        r = requests.delete(f"{API}/admin/projects/{pid}", headers=auth_headers)
        assert r.status_code == 200


# ---------- Checkout (regression — Razorpay unconfigured) ----------
class TestCheckout:
    def test_empty_cart_400(self, session):
        r = requests.post(f"{API}/checkout/order", json={"items": []})
        assert r.status_code == 400

    def test_invalid_product_404(self, session):
        r = requests.post(f"{API}/checkout/order", json={
            "items": [{"product_id": "does-not-exist", "quantity": 1}]
        })
        assert r.status_code == 404

    def test_valid_cart_razorpay_503(self, session):
        products = requests.get(f"{API}/products").json()
        pid = products[0]["id"]
        r = requests.post(f"{API}/checkout/order", json={
            "items": [{"product_id": pid, "quantity": 1}],
            "customer_email": "t@x.com", "customer_name": "T", "customer_phone": "1"
        })
        # 503 if Razorpay unconfigured; 200 if test keys are set (both acceptable regressions)
        assert r.status_code in (200, 503), r.text


# ---------- Iteration 5: Admin identity change ----------
class TestIteration5AdminIdentity:
    def test_new_admin_login_returns_admin_role(self, session):
        r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200, r.text
        d = r.json()
        assert "token" in d and "user" in d
        assert d["user"]["email"] == ADMIN_EMAIL
        assert d["user"]["role"] == "admin"
        assert "password_hash" not in d["user"]
        assert "_id" not in d["user"]

    def test_old_admin_login_rejected_401(self, session):
        r = session.post(f"{API}/auth/login", json={
            "email": OLD_ADMIN_EMAIL, "password": ADMIN_PASSWORD
        })
        assert r.status_code == 401, f"Old admin should be gone but got {r.status_code} {r.text}"

    def test_exactly_one_admin_in_db(self):
        from pymongo import MongoClient
        mongo_url = os.environ["MONGO_URL"]
        db_name = os.environ["DB_NAME"]
        c = MongoClient(mongo_url)
        admins = list(c[db_name].users.find({"role": "admin"}))
        c.close()
        assert len(admins) == 1, f"Expected 1 admin, got {len(admins)}: {[a.get('email') for a in admins]}"
        assert admins[0]["email"] == ADMIN_EMAIL, f"Admin email mismatch: {admins[0].get('email')}"
        # Old admin must not exist at all in users collection
        c = MongoClient(mongo_url)
        old = c[db_name].users.find_one({"email": OLD_ADMIN_EMAIL})
        c.close()
        assert old is None, f"Old admin still exists in db: {old}"

    def test_me_returns_new_admin_email_and_role(self, session, admin_token):
        headers = {"Authorization": f"Bearer {admin_token}"}
        r = session.get(f"{API}/auth/me", headers=headers)
        assert r.status_code == 200
        u = r.json()
        assert u["email"] == ADMIN_EMAIL
        assert u["role"] == "admin"
        assert "password_hash" not in u
        assert "_id" not in u

