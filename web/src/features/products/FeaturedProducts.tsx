import Link from "next/link";
import { ArrowRight } from "lucide-react";

import ProductCard from "@/features/products/ProductCard";
import ScrollReveal from "@/components/common/ScrollReveal";
import { getProducts } from "@/services/productService";

export default async function FeaturedProducts() {
  const products = await getProducts();
  const featuredProducts = products.slice(0, 4);

  return (
    <section className="bg-white px-4 py-10 sm:px-8 sm:py-20 lg:px-10 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <ScrollReveal>
          <div className="mb-6 flex flex-col justify-between gap-3 sm:mb-10 sm:flex-row sm:items-end sm:gap-5 lg:mb-12">
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#9a8060] sm:mb-3">
                Selected for your wardrobe
              </p>
              <h2 className="text-[1.9rem] font-medium leading-[1.08] tracking-[-0.05em] text-[#201e1b] sm:text-4xl sm:tracking-[-0.055em] lg:text-5xl">
                The latest{" "}
                <span className="font-serif font-normal italic tracking-tight text-[#9a8060]">
                  finds.
                </span>
              </h2>
              <p className="mt-2 max-w-md text-xs leading-5 text-[#777168] sm:mt-3 sm:text-sm sm:leading-6">
                A closer look at pieces from the ELYVANTRE collection.
              </p>
            </div>
            <Link
              href="/shop"
              className="group inline-flex w-fit items-center gap-2 border-b border-[#b9a587] pb-1.5 text-[11px] font-semibold uppercase tracking-[.14em] text-[#39342d] transition hover:text-[#9a8060] sm:pb-2 sm:text-xs"
            >
              View all products
              <ArrowRight
                size={15}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>
          </div>
        </ScrollReveal>

        {featuredProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4">
            {featuredProducts.map((product, index) => (
              <ScrollReveal key={product.id} delayMs={index * 70}>
                <ProductCard product={product} />
              </ScrollReveal>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d9d1c5] bg-[#faf9f7] px-5 py-9 text-center sm:rounded-3xl sm:px-6 sm:py-16">
            <p className="font-serif text-xl italic text-[#6f6252] sm:text-2xl">
              A new collection is on its way.
            </p>
            <p className="mt-1.5 text-xs text-[#777168] sm:mt-2 sm:text-sm">
              Products will appear here as soon as they are available in the catalogue.
            </p>
            <Link
              href="/shop"
              className="mt-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.14em] underline underline-offset-4 sm:mt-6"
            >
              Explore the shop <ArrowRight size={14} />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
