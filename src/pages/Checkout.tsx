import { motion } from "motion/react";
import { BadgeCheck, CreditCard, Lock, MapPin, Smartphone, Tag, Truck, Wallet, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { accentFor } from "../components/Reveal";
import { Button, EmptyState, Field, TextArea } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../lib/api";
import { inr } from "../lib/format";
import type { Order, Store } from "../lib/types";

const PAYMENTS = [
  { id: "cod", label: "Cash on delivery", icon: Wallet, hint: "Pay the rider when it arrives" },
  { id: "upi", label: "UPI", icon: Smartphone, hint: "GPay, PhonePe, Paytm" },
  { id: "card", label: "Card", icon: CreditCard, hint: "Visa, Mastercard, RuPay" },
];

export function Checkout() {
  const { cart, subtotal, clear, applyCoupon, removeCoupon } = useCart();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [store, setStore] = useState<Store | null>(null);
  const [address, setAddress] = useState(user?.address ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [notes, setNotes] = useState("");
  const [payment, setPayment] = useState("cod");
  const [couponInput, setCouponInput] = useState(cart.coupon?.code ?? "");
  const [couponBusy, setCouponBusy] = useState(false);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (!cart.storeId) return;
    api<{ store: Store }>(`/stores/${cart.storeId}`)
      .then((data) => setStore(data.store))
      .catch(() => toast("Couldn't load the restaurant details.", "error"));
  }, [cart.storeId, toast]);

  const discount = Math.min(cart.coupon?.discount ?? 0, subtotal);
  const deliveryFee = store?.delivery_fee ?? 0;
  const tax = useMemo(
    () => Math.round((subtotal - discount) * 0.05 * 100) / 100,
    [subtotal, discount],
  );
  const total = Math.max(0, subtotal - discount + deliveryFee + tax);

  const applyCode = async (code?: string) => {
    const value = (code ?? couponInput).trim();
    if (!value) return;
    setCouponBusy(true);
    try {
      const data = await api<{ coupon: { code: string }; discount: number }>("/coupons/validate", {
        method: "POST",
        json: { code: value, subtotal, storeId: cart.storeId },
      });
      applyCoupon(data.coupon.code, data.discount);
      setCouponInput(data.coupon.code);
      toast(`Coupon applied — you saved ${inr(data.discount)}`);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "That code didn't work.", "error");
    } finally {
      setCouponBusy(false);
    }
  };

  const placeOrder = async () => {
    if (!store) return;
    if (!cart.lines.length) return;
    if (address.trim().length < 10) {
      toast("Add a complete delivery address.", "error");
      return;
    }
    if (phone.trim().length < 8) {
      toast("Add a contact number so the rider can reach you.", "error");
      return;
    }

    setPlacing(true);
    try {
      const data = await api<{ order: Order }>("/orders", {
        method: "POST",
        json: {
          storeId: store.id,
          items: cart.lines.map((line) => ({ itemId: line.itemId, qty: line.qty })),
          address: address.trim(),
          phone: phone.trim(),
          notes: notes.trim() || undefined,
          couponCode: cart.coupon?.code,
          paymentMethod: payment,
        },
      });
      clear();
      toast(`Order ${data.order.code} placed — the kitchen is on it.`);
      navigate(`/orders/${data.order.id}?placed=1`);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Couldn't place the order.", "error");
    } finally {
      setPlacing(false);
    }
  };

  if (cart.lines.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-20">
        <EmptyState
          emoji="🧾"
          title="Your cart is empty"
          body="Add a few dishes from a kitchen and come back to check out."
          action={
            <Link to="/restaurants" className="btn btn-primary px-5 py-2.5 text-sm">
              Browse kitchens
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 lg:py-14">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ember">Secure checkout</p>
          <h1 className="mt-2 font-display text-4xl leading-tight">Almost eating.</h1>
        </div>
        <Link to={`/restaurants/${cart.storeId}`} className="text-xs font-bold text-ink-soft hover:text-ember">
          Back to menu
        </Link>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-5">
          <section className="card p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-ember-soft text-ember-600">
                <MapPin className="size-4" />
              </span>
              <h2 className="font-display text-xl">Delivery details</h2>
            </div>

            <div className="mt-5 grid gap-4">
              <TextArea
                label="Full delivery address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Flat, building, street, area, city and pincode"
                maxLength={240}
                hint="Include a landmark if your street is hard to find."
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Contact number"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+91 98765 43210"
                  maxLength={20}
                />
                <Field
                  label="Delivering to"
                  value={user?.name ?? ""}
                  readOnly
                  className="bg-cream-2/60"
                />
              </div>
              <Field
                label="Notes for the kitchen or rider"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Ring the bell twice, leave at the door…"
                maxLength={200}
              />
            </div>
          </section>

          <section className="card p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-herb-soft text-herb">
                <Wallet className="size-4" />
              </span>
              <h2 className="font-display text-xl">Payment method</h2>
            </div>

            <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
              {PAYMENTS.map((method) => (
                <button
                  key={method.id}
                  onClick={() => setPayment(method.id)}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    payment === method.id
                      ? "border-ember bg-ember-soft/60 shadow-soft"
                      : "border-line bg-white hover:border-ember/40"
                  }`}
                >
                  <method.icon className="size-5 text-ink" />
                  <p className="mt-2 text-sm font-bold">{method.label}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-ink-soft">{method.hint}</p>
                </button>
              ))}
            </div>

            <p className="mt-4 flex items-start gap-2 rounded-xl bg-cream-2 px-3 py-2.5 text-[11px] leading-relaxed text-ink-soft">
              <Lock className="mt-0.5 size-3.5 shrink-0" />
              Demo checkout: no money is charged. In production, card and UPI details would be
              tokenised by a PCI-compliant payment provider and never touch our server.
            </p>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <section className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-line px-5 py-4">
              <span
                className={`grid size-10 place-items-center rounded-xl text-xl ${accentFor(cart.storeSlug)}`}
              >
                {cart.storeEmoji}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{cart.storeName}</p>
                <p className="text-[11px] text-ink-soft">
                  {store ? `${store.eta_minutes} min · ${inr(store.delivery_fee)} delivery` : "Loading…"}
                </p>
              </div>
            </div>

            <div className="max-h-64 space-y-3 overflow-y-auto px-5 py-4">
              {cart.lines.map((line) => (
                <div key={line.itemId} className="flex items-start justify-between gap-3 text-sm">
                  <div className="flex items-start gap-2">
                    <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-cream-2 text-sm">
                      {line.image ? (
                        <img src={line.image} alt={line.name} className="h-full w-full object-cover" />
                      ) : (
                        line.emoji
                      )}
                      <span className="absolute -right-0 -top-0 grid size-4 place-items-center rounded-full bg-ink text-[9px] font-bold text-cream">
                        {line.qty}
                      </span>
                    </span>
                    <div>
                      <p className="font-semibold leading-snug">{line.name}</p>
                      <p className="text-[11px] text-ink-soft">{inr(line.price)} each</p>
                    </div>
                  </div>
                  <span className="font-bold">{inr(line.price * line.qty)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-line px-5 py-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
                  <input
                    value={couponInput}
                    onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                    placeholder="Coupon code"
                    className="field pl-9 uppercase tracking-wide"
                    maxLength={30}
                  />
                </div>
                <Button
                  variant="dark"
                  size="sm"
                  className="px-4"
                  loading={couponBusy}
                  onClick={() => applyCode()}
                >
                  Apply
                </Button>
              </div>

              {cart.coupon && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-3 flex items-center justify-between rounded-xl bg-herb-soft px-3 py-2 text-xs font-bold text-herb"
                >
                  <span className="flex items-center gap-1.5">
                    <BadgeCheck className="size-3.5" /> {cart.coupon.code} applied
                  </span>
                  <button
                    onClick={() => {
                      removeCoupon();
                      setCouponInput("");
                      toast("Coupon removed.", "info");
                    }}
                    className="rounded-full p-1 hover:bg-white/60"
                    aria-label="Remove coupon"
                  >
                    <X className="size-3.5" />
                  </button>
                </motion.div>
              )}

              <div className="mt-4 space-y-2 text-sm">
                <Row label="Item subtotal" value={inr(subtotal)} />
                {discount > 0 && (
                  <Row label="Coupon discount" value={`− ${inr(discount)}`} tone="text-herb" />
                )}
                <Row label="Delivery fee" value={inr(deliveryFee)} />
                <Row label="Taxes (5%)" value={inr(tax)} />
                <div className="flex items-center justify-between border-t border-line pt-2.5">
                  <span className="text-sm font-bold">To pay</span>
                  <span className="font-display text-2xl">{inr(total)}</span>
                </div>
              </div>

              <Button size="lg" className="mt-4 w-full" loading={placing} onClick={placeOrder}>
                Place order · {inr(total)}
              </Button>
              <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-ink-soft">
                <Truck className="size-3.5" /> Final total is verified on our server
              </p>
              <p className="mt-2 text-center text-[10px] leading-relaxed text-ink-soft">
                By placing this order you agree to our{" "}
                <Link to="/terms" className="font-semibold underline decoration-line underline-offset-2 hover:text-ember">
                  Terms
                </Link>{" "}
                and{" "}
                <Link to="/privacy" className="font-semibold underline decoration-line underline-offset-2 hover:text-ember">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </section>

          <div className="flex items-start gap-2 rounded-2xl border border-line bg-white/60 px-4 py-3 text-[11px] leading-relaxed text-ink-soft">
            <Lock className="mt-0.5 size-3.5 shrink-0 text-herb" />
            You're signed in as {user?.email}. Your session is protected with an HttpOnly cookie and
            cross-site requests are blocked.
          </div>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-ink-soft">{label}</span>
      <span className={`font-semibold ${tone ?? ""}`}>{value}</span>
    </div>
  );
}
