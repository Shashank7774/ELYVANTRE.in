import ProductGridSkeleton from "@/components/common/ProductGridSkeleton";

export default function GlobalLoading() {
  return (
    <main className="min-h-[70vh] bg-background px-5 py-12 sm:px-8 lg:px-10 lg:py-16">
      <div className="mx-auto max-w-7xl space-y-10">
        <div className="skeleton-shimmer h-48 w-full rounded-[2rem]" />
        <ProductGridSkeleton count={8} />
      </div>
    </main>
  );
}
