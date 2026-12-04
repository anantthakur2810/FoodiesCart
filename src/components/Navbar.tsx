import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, LogOut, Menu, ReceiptText, ShoppingBag, Store as StoreIcon, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";

const links = [
  { to: "/restaurants", label: "Restaurants" },
  { to: "/#offers", label: "Offers" },
  { to: "/#how", label: "How it works" },
  { to: "/partner", label: "For restaurants" },
];

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="group flex items-center gap-2.5">
      <span className="relative grid size-10 place-items-center rounded-2xl bg-ember text-cream shadow-[0_10px_20px_-10px_rgba(255,90,31,0.9)] transition group-hover:-rotate-6">
        <ShoppingBag className="size-5" strokeWidth={2.4} />
        <span className="absolute -right-1 -top-1 size-2.5 rounded-full bg-saffron ring-2 ring-cream" />
      </span>
      <span className={`text-[19px] font-extrabold tracking-tight ${light ? "text-cream" : "text-ink"}`}>
        Foodies<span className="text-ember">Cart</span>
      </span>
    </Link>
  );
}

export function Navbar() {
  const { user, store, signOut } = useAuth();
  const { count, openCart } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    setAccountOpen(false);
    toast("Signed out. See you soon!");
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-cream/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[70px] max-w-7xl items-center justify-between gap-4 px-5">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((link) =>
            link.to.startsWith("/#") ? (
              <a
                key={link.to}
                href={link.to}
                className="rounded-full px-4 py-2 text-sm font-semibold text-ink-soft transition hover:bg-cream-2 hover:text-ink"
              >
                {link.label}
              </a>
            ) : (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-sm font-semibold transition ${
                    isActive ? "bg-ink text-cream" : "text-ink-soft hover:bg-cream-2 hover:text-ink"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ),
          )}
        </nav>

        <div className="flex items-center gap-2">
          {store && (
            <Link
              to="/partner/dashboard"
              className="hidden items-center gap-1.5 rounded-full border border-herb/25 bg-herb-soft px-3 py-1.5 text-xs font-bold text-herb sm:flex"
            >
              <StoreIcon className="size-3.5" />
              {store.name}
            </Link>
          )}

          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={openCart}
            className="relative flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2.5 text-sm font-semibold text-ink shadow-soft transition hover:border-ember/40"
            aria-label="Open cart"
          >
            <ShoppingBag className="size-4.5" />
            <span className="hidden sm:inline">Cart</span>
            <AnimatePresence>
              {count > 0 && (
                <motion.span
                  key={count}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ember text-[10px] font-bold text-white"
                >
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          {user ? (
            <div className="relative" ref={accountRef}>
              <button
                onClick={() => setAccountOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-3 text-sm font-semibold shadow-soft transition hover:border-ember/40"
              >
                <span className="grid size-7 place-items-center rounded-full bg-ink text-[11px] font-bold text-cream">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-24 truncate sm:inline">{user.name.split(" ")[0]}</span>
                <ChevronDown className={`size-3.5 text-ink-soft transition ${accountOpen ? "rotate-180" : ""}`} />
              </button>

              <AnimatePresence>
                {accountOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 top-12 w-60 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-lift"
                  >
                    <div className="border-b border-line px-3 pb-2.5 pt-2">
                      <p className="truncate text-sm font-bold">{user.name}</p>
                      <p className="truncate text-xs text-ink-soft">{user.email}</p>
                    </div>
                    <Link
                      to="/orders"
                      onClick={() => setAccountOpen(false)}
                      className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-soft transition hover:bg-cream-2 hover:text-ink"
                    >
                      <ReceiptText className="size-4" /> My orders
                    </Link>
                    <Link
                      to="/account"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-soft transition hover:bg-cream-2 hover:text-ink"
                    >
                      <UserRound className="size-4" /> Profile & address
                    </Link>
                    <button
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                      <LogOut className="size-4" /> Sign out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link to="/signin" className="btn btn-dark px-5 py-2.5 text-sm">
              Sign in
            </Link>
          )}

          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="grid size-10 place-items-center rounded-full border border-line bg-white lg:hidden"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="size-4.5" /> : <Menu className="size-4.5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-line bg-cream lg:hidden"
          >
            <div className="mx-auto flex max-w-7xl flex-col px-5 py-3">
              {links.map((link) => (
                <Link
                  key={link.to}
                  to={link.to.startsWith("/#") ? "/" : link.to}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-3 text-sm font-semibold text-ink-soft transition hover:bg-cream-2 hover:text-ink"
                >
                  {link.label}
                </Link>
              ))}
              {store && (
                <Link
                  to="/partner/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-3 text-sm font-semibold text-herb"
                >
                  {store.name} dashboard
                </Link>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
