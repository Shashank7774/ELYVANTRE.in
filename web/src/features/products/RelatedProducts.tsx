import Link from "next/link";
import { ArrowRight } from "lucide-react";

import ProductCard, { type Product } from "@/features/products/ProductCard";
import ScrollReveal from "@/components/common/ScrollReveal";
import { getProducts } from "@/services/productService";

type RelatedProductsProps = {
  currentProductId: number;
  gender?: string | null;
  subcategory?: string | null;
  category?: string;
  collectionRoute?: string;
};

export default async function RelatedProducts({
  currentProductId,
  gender,
  subcategory,
  category,
  collectionRoute = "/shop",
}: RelatedProductsProps) {
  let related: Product[] = [];

  try {
    // 1. Prefer same gender + subcategory
    if (gender && subcategory) {
      const sameSub = await getProducts({ gender, subcategory, size: 6 });
      related = sameSub.filter((p) => p.id !== currentProductId);
    }

    // 2. Top up from same gender if fewer than 4
    if (related.length < 4 && gender) {
      const sameGender = await getProducts({ gender, size: 8 });
      const seen = new Set([currentProductId, ...related.map((p) => p.id)]);
      for (const item of sameGender) {
        if (!seen.has(item.id)) {
          related.push(item);
          seen.add(item.id);
        }
        if (related.length >= 4) break;
      }
    }

    // 3. Fallback to same category
    if (related.length < 4 && category) {
      const sameCategory = await getProducts({ category, size: 8 });
      const seen = new Set([currentProductId, ...related.map((p) => p.id)]);
      for (const item of sameCategory) {
        if (!seen.has(item.id)) {
          related.push(item);
          seen.add(item.id);
        }
        if (related.length >= 4) break;
      }
    }
  } catch {
    return null;
  }

  const displayed = related.slice(0, 4);
  if (displayed.length === 0) return null;

  return (
    <ScrollReveal>
      <section className="mt-20 border-t border-border pt-14">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9a8060]">
              Complete the look
            </p>
            <h2 className="text-3xl font-medium tracking-[-0.045em] text-[#201e1b]">
              You may also{" "}
              <span className="font-serif font-normal italic text-[#9a8060]">
                like.
              </span>
            </h2>
          </div>

          <Link
            href={collectionRoute}
            className="group inline-flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#39342d] transition hover:text-[#9a8060]"
          >
            View more
            <ArrowRight
              size={14}
              className="transition-transform group-hover:translate-x-1"
            />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {displayed.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </ScrollReveal>
  );
}
