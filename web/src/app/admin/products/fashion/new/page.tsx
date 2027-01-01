"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ImageIcon,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";

import {
  AdminProductApiError,
  createAdminProduct,
  createAdminProductVariant,
  uploadAdminProductImage,
} from "@/services/adminProductService";
import { resolveProductImageUrl } from "@/lib/imageUtils";

type AudienceKey = "men" | "women" | "boys" | "girls" | "baby";

type AudiencePreset = {
  key: AudienceKey;
  label: string;
  category: string;
  gender: string;
  ageGroup: string;
  subcategories: string[];
  sizes: string[];
  defaultSize: string;
};

const AUDIENCE_PRESETS: Record<AudienceKey, AudiencePreset> = {
  men: {
    key: "men",
    label: "Men’s Wear",
    category: "Men's Wear",
    gender: "Men",
    ageGroup: "Adults",
    subcategories: [
      "T-Shirts",
      "Polo Shirts",
      "Shirts",
      "Jeans",
      "Trousers",
      "Jackets",
      "Shorts",
      "Ethnic Wear",
    ],
    sizes: ["XS", "S", "M", "L", "XL", "XXL", "3XL"],
    defaultSize: "M",
  },
  women: {
    key: "women",
    label: "Women’s Wear",
    category: "Women's Wear",
    gender: "Women",
    ageGroup: "Adults",
    subcategories: [
      "Tops",
      "Kurtis",
      "Dresses",
      "Sarees",
      "Jeans",
      "Leggings",
      "Co-ord Sets",
      "Ethnic Wear",
    ],
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    defaultSize: "M",
  },
  boys: {
    key: "boys",
    label: "Boys Wear",
    category: "Kids Wear",
    gender: "Boys",
    ageGroup: "Kids",
    subcategories: ["T-Shirts", "Shirts", "Jeans", "Shorts", "Ethnic Wear"],
    sizes: ["1-2Y", "2-3Y", "3-4Y", "5-6Y", "7-8Y", "9-10Y", "11-12Y"],
    defaultSize: "5-6Y",
  },
  girls: {
    key: "girls",
    label: "Girls Wear",
    category: "Kids Wear",
    gender: "Girls",
    ageGroup: "Kids",
    subcategories: ["Frocks", "Tops", "Dresses", "Skirts", "Jeans", "Ethnic Wear"],
    sizes: ["1-2Y", "2-3Y", "3-4Y", "5-6Y", "7-8Y", "9-10Y", "11-12Y"],
    defaultSize: "5-6Y",
  },
  baby: {
    key: "baby",
    label: "Baby Wear",
    category: "Kids Wear",
    gender: "Baby",
    ageGroup: "Infants",
    subcategories: ["Rompers", "Baby Suits", "T-Shirts", "Dresses", "Sleepwear"],
    sizes: ["0-3M", "3-6M", "6-12M", "1-2Y", "2-3Y"],
    defaultSize: "0-3M",
  },
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

type VariantRow = {
  size: string;
  color: string;
  stock: string;
  sku: string;
  priceOverride: string;
};

const slugify = (v: string) =>
  v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export default function NewFashionProductPage() {
  const router = useRouter();

  const [audienceKey, setAudienceKey] = useState<AudienceKey>("men");
  const preset = AUDIENCE_PRESETS[audienceKey];

  const [form, setForm] = useState({
    name: "",
    slug: "",
    brand: "ELYVANTRE",
    category: preset.category,
    subcategory: preset.subcategories[0],
    gender: preset.gender,
    ageGroup: preset.ageGroup,
    price: "",
    originalPrice: "",
    imageUrl: "",
    badge: "",
    description: "",
    fabric: "",
    fit: "",
    washCare: "",
    occasion: "",
    modelInfo: "",
  });
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  const [variants, setVariants] = useState<VariantRow[]>([
    {
      size: preset.defaultSize,
      color: "Black",
      stock: "10",
      sku: "",
      priceOverride: "",
    },
  ]);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState("");
  const [colors, setColors] = useState("Black, White, Navy Blue");

  const [error, setError] = useState("");
  const [partialWarning, setPartialWarning] = useState<{
    productId: number;
    message: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  // Sync preset cleanly from URL query params if opened via Admin Products button
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qCat = (params.get("category") || "").toLowerCase();
    const qGender = (params.get("gender") || "").toLowerCase();
    const qSub = params.get("subcategory") || "";

    let matched: AudienceKey | null = null;
    if (qGender.includes("boy")) matched = "boys";
    else if (qGender.includes("girl")) matched = "girls";
    else if (qGender.includes("baby") || qGender.includes("kid")) matched = "baby";
    else if (qGender.includes("women") || qCat.includes("women")) matched = "women";
    else if (qGender.includes("men") || qCat.includes("men")) matched = "men";

    if (!matched && !qSub) return;
    const targetKey = matched ?? "men";
    const p = AUDIENCE_PRESETS[targetKey];
    setAudienceKey(targetKey);
    setForm((current) => ({
      ...current,
      category: p.category,
      gender: p.gender,
      ageGroup: p.ageGroup,
      subcategory: qSub || p.subcategories[0],
    }));
    setVariants((rows) =>
      rows.length === 1 && !rows[0].sku
        ? [{ ...rows[0], size: p.defaultSize }]
        : rows
    );
  }, []);

  // Object URL cleanup for local uploaded preview
  useEffect(() => {
    if (!imageFile) {
      setLocalPreview("");
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setLocalPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const totalVariantStock = useMemo(
    () => variants.reduce((n, v) => n + Math.max(0, Number(v.stock) || 0), 0),
    [variants]
  );

  const discountPreview = useMemo(() => {
    const p = Number(form.price);
    const mrp = Number(form.originalPrice);
    if (!Number.isFinite(p) || !Number.isFinite(mrp) || mrp <= 0 || p > mrp) {
      return 0;
    }
    return Math.round(((mrp - p) / mrp) * 100);
  }, [form.price, form.originalPrice]);

  const previewUrl = localPreview || resolveProductImageUrl(form.imageUrl);

  function switchAudience(nextKey: AudienceKey) {
    const next = AUDIENCE_PRESETS[nextKey];
    setAudienceKey(nextKey);
    setForm((prev) => ({
      ...prev,
      category: next.category,
      gender: next.gender,
      ageGroup: next.ageGroup,
      subcategory: next.subcategories[0],
    }));
    // Reset default sizes if rows haven't been customized yet
    setVariants((prev) =>
      prev.map((row) => ({
        ...row,
        size: next.sizes.includes(row.size) ? row.size : next.defaultSize,
      }))
    );
  }

  function handleNameChange(name: string) {
    setForm((prev) => ({
      ...prev,
      name,
      slug: slugManuallyEdited ? prev.slug : slugify(name),
    }));
  }

  function handleFileChange(file: File | null) {
    setError("");
    if (!file) {
      setImageFile(null);
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Only JPG, PNG, or WEBP images are allowed.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image size must be 5 MB or less.");
      return;
    }
    setImageFile(file);
  }

  function updateVariant(i: number, key: keyof VariantRow, value: string) {
    setVariants((prev) =>
      prev.map((row, idx) => (idx === i ? { ...row, [key]: value } : row))
    );
  }

  function addVariant() {
    setVariants((prev) => [
      ...prev,
      {
        size: preset.defaultSize,
        color: "Black",
        stock: "0",
        sku: "",
        priceOverride: "",
      },
    ]);
  }

  function generateMatrix() {
    setError("");
    const baseSlug = slugify(form.slug || form.name);
    if (!baseSlug) {
      setError("Enter a product name first so unique SKUs can be generated.");
      return;
    }
    const selectedColors = Array.from(
      new Set(
        colors
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean)
      )
    );
    if (selectedColors.length === 0) {
      setError("Please enter at least one color (comma separated).");
      return;
    }

    const prefix = baseSlug.toUpperCase().slice(0, 12);
    const matrix = preset.sizes.flatMap((size) =>
      selectedColors.map((color) => ({
        size,
        color,
        stock: "10",
        sku: `${prefix}-${size.replace(/[^A-Z0-9]/gi, "")}-${slugify(color).toUpperCase().slice(0, 8)}`,
        priceOverride: "",
      }))
    );
    setVariants(matrix);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setPartialWarning(null);

    if (!form.name.trim()) {
      setError("Product name is required.");
      return;
    }

    const sellingPrice = Number(form.price);
    const mrp = Number(form.originalPrice);
    if (!Number.isFinite(sellingPrice) || sellingPrice < 0) {
      setError("Enter a valid selling price (₹0 or higher).");
      return;
    }
    if (!Number.isFinite(mrp) || mrp < 0) {
      setError("Enter a valid MRP / original price.");
      return;
    }
    if (mrp < sellingPrice) {
      setError("Original price (MRP) cannot be lower than the selling price.");
      return;
    }
    if (!form.imageUrl.trim() && !imageFile) {
      setError("Please paste an image URL or upload a product image.");
      return;
    }
    if (variants.length === 0) {
      setError("Add at least one size / color variant.");
      return;
    }

    const comboSet = new Set<string>();
    const skuSet = new Set<string>();
    for (const v of variants) {
      const sku = v.sku.trim();
      if (!sku) {
        setError("Every variant requires a unique SKU.");
        return;
      }
      if (!v.color.trim()) {
        setError("Every variant requires a color name.");
        return;
      }
      const stockNum = Number(v.stock);
      if (!Number.isInteger(stockNum) || stockNum < 0) {
        setError(`Invalid stock for SKU ${sku}. Must be a whole number ≥ 0.`);
        return;
      }
      if (v.priceOverride.trim()) {
        const override = Number(v.priceOverride);
        if (!Number.isFinite(override) || override < 0) {
          setError(`Invalid price override for SKU ${sku}.`);
          return;
        }
      }
      const comboKey = `${v.size}|${v.color}`.toLowerCase();
      if (comboSet.has(comboKey)) {
        setError(`Duplicate size / color combination: ${v.size} / ${v.color}.`);
        return;
      }
      comboSet.add(comboKey);

      const skuKey = sku.toLowerCase();
      if (skuSet.has(skuKey)) {
        setError(`Duplicate SKU found: ${sku}.`);
        return;
      }
      skuSet.add(skuKey);
    }

    setBusy(true);
    let createdProductId: number | null = null;
    try {
      let imageUrl = form.imageUrl.trim();
      if (imageFile) {
        const uploaded = await uploadAdminProductImage(imageFile);
        imageUrl = uploaded.imageUrl;
      }

      const product = await createAdminProduct({
        name: form.name.trim(),
        slug: slugify(form.slug || form.name),
        brand: form.brand.trim() || "ELYVANTRE",
        category: form.category,
        price: sellingPrice,
        originalPrice: mrp,
        imageUrl,
        badge: form.badge.trim() || undefined,
        stock: totalVariantStock,
        gender: form.gender,
        ageGroup: form.ageGroup,
        subcategory: form.subcategory,
        description: form.description.trim() || undefined,
        fabric: form.fabric.trim() || undefined,
        fit: form.fit.trim() || undefined,
        washCare: form.washCare.trim() || undefined,
        occasion: form.occasion.trim() || undefined,
        modelInfo: form.modelInfo.trim() || undefined,
      });

      createdProductId = product.id;

      let failedCount = 0;
      let lastVariantError = "";
      for (const v of variants) {
        try {
          await createAdminProductVariant(product.id, {
            sku: v.sku.trim(),
            size: v.size,
            color: v.color.trim(),
            stock: Math.max(0, Number(v.stock) || 0),
            priceOverride: v.priceOverride.trim() ? Number(v.priceOverride) : null,
            active: true,
          });
        } catch (variantErr) {
          failedCount++;
          lastVariantError =
            variantErr instanceof Error
              ? variantErr.message
              : "Variant save failed.";
        }
      }

      if (failedCount > 0) {
        setPartialWarning({
          productId: product.id,
          message: `Product #${product.id} was created, but ${failedCount} variant(s) failed (${lastVariantError}). Open Products → Variants to finish them without recreating the product.`,
        });
        return;
      }

      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      if (createdProductId) {
        setPartialWarning({
          productId: createdProductId,
          message: `Product #${createdProductId} was saved, but a later step failed. Manage it from the Products page.`,
        });
      } else {
        setError(
          err instanceof AdminProductApiError || err instanceof Error
            ? err.message
            : "Unable to save product."
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted transition hover:text-black"
        >
          <ArrowLeft size={14} />
          Back to Products
        </Link>

        {/* Glossy Header */}
        <section className="banner-sheen animate-fade-up rounded-[2rem] bg-[#171717] px-6 py-8 text-white shadow-lg sm:px-9">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#d2b991]">
            ELYVANTRE · Catalog Builder
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
            Add Fashion{" "}
            <span className="text-gold-shimmer-dark font-serif font-normal italic">
              Product.
            </span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/60">
            Select a collection, configure pricing & images, and auto-generate
            size × color inventory SKUs in one click.
          </p>
        </section>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {partialWarning && (
          <div
            role="status"
            className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          >
            <p className="font-semibold">Product created with partial variants</p>
            <p className="mt-1">{partialWarning.message}</p>
            <Link
              href="/admin/products"
              className="mt-3 inline-flex rounded-full bg-amber-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Go to Products Manager
            </Link>
          </div>
        )}

        <form onSubmit={submit} className="space-y-6">
          {/* 01 · Collection Quick Picker */}
          <section className="rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-bold text-[#201e1b]">
              01 · Collection & Audience
            </h2>
            <p className="mt-1 text-xs text-muted">
              Choosing a collection automatically sets the right category, gender,
              age group, subcategories, and sizes.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {(Object.keys(AUDIENCE_PRESETS) as AudienceKey[]).map((key) => {
                const item = AUDIENCE_PRESETS[key];
                const active = audienceKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => switchAudience(key)}
                    className={`btn-gloss rounded-full border px-4 py-2 text-xs font-semibold transition ${
                      active
                        ? "border-black bg-[#171717] text-[#f3e6cc] shadow-sm"
                        : "border-border bg-white text-[#201e1b] hover:border-[#c6a77a]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <label className="text-xs font-semibold text-[#201e1b]">
                Main category
                <input
                  readOnly
                  value={form.category}
                  className="mt-1.5 w-full rounded-xl border border-border bg-[#faf9f7] px-3.5 py-2.5 text-sm text-muted"
                />
              </label>

              <label className="text-xs font-semibold text-[#201e1b]">
                Subcategory *
                <select
                  value={form.subcategory}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, subcategory: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                >
                  {preset.subcategories.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs font-semibold text-[#201e1b]">
                Gender *
                <select
                  value={form.gender}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, gender: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                >
                  {["Men", "Women", "Boys", "Girls", "Kids", "Baby", "Unisex"].map(
                    (g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    )
                  )}
                </select>
              </label>

              <label className="text-xs font-semibold text-[#201e1b]">
                Age group *
                <select
                  value={form.ageGroup}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, ageGroup: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                >
                  {["Adults", "Teens", "Kids", "Infants", "Newborn"].map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          {/* 02 · Basic Info */}
          <section className="rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-bold text-[#201e1b]">
              02 · Basic Information
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <label className="text-xs font-semibold text-[#201e1b]">
                Product name *
                <input
                  required
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Classic Cotton Polo Shirt"
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold text-[#201e1b]">
                URL slug *
                <input
                  required
                  value={form.slug}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setForm((p) => ({ ...p, slug: slugify(e.target.value) }));
                  }}
                  placeholder="classic-cotton-polo-shirt"
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold text-[#201e1b]">
                Brand
                <input
                  value={form.brand}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, brand: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold text-[#201e1b]">
                Badge (optional)
                <input
                  value={form.badge}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, badge: e.target.value }))
                  }
                  placeholder="New, Bestseller, Limited"
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold text-[#201e1b] sm:col-span-2">
                Description (optional)
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Describe the drape, texture, styling details, and comfort..."
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold text-[#201e1b]">
                Fabric / Material (optional)
                <input
                  maxLength={200}
                  value={form.fabric}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, fabric: e.target.value }))
                  }
                  placeholder="100% Breathable Linen / Cotton Blend"
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold text-[#201e1b]">
                Fit (optional)
                <input
                  maxLength={100}
                  value={form.fit}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, fit: e.target.value }))
                  }
                  placeholder="Relaxed Fit / Slim Fit / Regular Fit"
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold text-[#201e1b]">
                Occasion (optional)
                <input
                  maxLength={120}
                  value={form.occasion}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, occasion: e.target.value }))
                  }
                  placeholder="Everyday, Smart Casual, Festive"
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold text-[#201e1b]">
                Model Info (optional)
                <input
                  maxLength={200}
                  value={form.modelInfo}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, modelInfo: e.target.value }))
                  }
                  placeholder="Model is 6'0 wearing size M"
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold text-[#201e1b] sm:col-span-2">
                Wash Care (optional)
                <input
                  maxLength={300}
                  value={form.washCare}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, washCare: e.target.value }))
                  }
                  placeholder="Gentle machine wash cold. Do not bleach. Dry in shade."
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>
            </div>
          </section>

          {/* 03 · Pricing & Live Image Preview */}
          <section className="rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#201e1b]">
                03 · Pricing & Image
              </h2>
              {discountPreview > 0 && (
                <span className="rounded-full bg-[#201e1b] px-3 py-1 text-[11px] font-semibold text-[#f3e6cc]">
                  {discountPreview}% OFF preview
                </span>
              )}
            </div>

            <div className="mt-4 grid gap-6 md:grid-cols-[1fr_200px]">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-[#201e1b]">
                    Selling price (₹) *
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={form.price}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, price: e.target.value }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                    />
                  </label>

                  <label className="text-xs font-semibold text-[#201e1b]">
                    Original price / MRP (₹) *
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={form.originalPrice}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, originalPrice: e.target.value }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                    />
                  </label>
                </div>

                <label className="block text-xs font-semibold text-[#201e1b]">
                  Image URL
                  <input
                    value={form.imageUrl}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, imageUrl: e.target.value }))
                    }
                    placeholder="https://images.unsplash.com/..."
                    className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                  />
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#c6a77a]/60 bg-[#faf9f7] px-4 py-3 text-xs font-semibold text-[#6f604e] transition hover:bg-[#f4efe7]">
                  <Upload size={16} className="shrink-0" />
                  <span className="truncate">
                    {imageFile
                      ? `Selected: ${imageFile.name}`
                      : "Or upload image file (JPG, PNG, WEBP · max 5 MB)"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </label>
              </div>

              {/* Live Image Preview */}
              <div className="flex flex-col">
                <p className="mb-1.5 text-xs font-semibold text-[#201e1b]">
                  Preview
                </p>
                <div className="relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-2xl border border-border bg-[#f1efeb]">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Product preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 px-4 text-center text-muted">
                      <ImageIcon size={26} strokeWidth={1.4} />
                      <span className="text-[11px]">No image selected</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 04 · Size × Color Matrix Variants */}
          <section className="rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#201e1b]">
                  04 · Size, Color & Stock Variants
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Each size/color combination gets its own SKU and inventory count.
                </p>
              </div>

              <button
                type="button"
                onClick={generateMatrix}
                className="btn-gloss inline-flex items-center gap-1.5 rounded-full bg-[#f4efe7] px-4 py-2 text-xs font-semibold text-[#6f5838] transition hover:bg-[#e9dfd0]"
              >
                <Sparkles size={13} />
                Generate size × color matrix
              </button>
            </div>

            <label className="mt-4 block text-xs font-semibold text-[#201e1b]">
              Colors for matrix (comma separated)
              <input
                value={colors}
                onChange={(e) => setColors(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
              />
            </label>

            <div className="mt-4 space-y-2.5">
              {variants.map((v, i) => (
                <div
                  key={i}
                  className="grid gap-2.5 rounded-xl border border-border bg-[#faf9f7] p-3 md:grid-cols-[1fr_1fr_1.4fr_.75fr_1fr_auto]"
                >
                  <label className="text-[11px] font-semibold text-muted">
                    Size
                    <select
                      value={v.size}
                      onChange={(e) => updateVariant(i, "size", e.target.value)}
                      className="mt-1 w-full rounded-lg border border-border bg-white p-2 text-sm text-[#171717] outline-none"
                    >
                      {preset.sizes.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-[11px] font-semibold text-muted">
                    Color
                    <input
                      value={v.color}
                      onChange={(e) => updateVariant(i, "color", e.target.value)}
                      className="mt-1 w-full rounded-lg border border-border bg-white p-2 text-sm text-[#171717] outline-none"
                    />
                  </label>

                  <label className="text-[11px] font-semibold text-muted">
                    SKU *
                    <input
                      value={v.sku}
                      onChange={(e) => updateVariant(i, "sku", e.target.value)}
                      placeholder="POLO-M-BLK"
                      className="mt-1 w-full rounded-lg border border-border bg-white p-2 text-sm text-[#171717] outline-none"
                    />
                  </label>

                  <label className="text-[11px] font-semibold text-muted">
                    Stock
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={v.stock}
                      onChange={(e) => updateVariant(i, "stock", e.target.value)}
                      className="mt-1 w-full rounded-lg border border-border bg-white p-2 text-sm text-[#171717] outline-none"
                    />
                  </label>

                  <label className="text-[11px] font-semibold text-muted">
                    Price override
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={v.priceOverride}
                      onChange={(e) =>
                        updateVariant(i, "priceOverride", e.target.value)
                      }
                      placeholder="Optional"
                      className="mt-1 w-full rounded-lg border border-border bg-white p-2 text-sm text-[#171717] outline-none"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => prev.filter((_, n) => n !== i))
                    }
                    className="self-end rounded-lg p-2 text-red-600 transition hover:bg-red-50"
                    aria-label="Remove variant"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={addVariant}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-4 py-2 text-xs font-semibold transition hover:border-black"
              >
                <Plus size={14} />
                Add variant row
              </button>

              <p className="inline-flex items-center gap-1.5 rounded-full bg-[#f1efeb] px-3.5 py-1.5 text-xs font-semibold text-[#201e1b]">
                <CheckCircle2 size={14} className="text-[#9a8060]" />
                {variants.length} variants · Total stock: {totalVariantStock}
              </p>
            </div>
          </section>

          <div className="flex flex-wrap justify-end gap-3 pt-1">
            <Link
              href="/admin/products"
              className="rounded-full border border-border bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.1em] transition hover:border-black"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={busy}
              className="btn-gloss-auto inline-flex items-center gap-2 rounded-full bg-[#171717] px-7 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#f3e6cc] shadow-lg shadow-black/15 transition hover:bg-[#2d2720] disabled:opacity-60"
            >
              {busy && <Loader2 size={15} className="animate-spin" />}
              {busy ? "Saving product..." : "Save product & variants"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
