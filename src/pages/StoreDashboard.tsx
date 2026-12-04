import { AnimatePresence, motion } from "motion/react";
import {
  BadgeIndianRupee,
  Bike,
  CheckCircle2,
  ChefHat,
  ClipboardList,
  ExternalLink,
  LogOut,
  Pencil,
  Plus,
  Power,
  ShoppingBag,
  Ticket,
  Trash2,
  TrendingUp,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Field, Modal, PageLoader, StatusBadge, TextArea } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../lib/api";
import { inr, shortDate, timeAgo } from "../lib/format";
import type { Coupon, MenuItem, Order, Store } from "../lib/types";

type Tab = "orders" | "menu" | "coupons" | "settings";

type Stats = {
  todayOrders: number;
  todayRevenue: number;
  activeOrders: number;
  deliveredOrders: number;
  lifetimeRevenue: number;
  menuItems: number;
  soldOut: number;
};

const NEXT_ACTION: Record<string, { label: string; status: string; icon: typeof CheckCircle2 }> = {
  placed: { label: "Confirm order", status: "confirmed", icon: CheckCircle2 },
  confirmed: { label: "Start preparing", status: "preparing", icon: ChefHat },
  preparing: { label: "Hand to rider", status: "out_for_delivery", icon: Bike },
  out_for_delivery: { label: "Mark delivered", status: "delivered", icon: ShoppingBag },
};

const TABS: Array<{ id: Tab; label: string; icon: typeof ClipboardList }> = [
  { id: "orders", label: "Live orders", icon: ClipboardList },
  { id: "menu", label: "Menu", icon: UtensilsCrossed },
  { id: "coupons", label: "Coupons", icon: Ticket },
  { id: "settings", label: "Settings", icon: Power },
];

export function StoreDashboard() {
  const { store, setStore, storeSignOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<Tab>("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [filter, setFilter] = useState<"active" | "completed">("active");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [detail, setDetail] = useState<Order | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [dishModal, setDishModal] = useState(false);
  const [editingDish, setEditingDish] = useState<MenuItem | null>(null);
  const [dishForm, setDishForm] = useState({
    name: "",
    description: "",
    price: "199",
    category: "Mains",
    emoji: "🍽️",
    isVeg: false,
    isPopular: false,
    isAvailable: true,
  });
  const [savingDish, setSavingDish] = useState(false);

  const [couponForm, setCouponForm] = useState({
    code: "",
    type: "percent" as "percent" | "flat",
    value: "15",
    minOrder: "199",
    maxDiscount: "120",
    usageLimit: "200",
    daysValid: "30",
  });
  const [savingCoupon, setSavingCoupon] = useState(false);

  const [profile, setProfile] = useState({
    name: store?.name ?? "",
    description: store?.description ?? "",
    phone: store?.phone ?? "",
    address: store?.address ?? "",
    emoji: store?.emoji ?? "🍽️",
    eta: String(store?.eta_minutes ?? 30),
    fee: String(store?.delivery_fee ?? 29),
    minOrder: String(store?.min_order ?? 149),
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const loadOrders = useCallback(
    async (silent = false) => {
      try {
        const data = await api<{ orders: Order[] }>(`/store/orders?filter=${filter}`);
        setOrders(data.orders);
      } catch {
        if (!silent) toast("Couldn't load orders.", "error");
      }
    },
    [filter, toast],
  );

  const loadStats = useCallback(async () => {
    try {
      const data = await api<{ stats: Stats }>("/store/stats");
      setStats(data.stats);
    } catch {
      /* silent */
    }
  }, []);

  const loadMenu = useCallback(async () => {
    try {
      const data = await api<{ items: MenuItem[] }>("/store/menu");
      setMenu(data.items);
    } catch {
      toast("Couldn't load the menu.", "error");
    }
  }, [toast]);

  const loadCoupons = useCallback(async () => {
    try {
      const data = await api<{ coupons: Coupon[] }>("/store/coupons");
      setCoupons(data.coupons);
    } catch {
      toast("Couldn't load coupons.", "error");
    }
  }, [toast]);

  useEffect(() => {
    Promise.all([loadOrders(), loadStats(), loadMenu(), loadCoupons()]).finally(() =>
      setLoading(false),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [filter, loadOrders]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void loadOrders(true);
      void loadStats();
    }, 10_000);
    return () => window.clearInterval(interval);
  }, [loadOrders, loadStats]);

  const advance = async (order: Order, status: string) => {
    setBusyId(order.id);
    try {
      await api(`/store/orders/${order.id}/status`, { method: "PATCH", json: { status } });
      toast(`Order ${order.code} → ${status.replace(/_/g, " ")}`);
      await loadOrders(true);
      await loadStats();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Couldn't update the order.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const openDetail = async (id: number) => {
    setDetailLoading(true);
    setDetail(null);
    try {
      const data = await api<{ order: Order }>(`/store/orders/${id}`);
      setDetail(data.order);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Couldn't open the order.", "error");
    } finally {
      setDetailLoading(false);
    }
  };

  const toggleOpen = async () => {
    if (!store) return;
    try {
      const data = await api<{ store: Store }>("/store/profile", {
        method: "PATCH",
        json: { is_open: !store.is_open },
      });
      setStore(data.store);
      toast(data.store.is_open ? "Store is open and accepting orders." : "Store closed to new orders.");
    } catch {
      toast("Couldn't change store availability.", "error");
    }
  };

  const logout = async () => {
    await storeSignOut();
    navigate("/partner");
  };

  const openNewDish = () => {
    setEditingDish(null);
    setDishForm({
      name: "",
      description: "",
      price: "199",
      category: "Mains",
      emoji: "🍽️",
      isVeg: false,
      isPopular: false,
      isAvailable: true,
    });
    setDishModal(true);
  };

  const openEditDish = (item: MenuItem) => {
    setEditingDish(item);
    setDishForm({
      name: item.name,
      description: item.description,
      price: String(item.price),
      category: item.category,
      emoji: item.emoji,
      isVeg: item.is_veg === 1,
      isPopular: item.is_popular === 1,
      isAvailable: item.is_available === 1,
    });
    setDishModal(true);
  };

  const saveDish = async (event: FormEvent) => {
    event.preventDefault();
    setSavingDish(true);
    try {
      const payload = {
        name: dishForm.name.trim(),
        description: dishForm.description.trim(),
        price: Number(dishForm.price),
        category: dishForm.category.trim() || "Mains",
        emoji: dishForm.emoji.trim() || "🍽️",
        isVeg: dishForm.isVeg,
        isPopular: dishForm.isPopular,
        isAvailable: dishForm.isAvailable,
      };
      if (editingDish) {
        await api(`/store/menu/${editingDish.id}`, { method: "PATCH", json: payload });
        toast(`${payload.name} updated.`);
      } else {
        await api("/store/menu", { method: "POST", json: payload });
        toast(`${payload.name} added to the menu.`);
      }
      setDishModal(false);
      await loadMenu();
      await loadStats();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Couldn't save the dish.", "error");
    } finally {
      setSavingDish(false);
    }
  };

  const toggleAvailability = async (item: MenuItem) => {
    try {
      await api(`/store/menu/${item.id}`, {
        method: "PATCH",
        json: { isAvailable: item.is_available !== 1 },
      });
      await loadMenu();
      await loadStats();
    } catch {
      toast("Couldn't update availability.", "error");
    }
  };

  const removeDish = async (item: MenuItem) => {
    try {
      await api(`/store/menu/${item.id}`, { method: "DELETE" });
      toast(`${item.name} removed.`, "info");
      await loadMenu();
      await loadStats();
    } catch {
      toast("Couldn't remove the dish.", "error");
    }
  };

  const createCoupon = async (event: FormEvent) => {
    event.preventDefault();
    setSavingCoupon(true);
    try {
      const data = await api<{ coupon: Coupon }>("/store/coupons", {
        method: "POST",
        json: {
          code: couponForm.code.trim().toUpperCase(),
          type: couponForm.type,
          value: Number(couponForm.value),
          minOrder: Number(couponForm.minOrder || 0),
          maxDiscount: couponForm.type === "percent" ? Number(couponForm.maxDiscount || 0) || undefined : undefined,
          usageLimit: Number(couponForm.usageLimit || 0) || undefined,
          daysValid: Number(couponForm.daysValid || 0) || undefined,
        },
      });
      toast(`Coupon ${data.coupon.code} is live.`);
      setCouponForm({ ...couponForm, code: "" });
      await loadCoupons();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Couldn't create the coupon.", "error");
    } finally {
      setSavingCoupon(false);
    }
  };

  const toggleCoupon = async (coupon: Coupon) => {
    try {
      await api(`/store/coupons/${coupon.id}`, {
        method: "PATCH",
        json: { isActive: coupon.is_active !== 1 },
      });
      await loadCoupons();
    } catch {
      toast("Couldn't update the coupon.", "error");
    }
  };

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      const data = await api<{ store: Store }>("/store/profile", {
        method: "PATCH",
        json: {
          name: profile.name.trim(),
          description: profile.description.trim(),
          phone: profile.phone.trim(),
          address: profile.address.trim(),
          emoji: profile.emoji.trim() || "🍽️",
          eta_minutes: Number(profile.eta),
          delivery_fee: Number(profile.fee),
          min_order: Number(profile.minOrder),
        },
      });
      setStore(data.store);
      toast("Store details saved.");
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Couldn't save the store.", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  if (!store) return <PageLoader />;
  if (loading) return <PageLoader label="Opening your dashboard" />;

  return (
    <div>
      <div className="bg-plum text-cream">
        <div className="mx-auto max-w-7xl px-5 py-8">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <span className="grid size-14 place-items-center rounded-2xl bg-white/10 text-3xl">
                {store.emoji}
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-saffron">
                  Store dashboard
                </p>
                <h1 className="font-display text-3xl leading-tight">{store.name}</h1>
                <p className="mt-0.5 text-xs text-cream/50">
                  {store.cuisine} · {store.address || "No address set"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={toggleOpen}
                className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold transition ${
                  store.is_open
                    ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300 hover:bg-emerald-400/25"
                    : "border-rose-400/40 bg-rose-400/15 text-rose-300 hover:bg-rose-400/25"
                }`}
              >
                <span className={`size-2 rounded-full ${store.is_open ? "bg-emerald-400" : "bg-rose-400"}`} />
                {store.is_open ? "Open · accepting orders" : "Closed"}
              </button>
              <Link
                to={`/restaurants/${store.id}`}
                className="flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-xs font-bold text-cream/80 transition hover:bg-white/10"
              >
                <ExternalLink className="size-3.5" /> Public page
              </Link>
              <button
                onClick={logout}
                className="flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-xs font-bold text-cream/80 transition hover:bg-white/10"
              >
                <LogOut className="size-3.5" /> Sign out
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5 py-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Orders today", value: String(stats?.todayOrders ?? 0), icon: ClipboardList, tone: "bg-ember-soft text-ember-600" },
            { label: "Revenue today", value: inr(stats?.todayRevenue ?? 0), icon: BadgeIndianRupee, tone: "bg-herb-soft text-herb" },
            { label: "Active right now", value: String(stats?.activeOrders ?? 0), icon: TrendingUp, tone: "bg-amber-100 text-amber-700" },
            { label: "Delivered all time", value: String(stats?.deliveredOrders ?? 0), icon: ShoppingBag, tone: "bg-violet-100 text-violet-700" },
          ].map((card, index) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="card flex items-center gap-3 p-4"
            >
              <span className={`grid size-11 place-items-center rounded-2xl ${card.tone}`}>
                <card.icon className="size-5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-ink-soft">{card.label}</p>
                <p className="font-display text-2xl leading-tight">{card.value}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="mt-7 flex gap-2 overflow-x-auto border-b border-line pb-2">
          {TABS.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`relative flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition ${
                tab === item.id ? "bg-ink text-cream" : "text-ink-soft hover:bg-cream-2"
              }`}
            >
              <item.icon className="size-4" />
              {item.label}
              {item.id === "orders" && stats?.activeOrders ? (
                <span className="grid size-5 place-items-center rounded-full bg-ember text-[10px] text-white">
                  {stats.activeOrders}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {/* ------------------------------- orders tab ------------------------------ */}
        {tab === "orders" && (
          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                {(["active", "completed"] as const).map((value) => (
                  <button
                    key={value}
                    onClick={() => setFilter(value)}
                    className={`rounded-full px-3.5 py-2 text-xs font-bold capitalize transition ${
                      filter === value
                        ? "bg-ink text-cream"
                        : "border border-line bg-white text-ink-soft hover:border-ember"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
              <p className="flex items-center gap-1.5 text-[11px] text-ink-soft">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-herb/60" />
                  <span className="relative inline-flex size-2 rounded-full bg-herb" />
                </span>
                Refreshing every 10s
              </p>
            </div>

            {orders.length === 0 ? (
              <div className="card mt-5 flex flex-col items-center gap-3 px-6 py-14 text-center">
                <span className="grid size-16 place-items-center rounded-2xl bg-cream-2 text-3xl">🧑‍🍳</span>
                <h3 className="font-display text-2xl">
                  {filter === "active" ? "No live orders" : "No completed orders yet"}
                </h3>
                <p className="max-w-sm text-sm text-ink-soft">
                  {filter === "active"
                    ? "New orders will appear here the moment a customer checks out."
                    : "Delivered and cancelled orders will show up here."}
                </p>
              </div>
            ) : (
              <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {orders.map((order) => {
                  const next = NEXT_ACTION[order.status];
                  const canCancel = ["placed", "confirmed"].includes(order.status);
                  return (
                    <motion.article
                      key={order.id}
                      layout
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="card flex flex-col p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-extrabold uppercase tracking-wide text-ember">
                            {order.code}
                          </p>
                          <p className="mt-1 font-bold">{order.customer_name}</p>
                          <p className="text-[11px] text-ink-soft">
                            {timeAgo(order.created_at)} · {order.item_count} item
                            {order.item_count === 1 ? "" : "s"} · {inr(order.total)}
                          </p>
                        </div>
                        <StatusBadge status={order.status} />
                      </div>

                      <div className="mt-3 rounded-xl bg-cream-2/70 p-3 text-[11px] leading-relaxed text-ink-soft">
                        <p className="line-clamp-2">{order.address}</p>
                        <p className="mt-1 font-semibold">{order.phone}</p>
                        {order.notes && <p className="mt-1 italic">“{order.notes}”</p>}
                      </div>

                      <div className="mt-auto flex gap-2 pt-3">
                        {next ? (
                          <Button
                            size="sm"
                            className="flex-1"
                            loading={busyId === order.id}
                            onClick={() => advance(order, next.status)}
                          >
                            <next.icon className="size-3.5" /> {next.label}
                          </Button>
                        ) : (
                          <span className="flex flex-1 items-center gap-1.5 text-[11px] font-semibold text-ink-soft">
                            <CheckCircle2 className="size-3.5 text-herb" /> Completed
                          </span>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => openDetail(order.id)}>
                          View
                        </Button>
                        {canCancel && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="px-2.5 text-rose-600"
                            onClick={() => advance(order, "cancelled")}
                            aria-label="Cancel order"
                          >
                            <XCircle className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* -------------------------------- menu tab ------------------------------ */}
        {tab === "menu" && (
          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-soft">
                {menu.length} dishes · {menu.filter((item) => item.is_available !== 1).length} sold out
              </p>
              <Button size="sm" onClick={openNewDish}>
                <Plus className="size-4" /> Add a dish
              </Button>
            </div>

            <div className="mt-4 space-y-2">
              {menu.map((item) => (
                <div key={item.id} className="card flex flex-wrap items-center gap-3 p-3">
                  <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-cream-2 text-2xl">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                    ) : (
                      item.emoji
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold">{item.name}</p>
                      {item.is_veg ? (
                        <span className="text-[9px] font-bold uppercase text-herb">Veg</span>
                      ) : null}
                      {item.is_popular ? (
                        <span className="rounded-full bg-saffron/25 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800">
                          Bestseller
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-[11px] text-ink-soft">
                      {item.category} · {inr(item.price)}
                    </p>
                  </div>

                  <button
                    onClick={() => toggleAvailability(item)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide transition ${
                      item.is_available === 1
                        ? "bg-herb-soft text-herb hover:bg-herb/20"
                        : "bg-rose-100 text-rose-600 hover:bg-rose-200"
                    }`}
                  >
                    {item.is_available === 1 ? "Available" : "Sold out"}
                  </button>
                  <button
                    onClick={() => openEditDish(item)}
                    className="rounded-lg p-2 text-ink-soft transition hover:bg-cream-2 hover:text-ink"
                    aria-label={`Edit ${item.name}`}
                  >
                    <Pencil className="size-4" />
                  </button>
                  <button
                    onClick={() => removeDish(item)}
                    className="rounded-lg p-2 text-ink-soft transition hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Delete ${item.name}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
              {menu.length === 0 && (
                <div className="card px-6 py-12 text-center">
                  <p className="text-3xl">🍽️</p>
                  <h3 className="mt-2 font-display text-2xl">Your menu is empty</h3>
                  <p className="mt-1 text-sm text-ink-soft">Add your first dish to start taking orders.</p>
                  <Button className="mt-4" size="sm" onClick={openNewDish}>
                    <Plus className="size-4" /> Add a dish
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ------------------------------- coupons tab ---------------------------- */}
        {tab === "coupons" && (
          <div className="mt-6 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
            <form onSubmit={createCoupon} className="card h-fit p-5">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-ember-soft text-ember-600">
                  <Ticket className="size-4" />
                </span>
                <h2 className="font-display text-xl">New coupon</h2>
              </div>

              <div className="mt-4 space-y-3.5">
                <Field
                  label="Code"
                  value={couponForm.code}
                  onChange={(event) =>
                    setCouponForm({ ...couponForm, code: event.target.value.toUpperCase() })
                  }
                  placeholder="MONSOON20"
                  required
                  minLength={3}
                  maxLength={20}
                />
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <label className="block">
                    <span className="label">Type</span>
                    <select
                      value={couponForm.type}
                      onChange={(event) =>
                        setCouponForm({ ...couponForm, type: event.target.value as "percent" | "flat" })
                      }
                      className="field"
                    >
                      <option value="percent">Percent off</option>
                      <option value="flat">Flat ₹ off</option>
                    </select>
                  </label>
                  <Field
                    label={couponForm.type === "percent" ? "Percent" : "Rupees off"}
                    type="number"
                    min={1}
                    value={couponForm.value}
                    onChange={(event) => setCouponForm({ ...couponForm, value: event.target.value })}
                    required
                  />
                </div>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <Field
                    label="Minimum order (₹)"
                    type="number"
                    min={0}
                    value={couponForm.minOrder}
                    onChange={(event) => setCouponForm({ ...couponForm, minOrder: event.target.value })}
                  />
                  {couponForm.type === "percent" && (
                    <Field
                      label="Max discount (₹)"
                      type="number"
                      min={1}
                      value={couponForm.maxDiscount}
                      onChange={(event) =>
                        setCouponForm({ ...couponForm, maxDiscount: event.target.value })
                      }
                    />
                  )}
                </div>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <Field
                    label="Redemption limit"
                    type="number"
                    min={1}
                    value={couponForm.usageLimit}
                    onChange={(event) => setCouponForm({ ...couponForm, usageLimit: event.target.value })}
                  />
                  <Field
                    label="Valid for (days)"
                    type="number"
                    min={1}
                    value={couponForm.daysValid}
                    onChange={(event) => setCouponForm({ ...couponForm, daysValid: event.target.value })}
                  />
                </div>
                <Button type="submit" className="w-full" loading={savingCoupon}>
                  Launch coupon
                </Button>
              </div>
            </form>

            <div>
              <h2 className="font-display text-xl">Your coupons</h2>
              <p className="mt-1 text-xs text-ink-soft">
                Platform-wide offers are shown too — you can't disable those.
              </p>
              <div className="mt-4 space-y-2">
                {coupons.map((coupon) => (
                  <div key={coupon.id} className="card flex items-center gap-3 p-3.5">
                    <span className="grid size-10 place-items-center rounded-xl bg-cream-2 text-lg">🎟️</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold tracking-wide">{coupon.code}</p>
                      <p className="text-[11px] text-ink-soft">
                        {coupon.description} · {coupon.used_count} used
                        {coupon.usage_limit ? `/${coupon.usage_limit}` : ""}
                      </p>
                    </div>
                    {coupon.store_id ? (
                      <button
                        onClick={() => toggleCoupon(coupon)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                          coupon.is_active
                            ? "bg-herb-soft text-herb"
                            : "bg-rose-100 text-rose-600"
                        }`}
                      >
                        {coupon.is_active ? "Active" : "Paused"}
                      </button>
                    ) : (
                      <span className="rounded-full bg-cream-2 px-2.5 py-1 text-[10px] font-bold uppercase text-ink-soft">
                        Platform
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------- settings tab --------------------------- */}
        {tab === "settings" && (
          <form onSubmit={saveProfile} className="card mt-6 max-w-2xl p-6">
            <h2 className="font-display text-xl">Store settings</h2>
            <p className="mt-1 text-xs text-ink-soft">
              These appear on your public menu page and drive delivery pricing.
            </p>

            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_100px]">
                <Field
                  label="Restaurant name"
                  value={profile.name}
                  onChange={(event) => setProfile({ ...profile, name: event.target.value })}
                  required
                />
                <Field
                  label="Emoji"
                  value={profile.emoji}
                  onChange={(event) => setProfile({ ...profile, emoji: event.target.value })}
                  maxLength={8}
                />
              </div>
              <TextArea
                label="Short description"
                value={profile.description}
                onChange={(event) => setProfile({ ...profile, description: event.target.value })}
                maxLength={300}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Phone"
                  value={profile.phone}
                  onChange={(event) => setProfile({ ...profile, phone: event.target.value })}
                />
                <Field
                  label="Address"
                  value={profile.address}
                  onChange={(event) => setProfile({ ...profile, address: event.target.value })}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field
                  label="Delivery ETA (min)"
                  type="number"
                  min={10}
                  max={120}
                  value={profile.eta}
                  onChange={(event) => setProfile({ ...profile, eta: event.target.value })}
                />
                <Field
                  label="Delivery fee (₹)"
                  type="number"
                  min={0}
                  value={profile.fee}
                  onChange={(event) => setProfile({ ...profile, fee: event.target.value })}
                />
                <Field
                  label="Min order (₹)"
                  type="number"
                  min={0}
                  value={profile.minOrder}
                  onChange={(event) => setProfile({ ...profile, minOrder: event.target.value })}
                />
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-line bg-cream-2/60 px-4 py-3">
                <div>
                  <p className="text-sm font-bold">Accepting orders</p>
                  <p className="text-[11px] text-ink-soft">
                    Closed stores stay visible but can't be ordered from.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleOpen}
                  className={`relative h-7 w-12 rounded-full transition ${
                    store.is_open ? "bg-herb" : "bg-line"
                  }`}
                  aria-label="Toggle store availability"
                >
                  <span
                    className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${
                      store.is_open ? "left-6" : "left-1"
                    }`}
                  />
                </button>
              </div>
              <Button type="submit" loading={savingProfile}>
                Save store details
              </Button>
            </div>
          </form>
        )}
      </div>

      {/* -------------------------------- detail modal --------------------------- */}
      <Modal
        open={!!detail || detailLoading}
        onClose={() => setDetail(null)}
        title={detail ? `Order ${detail.code}` : "Loading order"}
        width="max-w-2xl"
      >
        {!detail ? (
          <p className="text-sm text-ink-soft">Fetching order…</p>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold">{detail.customer_name}</p>
                <p className="text-xs text-ink-soft">
                  {shortDate(detail.created_at)} · {detail.payment_method.toUpperCase()}
                </p>
              </div>
              <StatusBadge status={detail.status} />
            </div>

            <div className="space-y-2 rounded-2xl bg-white p-3">
              {detail.items?.map((line) => (
                <div key={line.id} className="flex items-center justify-between text-sm">
                  <span>
                    {line.emoji} {line.name}{" "}
                    <span className="text-ink-soft">× {line.qty}</span>
                  </span>
                  <span className="font-semibold">{inr(line.price * line.qty)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-line pt-2 text-sm font-bold">
                <span>Total</span>
                <span>{inr(detail.total)}</span>
              </div>
              {detail.discount > 0 && (
                <p className="text-[11px] text-herb">
                  {detail.coupon_code} saved the customer {inr(detail.discount)}
                </p>
              )}
            </div>

            <div className="rounded-2xl bg-white p-3 text-xs leading-relaxed text-ink-soft">
              <p className="font-semibold text-ink">Deliver to</p>
              <p>{detail.address}</p>
              <p className="mt-1">{detail.phone}</p>
              {detail.notes && <p className="mt-2 italic">“{detail.notes}”</p>}
            </div>

            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-ink-soft">
                Order trail
              </p>
              <div className="space-y-1.5">
                <AnimatePresence initial={false}>
                  {detail.events?.map((event) => (
                    <motion.div
                      key={event.id}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center gap-2 text-[11px]"
                    >
                      <span className="size-1.5 rounded-full bg-ember" />
                      <span className="font-semibold capitalize">{event.status.replace(/_/g, " ")}</span>
                      <span className="text-ink-soft">· {shortDate(event.created_at)}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>

            {NEXT_ACTION[detail.status] && (
              <Button
                className="w-full"
                loading={busyId === detail.id}
                onClick={async () => {
                  await advance(detail, NEXT_ACTION[detail.status].status);
                  setDetail(null);
                }}
              >
                {NEXT_ACTION[detail.status].label}
              </Button>
            )}
          </div>
        )}
      </Modal>

      {/* --------------------------------- dish modal ---------------------------- */}
      <Modal
        open={dishModal}
        onClose={() => setDishModal(false)}
        title={editingDish ? "Edit dish" : "Add a dish"}
      >
        <form onSubmit={saveDish} className="space-y-3.5">
          <div className="grid gap-3.5 sm:grid-cols-[1fr_90px]">
            <Field
              label="Dish name"
              value={dishForm.name}
              onChange={(event) => setDishForm({ ...dishForm, name: event.target.value })}
              placeholder="Paneer Tikka Masala"
              required
              minLength={2}
            />
            <Field
              label="Emoji"
              value={dishForm.emoji}
              onChange={(event) => setDishForm({ ...dishForm, emoji: event.target.value })}
              maxLength={8}
            />
          </div>
          <TextArea
            label="Description"
            value={dishForm.description}
            onChange={(event) => setDishForm({ ...dishForm, description: event.target.value })}
            placeholder="What makes this dish special?"
            maxLength={240}
          />
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field
              label="Price (₹)"
              type="number"
              min={1}
              value={dishForm.price}
              onChange={(event) => setDishForm({ ...dishForm, price: event.target.value })}
              required
            />
            <Field
              label="Category"
              value={dishForm.category}
              onChange={(event) => setDishForm({ ...dishForm, category: event.target.value })}
              placeholder="Mains"
              required
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {[
              { key: "isVeg" as const, label: "Vegetarian" },
              { key: "isPopular" as const, label: "Bestseller" },
              { key: "isAvailable" as const, label: "Available" },
            ].map((toggle) => (
              <button
                key={toggle.key}
                type="button"
                onClick={() => setDishForm({ ...dishForm, [toggle.key]: !dishForm[toggle.key] })}
                className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                  dishForm[toggle.key]
                    ? "border-ink bg-ink text-cream"
                    : "border-line bg-white text-ink-soft"
                }`}
              >
                {toggle.label}
              </button>
            ))}
          </div>

          <Button type="submit" className="w-full" loading={savingDish}>
            {editingDish ? "Save changes" : "Add to menu"}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
