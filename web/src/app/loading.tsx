import ProductGridSkeleton from "@/components/common/ProductGridSkeleton";

export default function GlobalLoading() {
  return (
    <main className="min-h-[75vh] bg-background px-4 py-12 sm:px-8 lg:px-10 lg:py-16">
      <div className="mx-auto max-w-7xl space-y-12">
        {/* Luxury Brand Loading Header */}
        <div className="flex flex-col items-center justify-center rounded-[2rem] border border-[#e7e1d7] bg-[#171717] px-6 py-12 text-center text-white shadow-xl shadow-black/10 sm:py-16">
          <div className="relative mb-5 flex h-14 w-14 items-center justify-center">
            <span
              aria-hidden="true"
              className="animate-pulse-ring absolute inset-0 rounded-2xl border border-[#c6a77a]/50"
            />
            <div className="flex h-full w-full items-center justify-center rounded-2xl border border-[#c6a77a]/60 bg-[#201c17]">
              <span className="font-serif text-2xl font-semibold italic text-[#f3e6cc]">
                E
              </span>
            </div>
          </div>

          <p className="text-gold-shimmer-dark text-xl font-medium tracking-[0.28em] sm:text-2xl">
            ELYVANTRE
          </p>

          <p className="mt-2 font-serif text-base italic text-[#d8c19b]">
            Preparing your collection...
          </p>

          <div className="mt-6 h-[2px] w-40 overflow-hidden rounded-full bg-white/10 sm:w-52">
            <div className="progress-gloss h-full w-full rounded-full bg-gradient-to-r from-[#9a8060] via-[#f5e6c8] to-[#c6a77a]" />
          </div>
        </div>

        {/* Soft Shimmer Product Grid Preview */}
        <ProductGridSkeleton count={8} />
      </div>
    </main>
  );
}
