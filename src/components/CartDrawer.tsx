import { AnimatePresence, motion } from "motion/react";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { inr } from "../lib/format";
import { accentFor } from "./Reveal";
import { Button } from "./ui";

export function CartDrawer() {
  const { cart, count, subtotal, isOpen, closeCart, setQty, removeItem } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const goToCheckout = () => {
    closeCart();
    navigate(user ? "/checkout" : "/signin?next=/checkout");
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="absolute inset-0 bg-ink/55 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-cream shadow-lift"
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-2xl bg-ember text-white">
                  <ShoppingBag className="size-5" />
                </span>
                <div>
                  <h2 className="font-display text-xl leading-none">Your cart</h2>
                  <p className="mt-1 text-xs text-ink-soft">
                    {count > 0 ? `${count} item${count > 1 ? "s" : ""}` : "Nothing here yet"}
                  </p>
                </div>
              </div>
              <button
                onClick={closeCart}
                className="rounded-full p-2 text-ink-soft transition hover:bg-cream-2 hover:text-ink"
                aria-label="Close cart"
              >
                <X className="size-5" />
              </button>
            </div>

            {cart.storeId && (
              <div className="flex items-center gap-3 border-b border-line bg-white/60 px-6 py-3">
                <span
                  className={`grid size-9 place-items-center rounded-xl text-lg ${accentFor(cart.storeSlug)}`}
                >
                  {cart.storeEmoji}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{cart.storeName}</p>
                  <p className="text-[11px] text-ink-soft">Delivering from this kitchen</p>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {cart.lines.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                  <div className="grid size-20 place-items-center rounded-3xl bg-cream-2 text-4xl">🥡</div>
                  <p className="text-sm text-ink-soft">
                    Your cart is empty. Add something delicious from the menu.
                  </p>
                  <Button
                    variant="dark"
                    onClick={() => {
                      closeCart();
                      navigate("/restaurants");
                    }}
                  >
                    Explore kitchens
                  </Button>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {cart.lines.map((line) => (
                    <motion.div
                      key={line.itemId}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 40 }}
                      className="mb-3 flex items-start gap-3 rounded-2xl border border-line bg-white p-3"
                    >
                      <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-cream-2 text-2xl">
                        {line.image ? (
                          <img src={line.image} alt={line.name} className="h-full w-full object-cover" />
                        ) : (
                          line.emoji
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{line.name}</p>
                        <p className="mt-0.5 text-xs text-ink-soft">{inr(line.price)} each</p>
                        <div className="mt-2 flex items-center gap-1">
                          <button
                            onClick={() => setQty(line.itemId, line.qty - 1)}
                            className="grid size-7 place-items-center rounded-lg border border-line text-ink-soft transition hover:border-ember hover:text-ember"
                            aria-label={`Decrease ${line.name}`}
                          >
                            <Minus className="size-3" />
                          </button>
                          <span className="w-7 text-center text-sm font-bold">{line.qty}</span>
                          <button
                            onClick={() => setQty(line.itemId, line.qty + 1)}
                            className="grid size-7 place-items-center rounded-lg border border-line text-ink-soft transition hover:border-ember hover:text-ember"
                            aria-label={`Increase ${line.name}`}
                          >
                            <Plus className="size-3" />
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className="text-sm font-bold">{inr(line.price * line.qty)}</span>
                        <button
                          onClick={() => removeItem(line.itemId)}
                          className="rounded-full p-1.5 text-ink-soft/60 transition hover:bg-rose-50 hover:text-rose-500"
                          aria-label={`Remove ${line.name}`}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>

            {cart.lines.length > 0 && (
              <div className="border-t border-line bg-white/70 px-6 py-5">
                {cart.coupon && (
                  <div className="mb-3 flex items-center justify-between rounded-xl bg-herb-soft px-3 py-2 text-xs font-semibold text-herb">
                    <span>Coupon {cart.coupon.code} applied</span>
                    <span>−{inr(cart.coupon.discount)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink-soft">Subtotal</span>
                  <span className="font-bold">{inr(subtotal)}</span>
                </div>
                <p className="mt-1 text-[11px] text-ink-soft">
                  Delivery fee and taxes are calculated at checkout.
                </p>
                <Button className="mt-4 w-full" size="lg" onClick={goToCheckout}>
                  {user ? "Go to checkout" : "Sign in to checkout"} · {inr(subtotal)}
                </Button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
