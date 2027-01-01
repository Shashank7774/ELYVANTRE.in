"use client";

import { useMemo, useState, type MouseEvent } from "react";
import { ImageOff, ZoomIn } from "lucide-react";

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
  const [imageFailed, setImageFailed] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  // Desktop hover zoom loupe state
  const [loupeActive, setLoupeActive] = useState(false);
  const [loupePos, setLoupePos] = useState({ x: 50, y: 50 });

  const selectedImage =
    galleryImages[Math.min(selectedIndex, galleryImages.length - 1)];
  const selectedImageUrl = resolveProductImageUrl(selectedImage.imageUrl);

  function selectImage(index: number) {
    setSelectedIndex(index);
    setImageFailed(false);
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

  return (
    <div className="w-full">
      <div className="card-sheen group relative overflow-hidden rounded-3xl border border-black/5 bg-secondary shadow-sm">
        <div
          className="relative aspect-square w-full cursor-zoom-in overflow-hidden"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setLoupeActive(false)}
          onClick={() => !imageFailed && setZoomOpen(true)}
        >
          {!imageFailed ? (
            <img
              key={selectedImage.imageUrl}
              src={selectedImageUrl}
              alt={productName}
              style={{
                transformOrigin: `${loupePos.x}% ${loupePos.y}%`,
                transform: loupeActive ? "scale(1.85)" : "scale(1)",
              }}
              className="h-full w-full object-cover transition-transform duration-150 ease-out"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-muted">
              <ImageOff size={42} strokeWidth={1.3} />
              <p className="text-sm">Image unavailable</p>
            </div>
          )}

          {galleryImages.length > 1 && (
            <span className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-black/65 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
              {selectedIndex + 1} / {galleryImages.length}
            </span>
          )}

          {!imageFailed && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setZoomOpen(true);
              }}
              aria-label="Zoom product image"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/92 text-black shadow-md backdrop-blur transition hover:scale-105 hover:bg-white"
            >
              <ZoomIn size={19} />
            </button>
          )}

          {!imageFailed && (
            <span className="pointer-events-none absolute bottom-4 right-4 hidden rounded-full bg-white/88 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#201e1b] opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 lg:inline-flex">
              Hover to zoom
            </span>
          )}
        </div>
      </div>

      {galleryImages.length > 1 && (
        <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
          {galleryImages.map((image, index) => (
            <button
              key={image.id || image.imageUrl}
              type="button"
              onClick={() => selectImage(index)}
              aria-label={`View product image ${index + 1}`}
              aria-pressed={selectedIndex === index}
              className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-secondary transition sm:h-24 sm:w-24 ${
                selectedIndex === index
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
                <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                  PRIMARY
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {zoomOpen && !imageFailed && (
        <div
          className="animate-fade-in fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setZoomOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Product image preview"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close image preview"
            className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-white text-2xl text-black shadow-lg"
          >
            ×
          </button>

          <img
            src={selectedImageUrl}
            alt={productName}
            onClick={(event) => event.stopPropagation()}
            className="animate-modal-in max-h-[90vh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
