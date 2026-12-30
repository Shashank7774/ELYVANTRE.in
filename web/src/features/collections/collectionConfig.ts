export type SubcategoryConfig = {
  slug: string;
  name: string;
  description: string;
};

export type CollectionKey = "men" | "women" | "boys" | "girls" | "baby";

export type CollectionConfig = {
  key: CollectionKey;
  route: string;
  gender: string;
  label: string;
  eyebrow: string;
  heroTitle: string;
  heroDescription: string;
  searchPlaceholder: string;
  allLabel: string;
  emptyHeading: string;
  metaTitle: string;
  metaDescription: string;
  heroGradientClass: string;
  defaultSizes: string[];
  subcategories: SubcategoryConfig[];
};

export const COLLECTION_PAGE_SIZE = 12;

export const PRICE_PRESETS = [
  { label: "Any price", value: "" },
  { label: "Under ₹500", value: "500" },
  { label: "Under ₹1,000", value: "1000" },
  { label: "Under ₹1,500", value: "1500" },
  { label: "Under ₹2,000", value: "2000" },
  { label: "Under ₹3,000", value: "3000" },
  { label: "Under ₹5,000", value: "5000" },
] as const;

export const COLLECTIONS: Record<CollectionKey, CollectionConfig> = {
  men: {
    key: "men",
    route: "/mens-wear",
    gender: "Men",
    label: "Men’s Wear",
    eyebrow: "ELYVANTRE · Men’s Collection",
    heroTitle: "Men’s Wear",
    heroDescription:
      "Everyday essentials, sharp tailoring, and relaxed layers crafted for modern men. Filter by subcategory, size, color, and budget.",
    searchPlaceholder: "Search shirts, polos, jeans, brands...",
    allLabel: "All Men’s",
    emptyHeading: "No Men’s Wear found",
    metaTitle: "Men’s Wear | ELYVANTRE",
    metaDescription:
      "Shop men's T-shirts, polo shirts, shirts, jeans, trousers, jackets, shorts, and ethnic wear at ELYVANTRE.",
    heroGradientClass: "from-[#ded5c8] via-[#d2c6b6] to-[#b9aa98]",
    defaultSizes: ["XS", "S", "M", "L", "XL", "XXL", "3XL"],
    subcategories: [
      { slug: "t-shirts", name: "T-Shirts", description: "Everyday cotton tees & relaxed fits" },
      { slug: "polo-shirts", name: "Polo Shirts", description: "Clean-collar smart casual staples" },
      { slug: "shirts", name: "Shirts", description: "Formal, casual & linen button-downs" },
      { slug: "jeans", name: "Jeans", description: "Slim, straight & relaxed denim" },
      { slug: "trousers", name: "Trousers", description: "Chinos, tailored & everyday bottoms" },
      { slug: "jackets", name: "Jackets", description: "Outerwear & layering essentials" },
      { slug: "shorts", name: "Shorts", description: "Breathable styles for warm days" },
      { slug: "ethnic-wear", name: "Ethnic Wear", description: "Kurtas & festive occasion pieces" },
    ],
  },
  women: {
    key: "women",
    route: "/womens-wear",
    gender: "Women",
    label: "Women’s Wear",
    eyebrow: "ELYVANTRE · Women’s Collection",
    heroTitle: "Women’s Wear",
    heroDescription:
      "Expressive silhouettes, effortless everyday staples, and festive elegance designed for every moment.",
    searchPlaceholder: "Search tops, kurtis, dresses, sarees...",
    allLabel: "All Women’s",
    emptyHeading: "No Women’s Wear found",
    metaTitle: "Women’s Wear | ELYVANTRE",
    metaDescription:
      "Shop women's tops, kurtis, dresses, sarees, jeans, leggings, co-ord sets, and ethnic wear at ELYVANTRE.",
    heroGradientClass: "from-[#eadbd6] via-[#dec8c1] to-[#c7a9a0]",
    defaultSizes: ["XS", "S", "M", "L", "XL", "XXL"],
    subcategories: [
      { slug: "tops", name: "Tops", description: "Everyday blouses, shirts & casual tops" },
      { slug: "kurtis", name: "Kurtis", description: "Printed, embroidered & straight kurtis" },
      { slug: "dresses", name: "Dresses", description: "Daywear, midi & occasion dresses" },
      { slug: "sarees", name: "Sarees", description: "Timeless drapes for festive moments" },
      { slug: "jeans", name: "Jeans", description: "High-rise, straight & comfort denim" },
      { slug: "leggings", name: "Leggings", description: "Soft stretch essentials for daily wear" },
      { slug: "co-ord-sets", name: "Co-ord Sets", description: "Matched sets made for easy styling" },
      { slug: "ethnic-wear", name: "Ethnic Wear", description: "Traditional styles for every celebration" },
    ],
  },
  boys: {
    key: "boys",
    route: "/boys-wear",
    gender: "Boys",
    label: "Boys Wear",
    eyebrow: "ELYVANTRE · Boys Collection",
    heroTitle: "Boys Wear",
    heroDescription:
      "Durable, comfortable, and playful outfits built for school days, weekends, and every celebration.",
    searchPlaceholder: "Search boys t-shirts, shirts, jeans, shorts...",
    allLabel: "All Boys",
    emptyHeading: "No Boys Wear found",
    metaTitle: "Boys Wear | ELYVANTRE",
    metaDescription:
      "Shop boys T-shirts, shirts, jeans, shorts, and ethnic wear at ELYVANTRE.",
    heroGradientClass: "from-[#dce3dc] via-[#cad6cb] to-[#aebcaf]",
    defaultSizes: ["1-2Y", "2-3Y", "3-4Y", "5-6Y", "7-8Y", "9-10Y", "11-12Y"],
    subcategories: [
      { slug: "t-shirts", name: "T-Shirts", description: "Soft graphic & everyday tees" },
      { slug: "shirts", name: "Shirts", description: "Smart casual & checked button-downs" },
      { slug: "jeans", name: "Jeans", description: "Easy-move denim for active days" },
      { slug: "shorts", name: "Shorts", description: "Cool cotton shorts for playtime" },
      { slug: "ethnic-wear", name: "Ethnic Wear", description: "Festive kurtas & celebration sets" },
    ],
  },
  girls: {
    key: "girls",
    route: "/girls-wear",
    gender: "Girls",
    label: "Girls Wear",
    eyebrow: "ELYVANTRE · Girls Collection",
    heroTitle: "Girls Wear",
    heroDescription:
      "Charming frocks, cheerful tops, and occasion-ready looks crafted for comfort and style.",
    searchPlaceholder: "Search frocks, tops, dresses, skirts...",
    allLabel: "All Girls",
    emptyHeading: "No Girls Wear found",
    metaTitle: "Girls Wear | ELYVANTRE",
    metaDescription:
      "Shop girls frocks, tops, dresses, skirts, jeans, and ethnic wear at ELYVANTRE.",
    heroGradientClass: "from-[#e9dfd0] via-[#dfd2be] to-[#cbb99e]",
    defaultSizes: ["1-2Y", "2-3Y", "3-4Y", "5-6Y", "7-8Y", "9-10Y", "11-12Y"],
    subcategories: [
      { slug: "frocks", name: "Frocks", description: "Twirl-ready frocks & party styles" },
      { slug: "tops", name: "Tops", description: "Pretty everyday tops & tees" },
      { slug: "dresses", name: "Dresses", description: "Easy silhouettes for outings" },
      { slug: "skirts", name: "Skirts", description: "Playful skirts for mix & match looks" },
      { slug: "jeans", name: "Jeans", description: "Comfort-fit denim for every day" },
      { slug: "ethnic-wear", name: "Ethnic Wear", description: "Festive wear with timeless charm" },
    ],
  },
  baby: {
    key: "baby",
    route: "/baby-wear",
    gender: "Baby",
    label: "Baby Wear",
    eyebrow: "ELYVANTRE · Baby Collection",
    heroTitle: "Baby Wear",
    heroDescription:
      "Gentle, breathable clothing made for newborns and toddlers — soft on delicate skin all day and night.",
    searchPlaceholder: "Search rompers, baby suits, sleepwear...",
    allLabel: "All Baby",
    emptyHeading: "No Baby Wear found",
    metaTitle: "Baby Wear | ELYVANTRE",
    metaDescription:
      "Shop baby rompers, baby suits, T-shirts, dresses, and sleepwear at ELYVANTRE.",
    heroGradientClass: "from-[#dce3e8] via-[#cbd6df] to-[#aebdc8]",
    defaultSizes: ["0-3M", "3-6M", "6-12M", "1-2Y", "2-3Y"],
    subcategories: [
      { slug: "rompers", name: "Rompers", description: "Snap-easy one-piece comfort" },
      { slug: "baby-suits", name: "Baby Suits", description: "Cozy coordinated gift & outing sets" },
      { slug: "t-shirts", name: "T-Shirts", description: "Ultra-soft everyday cotton tops" },
      { slug: "dresses", name: "Dresses", description: "Sweet breathable little dresses" },
      { slug: "sleepwear", name: "Sleepwear", description: "Snug nightwear for restful sleep" },
    ],
  },
};

export function getSubcategoryBySlug(
  collection: CollectionConfig,
  slug: string
): SubcategoryConfig | undefined {
  const normalized = slug.trim().toLowerCase();
  return collection.subcategories.find((item) => item.slug === normalized);
}

export function getSubcategoryByName(
  collection: CollectionConfig,
  name: string
): SubcategoryConfig | undefined {
  const normalized = name.trim().toLowerCase();
  return collection.subcategories.find(
    (item) => item.name.toLowerCase() === normalized
  );
}
