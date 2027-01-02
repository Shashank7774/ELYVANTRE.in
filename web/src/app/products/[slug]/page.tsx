import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Star } from "lucide-react";
import { resolveProductImageUrl } from "@/lib/imageUtils";

import ProductActions from "@/features/products/ProductActions";
import ProductDetailsAccordion from "@/features/products/ProductDetailsAccordion";
import ProductGallery from "@/features/products/ProductGallery";
import ReviewSection from "@/features/reviews/ReviewSection";
import ProductQaSection from "@/features/products/ProductQaSection";
import RelatedProducts from "@/features/products/RelatedProducts";
import RecentlyViewed from "@/features/products/RecentlyViewed";

import {
  getProductBySlug,
  getProductImages,
} from "@/services/productService";
import type { ProductImage } from "@/services/productService";
import {
  COLLECTIONS,
  getSubcategoryByName,
  type CollectionConfig,
} from "@/features/collections/collectionConfig";

type ProductPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

function resolveCollectionForProduct(
  gender?: string | null,
  category?: string | null,
  ageGroup?: string | null,
  subcategory?: string | null
): CollectionConfig | null {
  const g = (gender || "").toLowerCase();
  const c = (category || "").toLowerCase();
  const a = (ageGroup || "").toLowerCase();
  const s = (subcategory || "").toLowerCase();

  if (g.includes("boy") || s.includes("boy")) return COLLECTIONS.boys;
  if (g.includes("girl") || s.includes("girl")) return COLLECTIONS.girls;
  if (
    g.includes("baby") ||
    g.includes("kid") ||
    s.includes("baby") ||
    a.includes("infant") ||
    a.includes("newborn")
  ) {
    return COLLECTIONS.baby;
  }
  if (g.includes("women") || g.includes("female") || c.includes("women")) {
    return COLLECTIONS.women;
  }
  if (g.includes("men") || g.includes("male") || c.includes("men")) {
    return COLLECTIONS.men;
  }
  return null;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const product = await getProductBySlug(slug);
    if (!product) {
      return { title: "Product Not Found" };
    }
    const imageUrl = resolveProductImageUrl(product.imageUrl);
    return {
      title: `${product.name} | ${product.brand}`,
      description: `Shop ${product.name} by ${product.brand} at ₹${Number(
        product.price
      ).toLocaleString("en-IN")} on ELYVANTRE.`,
      openGraph: {
        type: "website",
        title: `${product.name} | ELYVANTRE`,
        description: `${product.brand} • ₹${Number(product.price).toLocaleString("en-IN")}`,
        images: imageUrl ? [{ url: imageUrl }] : undefined,
      },
    };
  } catch {
    return { title: "Product" };
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;

  let product;

  try {
    product = await getProductBySlug(slug);
  } catch {
    notFound();
  }

  if (!product) {
    notFound();
  }

  let productImages: ProductImage[] = [];

  try {
    productImages = await getProductImages(product.id);
  } catch (error) {
    console.error("Unable to load product gallery:", error);
  }

  const discount =
    product.originalPrice > 0
      ? Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) * 100
        )
      : 0;

  const collection = resolveCollectionForProduct(
    product.gender,
    product.category,
    product.ageGroup,
    product.subcategory
  );
  const subMeta =
    collection && product.subcategory
      ? getSubcategoryByName(collection, product.subcategory)
      : undefined;

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000";
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description:
      product.description ||
      `${product.brand} ${product.subcategory || product.category} from ELYVANTRE.`,
    brand: { "@type": "Brand", name: product.brand },
    image: resolveProductImageUrl(product.imageUrl),
    sku: `ELY-${product.id}`,
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/products/${product.slug}`,
      priceCurrency: "INR",
      price: product.price,
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
    ...(product.reviews > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.reviews,
          },
        }
      : {}),
  };

  return (
    <main className="min-h-screen overflow-x-clip bg-background px-4 py-6 sm:px-8 sm:py-10 lg:px-10 lg:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <div className="mx-auto max-w-7xl">
        {/* Dynamic Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-1 text-[11px] font-medium text-muted sm:mb-8 sm:gap-1.5 sm:text-xs"
        >
          <Link href="/" className="transition hover:text-black">
            Home
          </Link>
          <ChevronRight size={13} />
          {collection ? (
            <>
              <Link href={collection.route} className="transition hover:text-black">
                {collection.label}
              </Link>
              {product.subcategory && (
                <>
                  <ChevronRight size={13} />
                  <Link
                    href={
                      subMeta
                        ? `${collection.route}/${subMeta.slug}`
                        : `${collection.route}?subcategory=${encodeURIComponent(product.subcategory)}`
                    }
                    className="transition hover:text-black"
                  >
                    {product.subcategory}
                  </Link>
                </>
              )}
            </>
          ) : (
            <Link href="/shop" className="transition hover:text-black">
              Shop
            </Link>
          )}
          <ChevronRight size={13} />
          <span className="truncate font-semibold text-[#201e1b]">
            {product.name}
          </span>
        </nav>

        {/* Main 2-Column Product Layout */}
        <div className="grid grid-cols-1 gap-6 sm:gap-10 lg:grid-cols-2 lg:gap-16">
          {/* PRODUCT GALLERY */}
          <ProductGallery
            productName={product.name}
            fallbackImage={product.imageUrl}
            images={productImages}
          />

          {/* PRODUCT INFORMATION */}
          <div className="flex min-w-0 flex-col justify-center">
            {product.badge && (
              <span className="mb-4 w-fit rounded-full border border-[#c6a77a]/40 bg-[#f7f3ec] px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6f604e]">
                {product.badge}
              </span>
            )}

            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#9a8060]">
              {product.brand}
            </p>

            <h1 className="text-2xl font-semibold leading-tight tracking-[-0.035em] text-[#201e1b] sm:text-5xl sm:tracking-[-0.04em]">
              {product.name}
            </h1>

            <div className="mt-3 flex items-center gap-3 sm:mt-4">
              {product.reviews > 0 ? (
                <>
                  <div className="flex items-center gap-1">
                    <Star size={16} className="fill-[#c6a77a] text-[#c6a77a]" />
                    <span className="text-sm font-semibold">{product.rating}</span>
                  </div>
                  <span className="text-sm text-muted">
                    ({product.reviews} reviews)
                  </span>
                </>
              ) : (
                <span className="rounded-full bg-[#f1efeb] px-3 py-1 text-xs font-semibold text-[#6f6252]">
                  New arrival · Be the first to review
                </span>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-6 sm:gap-3">
              <span className="text-2xl font-semibold text-[#171717] sm:text-3xl">
                ₹{product.price.toLocaleString("en-IN")}
              </span>

              {product.originalPrice > product.price && (
                <>
                  <span className="text-lg text-muted line-through">
                    ₹{product.originalPrice.toLocaleString("en-IN")}
                  </span>
                  <span className="rounded-full bg-[#201e1b] px-3 py-1 text-[11px] font-semibold text-[#e9dfd0]">
                    {discount}% OFF
                  </span>
                </>
              )}
            </div>

            <p className="mt-5 text-sm leading-7 text-muted sm:mt-6">
              {product.description?.trim() ||
                `A carefully selected ${(product.subcategory || product.category).toLowerCase()} piece designed for everyday comfort and effortless style from ELYVANTRE.`}
            </p>

            <div className="mt-5 flex items-center gap-2 text-sm sm:mt-6">
              <span className="font-semibold">Availability:</span>
              {product.stock > 0 ? (
                <span className="font-medium text-green-700">
                  In stock ({product.stock} available)
                </span>
              ) : (
                <span className="font-medium text-red-600">Out of stock</span>
              )}
            </div>

            {product.stock > 0 && <ProductActions product={product} />}

            <ProductDetailsAccordion
              description={product.description}
              fabric={product.fabric}
              fit={product.fit}
              washCare={product.washCare}
              occasion={product.occasion}
              modelInfo={product.modelInfo}
              brand={product.brand}
              category={product.category}
              subcategory={product.subcategory}
            />
          </div>
        </div>

        {/* CUSTOMER REVIEWS (Fixed: now cleanly full-width below the grid) */}
        <div className="mt-16 border-t border-border pt-14">
          <ReviewSection productId={product.id} />
        </div>

        {/* PRODUCT Q&A */}
        <ProductQaSection productId={product.id} />

        {/* RELATED PRODUCTS */}
        <RelatedProducts
          currentProductId={product.id}
          gender={product.gender}
          subcategory={product.subcategory}
          category={product.category}
          collectionRoute={collection?.route || "/shop"}
        />

        {/* RECENTLY VIEWED */}
        <RecentlyViewed currentProduct={product} />
      </div>
    </main>
  );
}
