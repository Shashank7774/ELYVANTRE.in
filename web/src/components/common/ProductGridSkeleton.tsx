type ProductGridSkeletonProps = {
  count?: number;
};

export default function ProductGridSkeleton({
  count = 8,
}: ProductGridSkeletonProps) {
  return (
    <div
      className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4"
      aria-label="Loading products"
      role="status"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="space-y-3">
          <div className="skeleton-shimmer aspect-[4/5] w-full rounded-2xl" />
          <div className="skeleton-shimmer h-3 w-16 rounded-full" />
          <div className="skeleton-shimmer h-4 w-4/5 rounded-full" />
          <div className="skeleton-shimmer h-3 w-20 rounded-full" />
          <div className="skeleton-shimmer h-4 w-24 rounded-full" />
        </div>
      ))}
    </div>
  );
}
