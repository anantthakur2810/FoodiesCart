/**
 * Downloads freely licensed food photography from Wikimedia Commons for the
 * demo menu, writes attribution data and a contact sheet for visual review.
 *
 * Usage: bun scripts/fetch-images.ts
 */
import { mkdirSync, existsSync } from "node:fs";

const UA = "FoodiesCartDemo/1.0 (demo@foodiescart.test)";
const DISH_DIR = "public/images/dishes";
const COVER_DIR = "public/images/covers";

type Target = { name: string; slug: string; queries: string[] };

const DISHES: Target[] = [
  { name: "Butter Chicken", slug: "butter-chicken", queries: ["butter chicken", "murgh makhani"] },
  { name: "Paneer Tikka Masala", slug: "paneer-tikka-masala", queries: ["paneer tikka masala", "paneer tikka"] },
  { name: "Hyderabadi Chicken Biryani", slug: "chicken-biryani", queries: ["hyderabadi biryani", "chicken biryani"] },
  { name: "Veg Dum Biryani", slug: "veg-biryani", queries: ["vegetable biryani", "veg biryani"] },
  { name: "Garlic Butter Naan", slug: "garlic-naan", queries: ["garlic naan", "naan bread"] },
  { name: "Tandoori Platter", slug: "tandoori-platter", queries: ["tandoori chicken", "tandoori platter"] },
  { name: "Mango Lassi", slug: "mango-lassi", queries: ["mango lassi", "lassi"] },
  { name: "Gulab Jamun", slug: "gulab-jamun", queries: ["gulab jamun", "indian sweets"] },

  { name: "Classic Smash Burger", slug: "smash-burger", queries: ["cheeseburger", "hamburger"] },
  { name: "Double Cheese Melt", slug: "double-cheese-burger", queries: ["double cheeseburger", "cheese burger"] },
  { name: "Crispy Chicken Burger", slug: "chicken-burger", queries: ["chicken burger", "fried chicken sandwich"] },
  { name: "Peri Peri Fries", slug: "peri-peri-fries", queries: ["french fries", "fries"] },
  { name: "Crunchy Onion Rings", slug: "onion-rings", queries: ["onion rings", "fried onion rings"] },
  { name: "Buffalo Wings", slug: "buffalo-wings", queries: ["buffalo wings", "chicken wings"] },
  { name: "Salted Chocolate Shake", slug: "chocolate-shake", queries: ["chocolate milkshake", "milkshake"] },

  { name: "Spicy Miso Ramen", slug: "miso-ramen", queries: ["miso ramen", "ramen bowl"] },
  { name: "Chicken Katsu Curry", slug: "katsu-curry", queries: ["katsu curry", "chicken katsu"] },
  { name: "Salmon Poke Bowl", slug: "salmon-poke", queries: ["poke bowl salmon", "salmon poke"] },
  { name: "Vegetable Gyoza", slug: "gyoza", queries: ["gyoza", "japanese dumplings"] },
  { name: "Salted Edamame", slug: "edamame", queries: ["edamame", "edamame beans"] },
  { name: "Matcha Cheesecake", slug: "matcha-cheesecake", queries: ["matcha cheesecake", "matcha cake"] },

  { name: "Buddha Bowl", slug: "buddha-bowl", queries: ["buddha bowl", "vegetable bowl"] },
  { name: "Grilled Chicken Salad", slug: "chicken-salad", queries: ["chicken salad", "grilled chicken salad"] },
  { name: "Smashed Avocado Toast", slug: "avocado-toast", queries: ["avocado toast", "avocado on toast"] },
  { name: "Quinoa Power Wrap", slug: "quinoa-wrap", queries: ["vegetable wrap", "burrito wrap"] },
  { name: "Cold Pressed Sunrise", slug: "carrot-juice", queries: ["carrot juice", "orange juice glass"] },
  { name: "Peanut Butter Smoothie", slug: "smoothie", queries: ["smoothie glass", "banana smoothie"] },

  { name: "Margherita", slug: "margherita", queries: ["pizza margherita", "margherita pizza"] },
  { name: "Pepperoni Punch", slug: "pepperoni-pizza", queries: ["pepperoni pizza", "pizza pepperoni"] },
  { name: "Truffle Mushroom Pizza", slug: "mushroom-pizza", queries: ["mushroom pizza", "pizza funghi"] },
  { name: "Garlic Breadsticks", slug: "garlic-bread", queries: ["garlic bread", "breadsticks"] },
  { name: "Chicken Alfredo Pasta", slug: "alfredo-pasta", queries: ["fettuccine alfredo", "chicken pasta"] },
  { name: "Classic Tiramisu", slug: "tiramisu", queries: ["tiramisu", "tiramisu dessert"] },
];

const COVERS: Array<{ store: string; slug: string; queries: string[] }> = [
  { store: "Spice Route", slug: "spice-route", queries: ["indian thali", "indian food spread"] },
  { store: "Burger Barn", slug: "burger-barn", queries: ["burger and fries", "burger meal"] },
  { store: "Tokyo Bowl", slug: "tokyo-bowl", queries: ["ramen bowl", "japanese noodles bowl"] },
  { store: "Green Leaf", slug: "green-leaf", queries: ["salad bowl", "healthy salad bowl"] },
  { store: "Napoli Pizza Co.", slug: "napoli", queries: ["neapolitan pizza", "pizza oven"] },
];

type Candidate = {
  title: string;
  url: string;
  width: number;
  height: number;
  mime: string;
  credit: string;
  license: string;
  source: string;
};

function stripHtml(value: string | undefined) {
  return (value ?? "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

function score(candidate: Candidate, target: Target) {
  const title = candidate.title.toLowerCase().replace(/[_-]/g, " ");
  let value = 0;

  for (const query of target.queries) {
    const words = query.toLowerCase().split(" ").filter((word) => word.length > 2);
    const hits = words.filter((word) => title.includes(word)).length;
    value = Math.max(value, hits === words.length ? 6 : hits);
  }

  const aspect = candidate.width / candidate.height;
  if (aspect >= 1.1 && aspect <= 1.9) value += 2;
  else if (aspect < 1) value -= 3;
  if (candidate.width >= 1200) value += 1;
  if (candidate.mime === "image/jpeg") value += 1;
  if (/(logo|map|menu board|sign|diagram|poster|stamp|chart|label|package|packet|can |tin |box)/.test(title)) value -= 6;
  return value;
}

async function search(query: string): Promise<Candidate[]> {
  const endpoint = new URL("https://commons.wikimedia.org/w/api.php");
  endpoint.searchParams.set("action", "query");
  endpoint.searchParams.set("format", "json");
  endpoint.searchParams.set("generator", "search");
  endpoint.searchParams.set("gsrsearch", `filetype:bitmap ${query}`);
  endpoint.searchParams.set("gsrnamespace", "6");
  endpoint.searchParams.set("gsrlimit", "12");
  endpoint.searchParams.set("prop", "imageinfo");
  endpoint.searchParams.set("iiprop", "url|size|mime|extmetadata");
  endpoint.searchParams.set("iiurlwidth", "1400");

  const response = await fetch(endpoint, { headers: { "User-Agent": UA } });
  if (!response.ok) return [];
  const payload: any = await response.json();
  const pages = Object.values(payload?.query?.pages ?? {}) as any[];

  return pages
    .map((page) => {
      const info = page?.imageinfo?.[0];
      if (!info) return null;
      const meta = info.extmetadata ?? {};
      return {
        title: page.title.replace(/^File:/, ""),
        url: (info.thumburl ?? info.url ?? "").split("?")[0],
        width: info.thumbwidth ?? info.width ?? 0,
        height: info.thumbheight ?? info.height ?? 0,
        mime: info.mime ?? "",
        credit: stripHtml(meta.Artist?.value) || "Wikimedia Commons contributor",
        license: stripHtml(meta.LicenseShortName?.value) || "see source",
        source: info.descriptionurl ?? "",
      } as Candidate;
    })
    .filter((candidate): candidate is Candidate => Boolean(candidate?.url));
}

async function download(candidate: Candidate, destination: string) {
  const response = await fetch(candidate.url, { headers: { "User-Agent": UA } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const type = response.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) throw new Error(`not an image (${type})`);
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength < 15_000) throw new Error("file too small");
  await Bun.write(destination, buffer);
  return buffer.byteLength;
}

const entries: Array<{ name: string; file: string; credit: string; license: string; source: string }> = [];

async function pick(target: Target, folder: string) {
  const candidates: Candidate[] = [];
  for (const query of target.queries) {
    candidates.push(...(await search(query)));
    if (candidates.length >= 8) break;
  }
  if (candidates.length === 0) return null;

  const unique = new Map(candidates.map((candidate) => [candidate.url, candidate]));
  const ranked = [...unique.values()].sort((a, b) => score(b, target) - score(a, target));

  for (const candidate of ranked.slice(0, 4)) {
    try {
      await download(candidate, `${folder}/${target.slug}.jpg`);
      console.log(`✓ ${target.name} → ${target.slug}.jpg  (${candidate.title})`);
      return candidate;
    } catch (error) {
      console.log(`  retry ${target.slug}: ${(error as Error).message}`);
    }
  }
  return null;
}

mkdirSync(DISH_DIR, { recursive: true });
mkdirSync(COVER_DIR, { recursive: true });

const failures: string[] = [];

for (const dish of DISHES) {
  if (existsSync(`${DISH_DIR}/${dish.slug}.jpg`)) {
    console.log(`· skip ${dish.name} (already downloaded)`);
    continue;
  }
  const chosen = await pick(dish, DISH_DIR);
  if (!chosen) {
    failures.push(dish.name);
    continue;
  }
  entries.push({
    name: dish.name,
    file: `/images/dishes/${dish.slug}.jpg`,
    credit: chosen.credit,
    license: chosen.license,
    source: chosen.source,
  });
  await Bun.sleep(150);
}

const covers: Array<{ store: string; file: string; credit: string; license: string; source: string }> = [];
for (const cover of COVERS) {
  if (existsSync(`${COVER_DIR}/${cover.slug}.jpg`)) {
    console.log(`· skip cover ${cover.store}`);
    continue;
  }
  const chosen = await pick(
    { name: cover.store, slug: cover.slug, queries: cover.queries },
    COVER_DIR,
  );
  if (!chosen) {
    failures.push(`cover:${cover.store}`);
    continue;
  }
  covers.push({
    store: cover.store,
    file: `/images/covers/${cover.slug}.jpg`,
    credit: chosen.credit,
    license: chosen.license,
    source: chosen.source,
  });
}

const existingCredits = existsSync("server/dish-images.json")
  ? await Bun.file("server/dish-images.json").json()
  : { dishes: [], covers: [] };

const dishes = [...(existingCredits.dishes ?? []), ...entries];
const allCovers = [...(existingCredits.covers ?? []), ...covers];

await Bun.write("server/dish-images.json", JSON.stringify({ dishes, covers: allCovers }, null, 2));

const credits = [
  ...dishes.map((entry: any) => ({
    name: entry.name,
    file: entry.file,
    credit: entry.credit,
    license: entry.license,
    source: entry.source,
  })),
  ...allCovers.map((entry: any) => ({
    name: `${entry.store} cover`,
    file: entry.file,
    credit: entry.credit,
    license: entry.license,
    source: entry.source,
  })),
];
mkdirSync("src/data", { recursive: true });
await Bun.write("src/data/photo-credits.json", JSON.stringify(credits, null, 2));

// Contact sheet served from the built app for a quick visual review.
const sheetRows = [...DISHES.map((dish) => ({ label: dish.name, file: `/images/dishes/${dish.slug}.jpg` })),
  ...COVERS.map((cover) => ({ label: `COVER · ${cover.store}`, file: `/images/covers/${cover.slug}.jpg` }))];

const sheet = `<!doctype html><meta charset="utf-8"><title>Image review</title>
<style>
 body{font:12px system-ui;background:#111;color:#eee;margin:0;padding:16px}
 .grid{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}
 figure{margin:0;background:#222;border-radius:8px;overflow:hidden}
 img{width:100%;height:150px;object-fit:cover;display:block;background:#333}
 figcaption{padding:5px 7px;font-size:11px;line-height:1.3}
</style><div class="grid">
${sheetRows.map((row) => `<figure><img src="${row.file}"><figcaption>${row.label}</figcaption></figure>`).join("\n")}
</div>`;

mkdirSync("dist", { recursive: true });
await Bun.write("dist/sheet.html", sheet);

console.log(`\nDownloaded ${entries.length} dishes, ${covers.length} covers.`);
if (failures.length) console.log(`Missing: ${failures.join(", ")}`);
console.log("Review sheet: http://127.0.0.1:3001/sheet.html");
