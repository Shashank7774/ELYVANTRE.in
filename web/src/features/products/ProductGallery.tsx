"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type TouchEvent,
} from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ImageOff, X, ZoomIn } from "lucide-react";

import type { ProductImage } from "@/services/productService";
import { resolveProductImageUrl } from "@/lib/imageUtils";

type ProductGalleryProps = {
  productName: string;
  fallbackImage: string;
  images: ProductImage[];
};

export default function ProductGallery({
  productName,
  fallbackImage,
  images,
}: ProductGalleryProps) {
  const galleryImages = useMemo(() => {
    const sortedImages = [...images].sort((a, b) => {
      if (a.isPrimary !== b.isPrimary) {
        return a.isPrimary ? -1 : 1;
      }
      return a.displayOrder - b.displayOrder;
    });

    const validImages = sortedImages.filter((image) => Boolean(image.imageUrl));

    if (validImages.length === 0) {
      return [
        {
          id: 0,
          imageUrl: fallbackImage,
          displayOrder: 0,
          isPrimary: true,
          createdAt: "",
        },
      ];
    }

    const fallbackExists = validImages.some(
      (image) => image.imageUrl === fallbackImage
    );

    return fallbackExists
      ? validImages
      : [
          {
            id: 0,
            imageUrl: fallbackImage,
            displayOrder: 0,
            isPrimary: true,
            createdAt: "",
          },
          ...validImages,
        ];
  }, [images, fallbackImage]);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [failedMap, setFailedMap] = useState<Record<number, boolean>>({});
  const [zoomOpen, setZoomOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Desktop hover zoom loupe state
  const [loupeActive, setLoupeActive] = useState(false);
  const [loupePos, setLoupePos] = useState({ x: 50, y: 50 });

  const carouselRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock page scroll & enable keyboard navigation while lightbox is open
  useEffect(() => {
    if (!zoomOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setZoomOpen(false);
      if (event.key === "ArrowRight" && galleryImages.length > 1) {
        selectImage((selectedIndex + 1) % galleryImages.length);
      }
      if (event.key === "ArrowLeft" && galleryImages.length > 1) {
        selectImage(
          (selectedIndex - 1 + galleryImages.length) % galleryImages.length
        );
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [zoomOpen, selectedIndex, galleryImages.length]);

  const safeIndex = Math.min(selectedIndex, galleryImages.length - 1);
  const selectedImage = galleryImages[safeIndex];
  const selectedImageUrl = resolveProductImageUrl(selectedImage.imageUrl);
  const currentFailed = Boolean(failedMap[safeIndex]);

  function selectImage(index: number) {
    const bounded = Math.max(0, Math.min(index, galleryImages.length - 1));
    setSelectedIndex(bounded);
    const el = carouselRef.current;
    if (el) {
      el.scrollTo({
        left: bounded * el.clientWidth,
        behavior: "smooth",
      });
    }
  }

  function handleCarouselScroll() {
    const el = carouselRef.current;
    if (!el || el.clientWidth === 0) return;
    const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
    if (nextIdx !== selectedIndex && nextIdx >= 0 && nextIdx < galleryImages.length) {
      setSelectedIndex(nextIdx);
    }
  }

  function handleMouseMove(event: MouseEvent<HTMLDivElement>) {
    if (
      typeof window !== "undefined" &&
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setLoupePos({ x, y });
    setLoupeActive(true);
  }

  function handleLightboxTouchStart(event: TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  }

  function handleLightboxTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null || galleryImages.length <= 1) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    touchStartX.current = null;
    if (Math.abs(diff) < 40) return;
    if (diff > 0) {
      selectImage((safeIndex + 1) % galleryImages.length);
    } else {
      selectImage((safeIndex - 1 + galleryImages.length) % galleryImages.length);
    }
  }

  const lightbox =
    zoomOpen && mounted && !currentFailed
      ? createPortal(
          <div
            className="fixed inset-0 z-[200] flex h-[100dvh] w-screen flex-col items-center justify-between bg-black/95 px-3 py-4 backdrop-blur-sm sm:p-6"
            style={{
              paddingTop: "max(1rem, env(safe-area-inset-top))",
              paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
            }}
            onClick={() => setZoomOpen(false)}
            onTouchStart={handleLightboxTouchStart}
            onTouchEnd={handleLightboxTouchEnd}
            role="dialog"
            aria-modal="true"
            aria-label="Product image preview"
          >
            {/* Top Bar */}
            <div
              className="flex w-full max-w-5xl items-center justify-between text-white"
              onClick={(event) => event.stopPropagation()}
            >
              <span className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide">
                {safeIndex + 1} / {galleryImages.length}
              </span>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label="Close image preview"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-lg transition active:scale-95"
              >
                <X size={20} />
              </button>
            </div>

            {/* Main Centered Image with Prev/Next */}
            <div
              className="relative flex w-full max-w-5xl flex-1 items-center justify-center overflow-hidden py-3"
              onClick={(event) => event.stopPropagation()}
            >
              {galleryImages.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    selectImage(
                      (safeIndex - 1 + galleryImages.length) %
                        galleryImages.length
                    )
                  }
                  aria-label="Previous image"
                  className="absolute left-1 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-black shadow-lg transition active:scale-95 sm:left-3"
                >
                  <ChevronLeft size={20} />
                </button>
              )}

              <img
                key={`lightbox-${selectedImageUrl}`}
                src={selectedImageUrl}
                alt={productName}
                className="max-h-full max-w-full rounded-2xl object-contain shadow-2xl select-none"
              />

              {galleryImages.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    selectImage((safeIndex + 1) % galleryImages.length)
                  }
                  aria-label="Next image"
                  className="absolute right-1 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-black shadow-lg transition active:scale-95 sm:right-3"
                >
                  <ChevronRight size={20} />
                </button>
              )}
            </div>

            {/* Bottom Thumbnail Strip inside Lightbox */}
            {galleryImages.length > 1 ? (
              <div
                className="flex w-full max-w-3xl justify-start gap-2 overflow-x-auto pb-1 sm:justify-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                onClick={(event) => event.stopPropagation()}
              >
                {galleryImages.map((img, idx) => (
                  <button
                    key={`lb-thumb-${img.id || img.imageUrl}-${idx}`}
                    type="button"
                    onClick={() => selectImage(idx)}
                    aria-label={`View image ${idx + 1}`}
                    className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      idx === safeIndex
                        ? "border-[#e0c69a] opacity-100"
                        : "border-transparent opacity-50 hover:opacity-80"
                    }`}
                  >
                    <img
                      src={resolveProductImageUrl(img.imageUrl)}
                      alt={`${productName} thumbnail ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <div className="h-2" />
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <div className="w-full min-w-0 max-w-full">
      {/* Main Swipeable Gallery Card */}
      <div className="card-sheen group relative w-full overflow-hidden rounded-2xl border border-black/5 bg-secondary shadow-sm sm:rounded-3xl">
        <div
          ref={carouselRef}
          onScroll={handleCarouselScroll}
          className="flex w-full snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {galleryImages.map((image, index) => {
            const url = resolveProductImageUrl(image.imageUrl);
            const failed = Boolean(failedMap[index]);
            const isActive = index === safeIndex;

            return (
              <div
                key={`slide-${image.id || image.imageUrl}-${index}`}
                className="relative aspect-[4/5] w-full shrink-0 snap-center snap-always cursor-zoom-in overflow-hidden sm:aspect-square"
                onMouseMove={isActive ? handleMouseMove : undefined}
                onMouseLeave={() => setLoupeActive(false)}
                onClick={() => {
                  if (!failed) {
                    setSelectedIndex(index);
                    setZoomOpen(true);
                  }
                }}
              >
                {!failed ? (
                  <img
                    src={url}
                    alt={`${productName}${galleryImages.length > 1 ? ` - view ${index + 1}` : ""}`}
                    style={
                      isActive && loupeActive
                        ? {
                            transformOrigin: `${loupePos.x}% ${loupePos.y}%`,
                            transform: "scale(1.85)",
                          }
                        : undefined
                    }
                    className="h-full w-full object-cover transition-transform duration-150 ease-out"
                    onError={() =>
                      setFailedMap((prev) => ({ ...prev, [index]: true }))
                    }
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-muted">
                    <ImageOff size={42} strokeWidth={1.3} />
                    <p className="text-sm">Image unavailable</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Desktop Prev / Next Arrows */}
        {galleryImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                selectImage(
                  (safeIndex - 1 + galleryImages.length) % galleryImages.length
                );
              }}
              aria-label="Previous product image"
              className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow-md backdrop-blur transition hover:bg-white sm:flex"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                selectImage((safeIndex + 1) % galleryImages.length);
              }}
              aria-label="Next product image"
              className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow-md backdrop-blur transition hover:bg-white sm:flex"
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}

        {/* Slide Counter */}
        {galleryImages.length > 1 && (
          <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur sm:bottom-4 sm:left-4 sm:px-3 sm:py-1.5 sm:text-xs">
            {safeIndex + 1} / {galleryImages.length}
          </span>
        )}

        {/* Zoom Button */}
        {!currentFailed && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setZoomOpen(true);
            }}
            aria-label="Zoom product image"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/92 text-black shadow-md backdrop-blur transition hover:scale-105 hover:bg-white sm:right-4 sm:top-4 sm:h-10 sm:w-10"
          >
            <ZoomIn size={17} />
          </button>
        )}

        {/* Desktop Zoom Hint */}
        {!currentFailed && (
          <span className="pointer-events-none absolute bottom-4 right-4 hidden rounded-full bg-white/88 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#201e1b] opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 lg:inline-flex">
            Hover to zoom
          </span>
        )}
      </div>

      {/* Dot Indicators (Mobile) */}
      {galleryImages.length > 1 && (
        <div className="mt-3 flex items-center justify-center gap-1.5 sm:hidden">
          {galleryImages.map((img, idx) => (
            <button
              key={`dot-${img.id || img.imageUrl}-${idx}`}
              type="button"
              onClick={() => selectImage(idx)}
              aria-label={`Go to image ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === safeIndex
                  ? "w-5 bg-[#171717]"
                  : "w-1.5 bg-[#c6a77a]/55"
              }`}
            />
          ))}
        </div>
      )}

      {/* Horizontal Scrollable Thumbnail Strip */}
      {galleryImages.length > 1 && (
        <div className="mt-3 flex w-full max-w-full gap-2.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-4 sm:gap-3">
          {galleryImages.map((image, index) => (
            <button
              key={`thumb-${image.id || image.imageUrl}-${index}`}
              type="button"
              onClick={() => selectImage(index)}
              aria-label={`View product image ${index + 1}`}
              aria-pressed={safeIndex === index}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-secondary transition sm:h-24 sm:w-24 ${
                safeIndex === index
                  ? "border-[#c6a77a] shadow-sm"
                  : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <img
                src={resolveProductImageUrl(image.imageUrl)}
                alt={`${productName} view ${index + 1}`}
                className="h-full w-full object-cover"
              />

              {image.isPrimary && (
                <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1.5 py-0.5 text-[8px] font-semibold text-white sm:text-[9px]">
                  MAIN
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {lightbox}
    </div>
  );
}
