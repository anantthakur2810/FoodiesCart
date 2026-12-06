import { hashPassword } from "./crypto.ts";
import { all, one, run } from "./db.ts";
import dishImages from "./dish-images.json" with { type: "json" };

type SeedItem = {
  name: string;
  description: string;
  price: number;
  category: string;
  emoji: string;
  isVeg?: boolean;
  isPopular?: boolean;
};

const KITCHENS: Array<{
  name: string;
  email: string;
  ownerName: string;
  cuisine: string;
  description: string;
  address: string;
  emoji: string;
  accent: string;
  rating: number;
  eta: number;
  fee: number;
  minOrder: number;
  discount: string | null;
  items: SeedItem[];
}> = [
  {
    name: "Spice Route",
    email: "spice@foodiescart.test",
    ownerName: "Ramesh Iyer",
    cuisine: "North Indian",
    description:
      "Slow-cooked curries, charcoal tandoor and biryani dum-sealed in clay pots. A family kitchen since 1998.",
    address: "12 Lantern Lane, Koramangala",
    emoji: "🍛",
    accent: "spice",
    rating: 4.7,
    eta: 32,
    fee: 29,
    minOrder: 149,
    discount: "20% off up to ₹120",
    items: [
      { name: "Butter Chicken", description: "Tandoor chicken in a silky tomato-butter gravy, finished with cream.", price: 289, category: "Mains", emoji: "🍗", isPopular: true },
      { name: "Paneer Tikka Masala", description: "Charred paneer, bell peppers and a smoky masala gravy.", price: 269, category: "Mains", emoji: "🧀", isVeg: true },
      { name: "Hyderabadi Chicken Biryani", description: "Long-grain basmati, saffron, fried onions and raita on the side.", price: 259, category: "Biryani", emoji: "🍚", isPopular: true },
      { name: "Veg Dum Biryani", description: "Seasonal vegetables and basmati sealed and slow-cooked with whole spices.", price: 219, category: "Biryani", emoji: "🥘", isVeg: true },
      { name: "Garlic Butter Naan", description: "Tandoor-blistered naan brushed with garlic butter.", price: 49, category: "Breads", emoji: "🫓", isVeg: true },
      { name: "Tandoori Platter", description: "Malai chicken tikka, paneer tikka, seekh kebab and grilled onions.", price: 349, category: "Starters", emoji: "🍢" },
      { name: "Mango Lassi", description: "Alphonso mango, thick yoghurt, a pinch of cardamom.", price: 79, category: "Drinks", emoji: "🥭", isVeg: true },
      { name: "Gulab Jamun", description: "Two warm milk dumplings soaked in rose syrup.", price: 99, category: "Desserts", emoji: "🍮", isVeg: true },
    ],
  },
  {
    name: "Burger Barn",
    email: "burger@foodiescart.test",
    ownerName: "Dev Malhotra",
    cuisine: "American",
    description:
      "Smash patties, brioche buns and hand-cut fries. Loud music, honest burgers, open until 3am.",
    address: "44 Foundry Road, Indiranagar",
    emoji: "🍔",
    accent: "bbq",
    rating: 4.5,
    eta: 25,
    fee: 39,
    minOrder: 199,
    discount: "Free peri-peri fries over ₹499",
    items: [
      { name: "Classic Smash Burger", description: "Double-smashed patty, American cheese, pickles, barn sauce.", price: 219, category: "Burgers", emoji: "🍔", isPopular: true },
      { name: "Double Cheese Melt", description: "Two patties, aged cheddar, caramelised onion, brioche.", price: 289, category: "Burgers", emoji: "🧀", isPopular: true },
      { name: "Crispy Chicken Burger", description: "Buttermilk-brined thigh, slaw and chipotle mayo.", price: 249, category: "Burgers", emoji: "🍗" },
      { name: "Peri Peri Fries", description: "Hand-cut fries tossed in house peri-peri dust.", price: 129, category: "Sides", emoji: "🍟", isVeg: true },
      { name: "Crunchy Onion Rings", description: "Beer-battered rings with a smoky dip.", price: 149, category: "Sides", emoji: "🧅", isVeg: true },
      { name: "Buffalo Wings", description: "Six wings glazed hot and sticky, blue cheese dip.", price: 259, category: "Sides", emoji: "🍗" },
      { name: "Salted Chocolate Shake", description: "Thick cocoa shake with a salted caramel swirl.", price: 169, category: "Drinks", emoji: "🥤", isVeg: true },
    ],
  },
  {
    name: "Tokyo Bowl",
    email: "tokyo@foodiescart.test",
    ownerName: "Aiko Tanaka",
    cuisine: "Japanese",
    description:
      "18-hour broths, hand-pressed sushi and donburi bowls. Fish delivered fresh every morning.",
    address: "7 Sakura Street, HSR Layout",
    emoji: "🍜",
    accent: "ocean",
    rating: 4.8,
    eta: 35,
    fee: 49,
    minOrder: 249,
    discount: "10% off your first bowl",
    items: [
      { name: "Spicy Miso Ramen", description: "Springy noodles, chashu, ajitama egg and house chilli oil.", price: 329, category: "Ramen", emoji: "🍜", isPopular: true },
      { name: "Chicken Katsu Curry", description: "Panko-crusted chicken, Japanese curry and pickles.", price: 349, category: "Mains", emoji: "🍛" },
      { name: "Salmon Poke Bowl", description: "Sushi rice, cured salmon, avocado, edamame and yuzu dressing.", price: 389, category: "Bowls", emoji: "🐟", isPopular: true },
      { name: "Vegetable Gyoza", description: "Six pan-fried dumplings with a black vinegar dip.", price: 179, category: "Small plates", emoji: "🥟", isVeg: true },
      { name: "Salted Edamame", description: "Steamed soy beans, flaky sea salt, togarashi.", price: 129, category: "Small plates", emoji: "🌱", isVeg: true },
      { name: "Matcha Cheesecake", description: "Baked cheesecake with Uji matcha and white chocolate.", price: 199, category: "Desserts", emoji: "🍰", isVeg: true },
    ],
  },
  {
    name: "Green Leaf",
    email: "greenleaf@foodiescart.test",
    ownerName: "Mira Shah",
    cuisine: "Healthy",
    description:
      "Cold-pressed juices, grain bowls and salads built from local farm produce. Nutrition listed on every card.",
    address: "3 Linden Walk, Jayanagar",
    emoji: "🥗",
    accent: "herb",
    rating: 4.6,
    eta: 20,
    fee: 25,
    minOrder: 149,
    discount: "Flat ₹75 off over ₹349",
    items: [
      { name: "Buddha Bowl", description: "Quinoa, roasted pumpkin, chickpeas, kale and tahini drizzle.", price: 269, category: "Bowls", emoji: "🥗", isVeg: true, isPopular: true },
      { name: "Grilled Chicken Salad", description: "Chargrilled chicken, leaves, cherry tomato and lemon vinaigrette.", price: 299, category: "Salads", emoji: "🥬" },
      { name: "Smashed Avocado Toast", description: "Sourdough, avocado, chilli flakes, lime and pumpkin seeds.", price: 199, category: "Breakfast", emoji: "🥑", isVeg: true },
      { name: "Quinoa Power Wrap", description: "Quinoa, grilled veg, hummus and rocket in a whole-wheat wrap.", price: 229, category: "Wraps", emoji: "🌯", isVeg: true },
      { name: "Cold Pressed Sunrise", description: "Carrot, orange, ginger and turmeric. 300ml.", price: 149, category: "Juices", emoji: "🍊", isVeg: true, isPopular: true },
      { name: "Peanut Butter Smoothie", description: "Banana, peanut butter, oats and almond milk.", price: 179, category: "Juices", emoji: "🥤", isVeg: true },
    ],
  },
  {
    name: "Napoli Pizza Co.",
    email: "napoli@foodiescart.test",
    ownerName: "Luca Bianchi",
    cuisine: "Italian",
    description:
      "Naples-style dough proved for 48 hours and baked at 480°C. San Marzano tomatoes, buffalo mozzarella.",
    address: "21 Old Mill Road, Whitefield",
    emoji: "🍕",
    accent: "sun",
    rating: 4.4,
    eta: 30,
    fee: 35,
    minOrder: 199,
    discount: "Buy 1 get 1 on classics",
    items: [
      { name: "Margherita", description: "San Marzano tomato, buffalo mozzarella, basil and olive oil.", price: 249, category: "Pizza", emoji: "🍕", isVeg: true, isPopular: true },
      { name: "Pepperoni Punch", description: "Double pepperoni, mozzarella and hot honey.", price: 329, category: "Pizza", emoji: "🍕", isPopular: true },
      { name: "Truffle Mushroom Pizza", description: "Wild mushrooms, truffle cream, fontina and thyme.", price: 379, category: "Pizza", emoji: "🍄", isVeg: true },
      { name: "Garlic Breadsticks", description: "Baked dough knots with garlic butter and parmesan.", price: 119, category: "Sides", emoji: "🥖", isVeg: true },
      { name: "Chicken Alfredo Pasta", description: "Fettuccine, grilled chicken and a parmesan cream sauce.", price: 299, category: "Pasta", emoji: "🍝" },
      { name: "Classic Tiramisu", description: "Espresso-soaked savoiardi and mascarpone cream.", price: 189, category: "Desserts", emoji: "🍰", isVeg: true },
    ],
  },
];

const COUPONS = [
  { code: "WELCOME20", description: "20% off your order, up to ₹120", type: "percent", value: 20, min: 199, max: 120, limit: 1000 },
  { code: "FEAST50", description: "50% off big orders, up to ₹150", type: "percent", value: 50, min: 499, max: 150, limit: 500 },
  { code: "FLAT75", description: "Flat ₹75 off orders over ₹349", type: "flat", value: 75, min: 349, max: null as number | null, limit: 800 },
  { code: "TASTY10", description: "10% off, up to ₹60 — no minimum", type: "percent", value: 10, min: 0, max: 60, limit: 2000 },
];

const photoByName = new Map(
  (dishImages.dishes as Array<{ name: string; file: string; credit: string; license: string }>).map(
    (entry) => [entry.name, entry],
  ),
);
const coverByStore = new Map(
  (dishImages.covers as Array<{ store: string; file: string }>).map((entry) => [entry.store, entry.file]),
);

export async function seedIfEmpty() {
  const existing = await one<{ n: number }>("SELECT COUNT(*) AS n FROM stores");
  if (existing && existing.n > 0) return;

  const now = Date.now();
  const customerHash = await hashPassword("Foodies123!");
  const storeHash = await hashPassword("Kitchen123!");

  await run(
    "INSERT INTO users (name, email, password_hash, phone, address, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    "Aditi Rao",
    "aditi@foodiescart.test",
    customerHash,
    "+91 98765 43210",
    "42 Jasmine Apartments, 5th Block, Koramangala, Bengaluru 560095",
    now,
  );
  const userId = Number((await one<{ id: number }>("SELECT id FROM users WHERE email = ?", "aditi@foodiescart.test"))!.id);

  const insertStore = async (k: (typeof KITCHENS)[number]) =>
    Number(
      (
        await run(
          `INSERT INTO stores (name, email, owner_name, password_hash, phone, cuisine, description, address,
                               emoji, cover, accent, rating, eta_minutes, delivery_fee, min_order, is_open, discount_text, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
          k.name,
          k.email,
          k.ownerName,
          storeHash,
          "+91 90000 00000",
          k.cuisine,
          k.description,
          k.address,
          k.emoji,
          coverByStore.get(k.name) ?? null,
          k.accent,
          k.rating,
          k.eta,
          k.fee,
          k.minOrder,
          k.discount,
          now,
        )
      ).lastInsertRowid,
    );

  for (const kitchen of KITCHENS) {
    const storeId = await insertStore(kitchen);
    for (const item of kitchen.items) {
      const photo = photoByName.get(item.name);
      await run(
        `INSERT INTO menu_items (store_id, name, description, price, category, emoji, is_veg, is_popular, is_available, image, image_credit, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
        storeId,
        item.name,
        item.description,
        item.price,
        item.category,
        item.emoji,
        item.isVeg ? 1 : 0,
        item.isPopular ? 1 : 0,
        photo?.file ?? null,
        photo ? `${photo.credit} · ${photo.license}` : null,
        now,
      );
    }
  }

  for (const coupon of COUPONS) {
    await run(
      `INSERT INTO coupons (code, description, type, value, min_order, max_discount, usage_limit, used_count, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      coupon.code,
      coupon.description,
      coupon.type,
      coupon.value,
      coupon.min,
      coupon.max,
      coupon.limit,
      0,
      now,
    );
  }

  // A live order and a completed one so tracking has something to show on first run.
  const spice = (await one<{ id: number; eta_minutes: number; delivery_fee: number }>(
    "SELECT id, eta_minutes, delivery_fee FROM stores WHERE email = ?",
    "spice@foodiescart.test",
  ))!;
  const demoItems = await all<{ id: number; name: string; emoji: string; image: string | null; price: number }>(
    "SELECT id, name, emoji, image, price FROM menu_items WHERE store_id = ? LIMIT 2",
    spice.id,
  );

  const makeOrder = async (status: string, minutesAgo: number, steps: string[]) => {
    const subtotal = demoItems.reduce((sum, i) => sum + i.price, 0);
    const tax = Math.round(subtotal * 0.05 * 100) / 100;
    const total = subtotal + spice.delivery_fee + tax;
    const createdAt = now - minutesAgo * 60_000;
    const orderId = Number(
      (
        await run(
          `INSERT INTO orders (code, user_id, store_id, status, subtotal, discount, delivery_fee, tax, total,
                               address, phone, notes, payment_method, rider, eta_minutes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, 'cod', ?, ?, ?, ?)`,
          `FC-DEMO${Math.floor(Math.random() * 90 + 10)}`,
          userId,
          spice.id,
          status,
          subtotal,
          spice.delivery_fee,
          tax,
          total,
          "42 Jasmine Apartments, 5th Block, Koramangala, Bengaluru 560095",
          "+91 98765 43210",
          "Please ring the bell twice.",
          status === "delivered" ? "Neha K." : "Aarav M.",
          spice.eta_minutes,
          createdAt,
          createdAt,
        )
      ).lastInsertRowid,
    );
    for (const item of demoItems) {
      await run(
        "INSERT INTO order_items (order_id, item_id, name, emoji, image, price, qty) VALUES (?, ?, ?, ?, ?, ?, 1)",
        orderId,
        item.id,
        item.name,
        item.emoji,
        item.image,
        item.price,
      );
    }
    for (let index = 0; index < steps.length; index += 1) {
      await run(
        "INSERT INTO order_events (order_id, status, note, created_at) VALUES (?, ?, ?, ?)",
        orderId,
        steps[index]!,
        null,
        createdAt + index * 4 * 60_000,
      );
    }
  };

  await makeOrder("preparing", 9, ["placed", "confirmed", "preparing"]);
  await makeOrder("delivered", 60 * 26, ["placed", "confirmed", "preparing", "out_for_delivery", "delivered"]);
}
