export type User = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  created_at: number;
};

export type Store = {
  id: number;
  name: string;
  email?: string;
  owner_name?: string;
  phone?: string;
  cuisine: string;
  description: string;
  address: string;
  emoji: string;
  cover?: string | null;
  accent: string;
  rating: number;
  eta_minutes: number;
  delivery_fee: number;
  min_order: number;
  is_open: number;
  discount_text: string | null;
  item_count?: number;
  created_at?: number;
};

export type MenuItem = {
  id: number;
  store_id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  emoji: string;
  is_veg: number;
  is_popular: number;
  is_available: number;
  image?: string | null;
  image_credit?: string | null;
  store_name?: string;
  eta_minutes?: number;
  rating?: number;
};

export type Coupon = {
  id: number;
  code: string;
  description: string;
  type: "percent" | "flat";
  value: number;
  min_order: number;
  max_discount: number | null;
  expires_at: number | null;
  usage_limit: number | null;
  used_count: number;
  is_active?: number;
  store_id?: number | null;
};

export type OrderStatus =
  | "placed"
  | "confirmed"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type OrderEvent = {
  id: number;
  status: OrderStatus;
  note: string | null;
  created_at: number;
};

export type OrderLine = {
  id: number;
  item_id: number | null;
  name: string;
  emoji: string;
  image?: string | null;
  price: number;
  qty: number;
};

export type Order = {
  id: number;
  code: string;
  user_id: number;
  store_id: number;
  status: OrderStatus;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  tax: number;
  total: number;
  coupon_code: string | null;
  address: string;
  phone: string;
  notes: string | null;
  payment_method: string;
  rider: string | null;
  eta_minutes: number;
  created_at: number;
  updated_at: number;
  store_name?: string;
  store_emoji?: string;
  store_cuisine?: string;
  store_address?: string;
  store_phone?: string;
  customer_name?: string;
  item_count?: number;
  items?: OrderLine[];
  events?: OrderEvent[];
};

export type OrderSummary = Pick<
  Order,
  | "id"
  | "code"
  | "status"
  | "total"
  | "subtotal"
  | "discount"
  | "created_at"
  | "updated_at"
  | "store_name"
  | "store_emoji"
  | "store_cuisine"
  | "item_count"
>;
