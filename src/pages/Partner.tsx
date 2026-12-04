import { motion } from "motion/react";
import { ArrowRight, BarChart3, ChefHat, Eye, EyeOff, Lock, Mail, ShieldCheck, Store, Ticket, Timer } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Field } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { ApiError } from "../lib/api";

export function Partner() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "register" ? "register" : "signin";
  const { storeSignIn, storeSignUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [cuisine, setCuisine] = useState("North Indian");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const switchTab = (next: "signin" | "register") => {
    setError(null);
    setParams(next === "register" ? { tab: "register" } : {});
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (tab === "register") {
        await storeSignUp({
          name: name.trim(),
          ownerName: ownerName.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
          cuisine,
          address: address.trim(),
        });
        toast("Store account created. Add your first dish to open up.");
      } else {
        await storeSignIn(email.trim(), password);
        toast("Welcome back to the pass.");
      }
      navigate("/partner/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const useDemo = () => {
    setEmail("spice@foodiescart.test");
    setPassword("Kitchen123!");
    setError(null);
    toast("Demo store credentials filled in.", "info");
  };

  return (
    <div className="relative overflow-hidden bg-plum text-cream">
      <div className="pointer-events-none absolute -right-32 top-0 size-[460px] rounded-full bg-ember/25 blur-3xl" />
      <div className="pointer-events-none absolute -left-24 bottom-0 size-[380px] rounded-full bg-saffron/15 blur-3xl" />

      <div className="relative mx-auto grid max-w-6xl gap-12 px-5 py-12 lg:grid-cols-[1fr_1fr] lg:py-20">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-saffron">
            <ChefHat className="size-3.5" /> Partner portal
          </span>
          <h1 className="mt-5 font-display text-[clamp(2.4rem,5vw,3.6rem)] leading-[0.98]">
            Your kitchen,
            <br />
            <span className="italic text-saffron">your command.</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-cream/60">
            A separate store login for owners. Accept orders, move them through the kitchen, edit the
            menu and launch coupons — all without touching the customer app.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {[
              { icon: BarChart3, label: "Live order queue", body: "New orders land instantly." },
              { icon: Timer, label: "One-tap status", body: "Confirm → cook → hand off." },
              { icon: Ticket, label: "Your own coupons", body: "Percent or flat, capped." },
              { icon: ShieldCheck, label: "Role-locked API", body: "Only your store can update." },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                <item.icon className="size-4 text-saffron" />
                <p className="mt-2 text-sm font-bold">{item.label}</p>
                <p className="mt-0.5 text-[11px] text-cream/50">{item.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <Store className="size-4 text-cream/60" />
            <p className="text-[11px] text-cream/60">
              Managing a customer account instead?
              <Link to="/signin" className="ml-1 font-bold text-saffron hover:underline">
                Customer sign in →
              </Link>
            </p>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="w-full self-center rounded-[2rem] border border-white/10 bg-cream p-6 text-ink shadow-lift sm:p-8"
        >
          <div className="flex items-center gap-2 rounded-full bg-cream-2 p-1">
            <button
              onClick={() => switchTab("signin")}
              className={`flex-1 rounded-full px-4 py-2 text-xs font-bold transition ${
                tab === "signin" ? "bg-white shadow-soft" : "text-ink-soft"
              }`}
            >
              Store sign in
            </button>
            <button
              onClick={() => switchTab("register")}
              className={`flex-1 rounded-full px-4 py-2 text-xs font-bold transition ${
                tab === "register" ? "bg-white shadow-soft" : "text-ink-soft"
              }`}
            >
              Register a store
            </button>
          </div>

          <h2 className="mt-5 font-display text-2xl">
            {tab === "signin" ? "Back to the kitchen" : "Put your kitchen on the map"}
          </h2>
          <p className="mt-1 text-xs text-ink-soft">
            {tab === "signin"
              ? "Use your store email and password — separate from customer accounts."
              : "New stores start closed. Add dishes, then flip the switch when you're ready."}
          </p>

          <form onSubmit={submit} className="mt-5 space-y-3.5">
            {tab === "register" && (
              <>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <Field
                    label="Restaurant name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Spice Route"
                    required
                    minLength={2}
                  />
                  <Field
                    label="Owner name"
                    value={ownerName}
                    onChange={(event) => setOwnerName(event.target.value)}
                    placeholder="Ramesh Iyer"
                    required
                    minLength={2}
                  />
                </div>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <Field
                    label="Phone"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="+91 90000 00000"
                    required
                    minLength={6}
                  />
                  <label className="block">
                    <span className="label">Cuisine</span>
                    <select
                      value={cuisine}
                      onChange={(event) => setCuisine(event.target.value)}
                      className="field"
                    >
                      {["North Indian", "American", "Japanese", "Healthy", "Italian", "Chinese", "Multi-cuisine"].map(
                        (option) => (
                          <option key={option}>{option}</option>
                        ),
                      )}
                    </select>
                  </label>
                </div>
                <Field
                  label="Kitchen address"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Street, area, city"
                  required
                  minLength={6}
                />
              </>
            )}

            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-[38px] size-4 text-ink-soft" />
              <Field
                label="Store email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="kitchen@restaurant.com"
                autoComplete="email"
                required
                className="pl-10"
              />
            </div>

            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-[38px] size-4 text-ink-soft" />
              <Field
                label="Password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={tab === "register" ? "At least 8 characters" : "••••••••"}
                autoComplete={tab === "register" ? "new-password" : "current-password"}
                required
                minLength={tab === "register" ? 8 : 1}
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
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>
            )}

            <Button type="submit" size="lg" className="w-full" loading={busy}>
              {tab === "signin" ? "Open dashboard" : "Create store account"}
              <ArrowRight className="size-4" />
            </Button>
          </form>

          {tab === "signin" && (
            <button onClick={useDemo} className="mt-3 text-xs font-bold text-ember hover:underline">
              Use demo store account
            </button>
          )}

          <p className="mt-4 text-center text-[10px] leading-relaxed text-ink-soft">
            Store sessions are separate from customer sessions and expire after 7 days.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
