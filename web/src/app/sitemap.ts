import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000";
const API_BASE_URL = `${
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
}/api`;

const STATIC_ROUTES = [
  "",
  "/shop",
  "/fashion",
  "/deals",
  "/mens-wear",
  "/womens-wear",
  "/boys-wear",
  "/girls-wear",
  "/baby-wear",
  "/about",
  "/contact",
  "/shipping",
  "/returns",
  "/faq",
  "/privacy",
  "/terms",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: now,
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1 : route.includes("wear") || route === "/shop" ? 0.9 : 0.6,
  }));

  try {
    const res = await fetch(`${API_BASE_URL}/products/page?page=0&size=200`, {
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        content?: Array<{ slug?: string }>;
      };
      for (const product of data.content ?? []) {
        if (product?.slug) {
          entries.push({
            url: `${SITE_URL}/products/${product.slug}`,
            lastModified: now,
            changeFrequency: "weekly",
            priority: 0.8,
          });
        }
      }
    }
  } catch {
    // Gracefully skip dynamic product URLs if backend is offline at build time.
  }

  return entries;
}
