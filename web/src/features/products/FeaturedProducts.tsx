import Link from "next/link";
import { ArrowRight } from "lucide-react";

import ProductCard from "@/features/products/ProductCard";
import ScrollReveal from "@/components/common/ScrollReveal";
import { getProducts } from "@/services/productService";

export default async function FeaturedProducts() {
  const products = await getProducts();
  const featuredProducts = products.slice(0, 4);

  return (
    <section className="bg-white px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <ScrollReveal>
          <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end lg:mb-12">
            <div>
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#9a8060]">
                Selected for your wardrobe
              </p>
              <h2 className="text-3xl font-medium tracking-[-0.055em] text-[#201e1b] sm:text-4xl lg:text-5xl">
                The latest{" "}
                <span className="font-serif font-normal italic tracking-tight text-[#9a8060]">
                  finds.
                </span>
              </h2>
              <p className="mt-3 max-w-md text-sm leading-6 text-[#777168]">
                A closer look at pieces from the ELYVANTRE collection.
              </p>
            </div>
            <Link
              href="/shop"
              className="group inline-flex w-fit items-center gap-2 border-b border-[#b9a587] pb-2 text-xs font-semibold uppercase tracking-[.14em] text-[#39342d] transition hover:text-[#9a8060]"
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
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {featuredProducts.map((product, index) => (
              <ScrollReveal key={product.id} delayMs={index * 70}>
                <ProductCard product={product} />
              </ScrollReveal>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-[#d9d1c5] bg-[#faf9f7] px-6 py-16 text-center">
            <p className="font-serif text-2xl italic text-[#6f6252]">
              A new collection is on its way.
            </p>
            <p className="mt-2 text-sm text-[#777168]">
              Products will appear here as soon as they are available in the catalogue.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.14em] underline underline-offset-4"
            >
              Explore the shop <ArrowRight size={14} />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
