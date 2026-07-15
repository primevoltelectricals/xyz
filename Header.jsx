import { Link, NavLink, useLocation } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import { Menu, X, ShoppingCart, User, LogOut, ShieldCheck } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/services", label: "Services" },
  { to: "/projects", label: "Projects" },
  { to: "/store", label: "Store" },
  { to: "/contact", label: "Contact" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { count } = useCart();
  const { user, isAuthed, isAdmin, logout } = useAuth();
  const location = useLocation();
  const menuRef = useRef(null);

  useEffect(() => { setOpen(false); setMenuOpen(false); }, [location.pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", on);
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    const onClick = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <header
      data-testid="site-header"
      className={`fixed top-0 inset-x-0 z-50 transition-[background-color,border-color,box-shadow] duration-300 ${
        scrolled ? "glass border-b border-white/10" : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 md:px-10 h-24 flex items-center justify-between">
        <Link to="/" data-testid="header-logo" className="flex items-center gap-4 group">
          <img src="/pv-logo.png" alt="PrimeVolt Electricals" className="h-14 md:h-16 w-auto object-contain drop-shadow-[0_4px_14px_rgba(212,175,55,0.35)]" />
          <div className="hidden sm:block leading-none">
            <div className="font-display font-extrabold text-xl md:text-2xl text-white tracking-tight">PrimeVolt</div>
            <div className="text-[10px] md:text-xs font-semibold tracking-[0.26em] text-gold-400 uppercase mt-1.5">Electricals</div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              data-testid={`nav-${n.label.toLowerCase()}`}
              className={({ isActive }) =>
                `px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive ? "text-gold-400" : "text-white/80 hover:text-white"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link to="/cart" data-testid="header-cart" className="relative p-2 text-white/80 hover:text-white">
            <ShoppingCart size={20} />
            {count > 0 && (
              <span data-testid="cart-count" className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-gold-500 text-[10px] font-bold text-navy-900 flex items-center justify-center">
                {count}
              </span>
            )}
          </Link>

          {isAuthed ? (
            <div className="relative" ref={menuRef}>
              <button data-testid="user-menu-toggle" onClick={() => setMenuOpen((v) => !v)} className="flex items-center gap-2 px-2 py-1 rounded-full hover:bg-white/5">
                {user?.picture ? (
                  <img src={user.picture} alt={user.name} className="w-8 h-8 rounded-full object-cover border border-white/10" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gold-500/20 border border-gold-500/40 grid place-items-center text-gold-400 text-xs font-bold">{user?.name?.[0]?.toUpperCase() || "U"}</div>
                )}
                <span className="hidden md:block text-white/80 text-sm max-w-[110px] truncate">{user?.name}</span>
              </button>
              {menuOpen && (
                <div data-testid="user-menu" className="absolute right-0 mt-2 w-56 glass rounded-xl border border-white/10 py-2">
                  <div className="px-3 py-2 border-b border-white/5 mb-1">
                    <div className="text-white text-sm truncate">{user?.name}</div>
                    <div className="text-white/50 text-xs truncate">{user?.email}</div>
                  </div>
                  <Link to="/account" data-testid="menu-account" className="flex items-center gap-2 px-3 py-2 text-sm text-white/80 hover:bg-white/5"><User size={14} className="text-gold-400" /> Account</Link>
                  {isAdmin && (
                    <Link to="/admin/dashboard" data-testid="menu-admin" className="flex items-center gap-2 px-3 py-2 text-sm text-white/80 hover:bg-white/5"><ShieldCheck size={14} className="text-gold-400" /> Admin console</Link>
                  )}
                  <button data-testid="menu-logout" onClick={logout} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-white/80 hover:bg-white/5"><LogOut size={14} className="text-gold-400" /> Sign out</button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" data-testid="header-login" className="hidden md:inline-flex text-white/80 hover:text-white text-sm px-3 py-2">Sign in</Link>
          )}

          <Link to="/quote" className="hidden sm:block" data-testid="header-quote-cta">
            <Button className="btn-gold rounded-full px-5 h-10 text-sm">Get Quotation</Button>
          </Link>
          <button
            className="lg:hidden p-2 text-white"
            onClick={() => setOpen((v) => !v)}
            data-testid="mobile-menu-toggle"
            aria-label="Toggle menu"
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden glass border-t border-white/10" data-testid="mobile-menu">
          <div className="px-6 py-4 flex flex-col gap-1">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === "/"}
                data-testid={`mobile-nav-${n.label.toLowerCase()}`}
                className={({ isActive }) =>
                  `px-3 py-3 rounded-md text-sm font-medium ${isActive ? "text-gold-400 bg-white/5" : "text-white/85 hover:bg-white/5"}`
                }
              >
                {n.label}
              </NavLink>
            ))}
            {!isAuthed ? (
              <>
                <Link to="/login" data-testid="mobile-login" className="px-3 py-3 text-sm text-white/85 hover:bg-white/5">Sign in</Link>
                <Link to="/register" data-testid="mobile-register" className="px-3 py-3 text-sm text-white/85 hover:bg-white/5">Create account</Link>
              </>
            ) : (
              <>
                <Link to="/account" data-testid="mobile-account" className="px-3 py-3 text-sm text-white/85 hover:bg-white/5">Account</Link>
                {isAdmin && <Link to="/admin/dashboard" data-testid="mobile-admin" className="px-3 py-3 text-sm text-white/85 hover:bg-white/5">Admin console</Link>}
                <button data-testid="mobile-logout" onClick={logout} className="text-left px-3 py-3 text-sm text-white/85 hover:bg-white/5">Sign out</button>
              </>
            )}
            <Link to="/quote" data-testid="mobile-quote-cta" className="mt-2">
              <Button className="btn-gold w-full rounded-full">Get Quotation</Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
