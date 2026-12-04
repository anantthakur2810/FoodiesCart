import { motion } from "motion/react";
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles, Store, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Field } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { ApiError } from "../lib/api";

export function AuthPage({ mode }: { mode: "signin" | "signup" }) {
  const { signIn, signUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next") ?? "/";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSignup = mode === "signup";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (isSignup) {
        await signUp({ name: name.trim(), email: email.trim(), password, phone: phone.trim() || undefined });
        toast("Welcome to FoodiesCart! Your table is ready.");
      } else {
        await signIn(email.trim(), password);
        toast("Welcome back — what are we eating?");
      }
      navigate(next.startsWith("/") ? next : "/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const useDemo = () => {
    setEmail("aditi@foodiescart.test");
    setPassword("Foodies123!");
    setError(null);
    toast("Demo credentials filled in — hit sign in.", "info");
  };

  return (
    <div className="relative">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-10 lg:grid-cols-2 lg:items-center lg:py-16">
        <div className="order-2 lg:order-1">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mx-auto w-full max-w-md"
          >
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-ember">
              {isSignup ? "Join FoodiesCart" : "Welcome back"}
            </p>
            <h1 className="mt-2 font-display text-4xl leading-tight">
              {isSignup ? "Create your food account." : "Sign in to keep eating well."}
            </h1>
            <p className="mt-2 text-sm text-ink-soft">
              {isSignup
                ? "One account for orders, coupons and live tracking."
                : "Track orders, reorder favourites and use member-only coupons."}
            </p>

            <form onSubmit={submit} className="mt-7 space-y-4">
              {isSignup && (
                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-3.5 top-[38px] size-4 text-ink-soft" />
                  <Field
                    label="Full name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Aditi Rao"
                    autoComplete="name"
                    required
                    minLength={2}
                    className="pl-10"
                  />
                </div>
              )}

              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-[38px] size-4 text-ink-soft" />
                <Field
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  className="pl-10"
                />
              </div>

              {isSignup && (
                <Field
                  label="Phone (optional)"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+91 98765 43210"
                  autoComplete="tel"
                />
              )}

              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-[38px] size-4 text-ink-soft" />
                <Field
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={isSignup ? "At least 8 characters" : "••••••••"}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  required
                  minLength={isSignup ? 8 : 1}
                  className="pl-10 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-[34px] rounded-lg p-1.5 text-ink-soft transition hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>

              {error && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
                >
                  {error}
                </motion.p>
              )}

              <Button type="submit" size="lg" className="w-full" loading={busy}>
                {isSignup ? "Create account" : "Sign in"} <ArrowRight className="size-4" />
              </Button>
            </form>

            <div className="mt-4 flex items-center justify-between text-xs">
              <button onClick={useDemo} className="font-bold text-ember hover:underline">
                Use demo account
              </button>
              <Link
                to={`${isSignup ? "/signin" : "/signup"}${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`}
                className="font-semibold text-ink-soft hover:text-ink"
              >
                {isSignup ? "Already have an account?" : "New here? Create one"}
              </Link>
            </div>

            <div className="mt-6 flex items-start gap-2 rounded-xl border border-line bg-white/60 px-3 py-2.5 text-[11px] leading-relaxed text-ink-soft">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-herb" />
              Passwords are hashed with Argon2id. Sessions live in HttpOnly cookies and expire after
              7 days.
            </div>

            <div className="mt-5 flex items-center gap-2 rounded-2xl bg-plum px-4 py-3 text-cream">
              <Store className="size-4 text-saffron" />
              <p className="text-[11px] text-cream/70">Own a restaurant?</p>
              <Link to="/partner" className="ml-auto text-[11px] font-bold text-saffron hover:underline">
                Store sign in →
              </Link>
            </div>
          </motion.div>
        </div>

        <div className="order-1 lg:order-2">
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="relative mx-auto max-w-md overflow-hidden rounded-[2rem] border border-line shadow-lift lg:max-w-none"
          >
            <img
              src="/images/hero.jpg"
              alt="Freshly prepared dishes"
              className="aspect-[4/3] w-full object-cover lg:aspect-[4/4.2]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 text-cream">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wide backdrop-blur">
                <Sparkles className="size-3" /> Members save more
              </span>
              <h2 className="mt-3 font-display text-2xl leading-tight">
                Your next favourite dish is 20% off.
              </h2>
              <p className="mt-1.5 text-xs text-cream/70">
                Welcome coupons, free-delivery offers and live order tracking, all in one account.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
