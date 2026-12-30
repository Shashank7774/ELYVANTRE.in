"use client";

import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import Image from "next/image";
import { useRouter } from "next/navigation";

import {
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  Package,
  Loader2,
  ImageIcon,
  Star,
  ArrowUp,
  ArrowDown,
  Images,
  Ruler,
} from "lucide-react";

import {
  createAdminProduct,
  updateAdminProductStatus,
  getAdminProducts,
  getAllAdminProducts,
  updateAdminProduct,
  uploadAdminProductImage,
  getAdminProductImages,
  addAdminProductImage,
  setAdminPrimaryProductImage,
  reorderAdminProductImages,
  deleteAdminProductImage,
  AdminProduct,
  AdminProductImage,
  AdminProductApiError,
} from "@/services/adminProductService";

import { useAuth } from "@/context/AuthContext";
import ProductVariantsManager from "./ProductVariantsManager";
import AdminCsvToolbar from "@/components/admin/AdminCsvToolbar";


// ============================================================
// CONSTANTS
// ============================================================

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081";

const PAGE_SIZE = 10;

const AUDIENCE_CATEGORIES = [
  { key: "men", label: "Men's Wear", category: "Men's Wear", gender: "Men", subcategories: ["T-Shirts", "Polo Shirts", "Shirts", "Jeans", "Trousers", "Jackets", "Shorts", "Ethnic Wear"] },
  { key: "women", label: "Women's Wear", category: "Women's Wear", gender: "Women", subcategories: ["Tops", "Kurtis", "Dresses", "Sarees", "Jeans", "Leggings", "Co-ord Sets", "Ethnic Wear"] },
  { key: "boys", label: "Boys Wear", category: "Kids Wear", gender: "Boys", subcategories: ["T-Shirts", "Shirts", "Jeans", "Shorts", "Ethnic Wear"] },
  { key: "girls", label: "Girls Wear", category: "Kids Wear", gender: "Girls", subcategories: ["Frocks", "Tops", "Dresses", "Skirts", "Jeans", "Ethnic Wear"] },
  { key: "baby", label: "Baby Wear", category: "Kids Wear", gender: "Kids", subcategories: ["Rompers", "Baby Suits", "T-Shirts", "Dresses", "Sleepwear"] },
] as const;

function getProductAudience(product: AdminProduct): string {
  const gender = (product.gender || "").toLowerCase();
  const subcategory = (product.subcategory || "").toLowerCase();
  const category = (product.category || "").toLowerCase();
  const ageGroup = (product.ageGroup || "").toLowerCase();

  if (gender.includes("boy") || subcategory.includes("boy")) return "boys";
  if (gender.includes("girl") || subcategory.includes("girl")) return "girls";
  if (gender.includes("baby") || subcategory.includes("baby") || ageGroup.includes("infant") || ageGroup.includes("newborn")) return "baby";
  if (gender.includes("women") || gender.includes("female") || category.includes("women") || category.includes("ladies")) return "women";
  if (gender.includes("men") || gender.includes("male") || category.includes("men")) return "men";
  if (category.includes("kids") || gender.includes("kid")) return "other";
  return "other";
}

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;


// ============================================================
// FORM TYPE
// ============================================================

type ProductForm = {
  name: string;
  slug: string;
  brand: string;
  category: string;
  gender: string;
  ageGroup: string;
  subcategory: string;
  price: string;
  originalPrice: string;
  imageUrl: string;
  badge: string;
  stock: string;
};


// ============================================================
// INITIAL FORM
// ============================================================

const emptyForm: ProductForm = {
  name: "",
  slug: "",
  brand: "",
  category: "",
  gender: "",
  ageGroup: "",
  subcategory: "",
  price: "",
  originalPrice: "",
  imageUrl: "",
  badge: "",
  stock: "",
};


// ============================================================
// HELPERS
// ============================================================

function createImageUrl(
  imageUrl: string
): string {
  if (!imageUrl) {
    return "";
  }

  if (
    imageUrl.startsWith("http://") ||
    imageUrl.startsWith("https://")
  ) {
    return imageUrl;
  }

  return `${API_BASE_URL}${imageUrl}`;
}

function slugify(
  value: string
): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}


// ============================================================
// PAGE
// ============================================================

export default function AdminProductsPage() {
  const router = useRouter();

  const {
    user,
    isLoading: authLoading,
  } = useAuth();

  // ==========================================================
  // DATA
  // ==========================================================

  const [products, setProducts] =
    useState<AdminProduct[]>([]);

  // Complete catalogue snapshot powers category counts and category-wise views.
  const [catalogProducts, setCatalogProducts] =
    useState<AdminProduct[]>([]);

  const [selectedAudience, setSelectedAudience] =
    useState("all");

  const [selectedSubcategory, setSelectedSubcategory] =
    useState("all");

  const [page, setPage] =
    useState(0);

  const [totalPages, setTotalPages] =
    useState(0);

  const [totalElements, setTotalElements] =
    useState(0);

  const [searchProducts, setSearchProducts] =
    useState<AdminProduct[]>([]);

  const [isSearchLoading, setIsSearchLoading] =
    useState(false);

  // ==========================================================
  // UI STATE
  // ==========================================================

  const [isLoading, setIsLoading] =
    useState(true);

  const [isSaving, setIsSaving] =
    useState(false);

  const [isUploadingImage, setIsUploadingImage] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [showModal, setShowModal] =
    useState(false);

  const [editingProduct, setEditingProduct] =
    useState<AdminProduct | null>(null);

  const [form, setForm] =
    useState<ProductForm>(emptyForm);

  const [imagePreview, setImagePreview] =
    useState("");

  const fileInputRef =
    useRef<HTMLInputElement | null>(null);

  // Product gallery manager state
  const [galleryProduct, setGalleryProduct] =
    useState<AdminProduct | null>(null);
  const [variantsProduct, setVariantsProduct] =
    useState<AdminProduct | null>(null);
  const [galleryImages, setGalleryImages] =
    useState<AdminProductImage[]>([]);
  const [isGalleryLoading, setIsGalleryLoading] =
    useState(false);
  const [isGalleryUploading, setIsGalleryUploading] =
    useState(false);
  const [galleryError, setGalleryError] =
    useState("");
  const [gallerySuccess, setGallerySuccess] =
    useState("");
  const galleryFileInputRef =
    useRef<HTMLInputElement | null>(null);


  // ==========================================================
  // AUTHORIZATION
  // ==========================================================

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.role !== "ADMIN") {
      router.replace("/");
    }
  }, [
    authLoading,
    user,
    router,
  ]);


  // ==========================================================
  // LOAD PRODUCTS
  // ==========================================================

  async function loadProducts() {
    try {
      setIsLoading(true);
      setError("");

      const allProducts = await getAllAdminProducts(100);
      setCatalogProducts(allProducts);
      setProducts(allProducts);
      setTotalPages(Math.ceil(allProducts.length / PAGE_SIZE));
      setTotalElements(allProducts.length);

    } catch (err) {

      if (
        err instanceof AdminProductApiError
      ) {
        setError(err.message);

        if (
          err.status === 401 ||
          err.status === 403
        ) {
          router.replace("/");
        }

      } else if (err instanceof Error) {
        setError(err.message);

      } else {
        setError(
          "Unable to load products."
        );
      }

    } finally {
      setIsLoading(false);
    }
  }


  useEffect(() => {
    if (
      !authLoading &&
      user?.role === "ADMIN"
    ) {
      loadProducts();
    }
  }, [
    authLoading,
    user,
  ]);


  // ==========================================================
  // SEARCH ALL PRODUCTS (ACROSS SERVER PAGINATION)
  // ==========================================================

  useEffect(() => {
    const query = search.trim();

    if (!query) {
      setSearchProducts([]);
      setIsSearchLoading(false);
      return;
    }

    if (authLoading || user?.role !== "ADMIN") {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        setIsSearchLoading(true);
        const allProducts = await getAllAdminProducts(100);
        if (!cancelled) {
          setSearchProducts(allProducts);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to search all products."
          );
          setSearchProducts([]);
        }
      } finally {
        if (!cancelled) {
          setIsSearchLoading(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [search, authLoading, user]);

  const categoryCounts = useMemo(() => {
    return AUDIENCE_CATEGORIES.reduce<Record<string, number>>((counts, category) => {
      counts[category.key] = catalogProducts.filter(
        (product) => getProductAudience(product) === category.key
      ).length;
      return counts;
    }, {});
  }, [catalogProducts]);

  const availableSubcategories = useMemo(() => {
    if (selectedAudience === "all") return [];
    const config = AUDIENCE_CATEGORIES.find((item) => item.key === selectedAudience);
    const actual = catalogProducts
      .filter((product) => getProductAudience(product) === selectedAudience)
      .map((product) => product.subcategory || "")
      .filter(Boolean);
    return Array.from(new Set([...(config?.subcategories || []), ...actual])).sort((a, b) => a.localeCompare(b));
  }, [catalogProducts, selectedAudience]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const source = query ? searchProducts : catalogProducts;
    return source.filter((product) => {
      const matchesSearch = !query || [
        product.name, product.brand, product.category, product.slug,
        product.subcategory ?? "", product.gender ?? "",
      ].some((value) => value.toLowerCase().includes(query));
      const matchesAudience = selectedAudience === "all" || getProductAudience(product) === selectedAudience;
      const matchesSubcategory = selectedSubcategory === "all" ||
        (product.subcategory || "").toLowerCase() === selectedSubcategory.toLowerCase();
      return matchesSearch && matchesAudience && matchesSubcategory;
    });
  }, [catalogProducts, searchProducts, search, selectedAudience, selectedSubcategory]);

  const filteredTotalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const displayedProducts = useMemo(
    () => filteredProducts.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
    [filteredProducts, page]
  );


  // ==========================================================
  // FORM HELPERS
  // ==========================================================

  function updateField(
    field: keyof ProductForm,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }


  function openCreateModal() {
    setEditingProduct(null);
    setForm(emptyForm);
    setImagePreview("");
    setError("");
    setSuccess("");
    setShowModal(true);
  }


  function openEditModal(
    product: AdminProduct
  ) {
    setEditingProduct(product);

    setForm({
      name: product.name,
      slug: product.slug,
      brand: product.brand,
      category: product.category,
      gender: product.gender || "",
      ageGroup: product.ageGroup || "",
      subcategory: product.subcategory || "",
      price: String(product.price),
      originalPrice:
        String(product.originalPrice),
      imageUrl: product.imageUrl,
      badge: product.badge || "",
      stock: String(product.stock),
    });

    setImagePreview(
      createImageUrl(
        product.imageUrl
      )
    );

    setError("");
    setSuccess("");
    setShowModal(true);
  }


  function closeModal() {
    if (
      isSaving ||
      isUploadingImage
    ) {
      return;
    }

    setShowModal(false);
    setEditingProduct(null);
    setForm(emptyForm);
    setImagePreview("");
    setError("");
  }


  // ==========================================================
  // IMAGE SELECT
  // ==========================================================

  async function handleImageChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file =
      event.target.files?.[0];

    if (!file) {
      return;
    }

    setError("");
    setSuccess("");

    // --------------------------------------------------------
    // TYPE VALIDATION
    // --------------------------------------------------------

    if (
      !ALLOWED_IMAGE_TYPES.includes(
        file.type
      )
    ) {
      setError(
        "Only JPG, PNG and WEBP images are allowed."
      );

      event.target.value = "";
      return;
    }

    // --------------------------------------------------------
    // SIZE VALIDATION
    // --------------------------------------------------------

    if (
      file.size > MAX_IMAGE_SIZE
    ) {
      setError(
        "Image size must not exceed 5 MB."
      );

      event.target.value = "";
      return;
    }

    // --------------------------------------------------------
    // LOCAL PREVIEW
    // --------------------------------------------------------

    const localPreview =
      URL.createObjectURL(file);

    setImagePreview(
      localPreview
    );

    // --------------------------------------------------------
    // UPLOAD
    // --------------------------------------------------------

    try {

      setIsUploadingImage(true);

      const response =
        await uploadAdminProductImage(
          file
        );

      setForm(
        (previous) => ({
          ...previous,
          imageUrl:
            response.imageUrl,
        })
      );

      setImagePreview(
        createImageUrl(
          response.imageUrl
        )
      );

      setSuccess(
        "Image uploaded successfully."
      );

    } catch (err) {

      setImagePreview("");

      if (
        err instanceof AdminProductApiError
      ) {
        setError(
          err.message
        );

      } else if (
        err instanceof Error
      ) {
        setError(
          err.message
        );

      } else {
        setError(
          "Unable to upload image."
        );
      }

    } finally {

      setIsUploadingImage(false);

      event.target.value = "";
    }
  }


  // ==========================================================
  // REMOVE IMAGE
  // ==========================================================

  function removeSelectedImage() {

    if (
      isUploadingImage ||
      isSaving
    ) {
      return;
    }

    setForm(
      (previous) => ({
        ...previous,
        imageUrl: "",
      })
    );

    setImagePreview("");
    setSuccess("");
  }


  // ==========================================================
  // CREATE / UPDATE
  // ==========================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    setError("");
    setSuccess("");

    // --------------------------------------------------------
    // VALIDATION
    // --------------------------------------------------------

    if (!form.name.trim()) {
      setError(
        "Product name is required."
      );
      return;
    }

    if (!form.slug.trim()) {
      setError(
        "Product slug is required."
      );
      return;
    }

    if (!form.brand.trim()) {
      setError(
        "Brand is required."
      );
      return;
    }

    if (!form.category.trim()) {
      setError(
        "Category is required."
      );
      return;
    }

    if (!form.price) {
      setError(
        "Selling price is required."
      );
      return;
    }

    if (!form.originalPrice) {
      setError(
        "Original price is required."
      );
      return;
    }

    if (!form.imageUrl) {
      setError(
        "Please upload a product image."
      );
      return;
    }

    if (!form.stock) {
      setError(
        "Stock is required."
      );
      return;
    }

    const price =
      Number(form.price);

    const originalPrice =
      Number(form.originalPrice);

    const stock =
      Number(form.stock);

    if (
      !Number.isFinite(price) ||
      price < 0
    ) {
      setError(
        "Enter a valid selling price."
      );
      return;
    }

    if (
      !Number.isFinite(
        originalPrice
      ) ||
      originalPrice < 0
    ) {
      setError(
        "Enter a valid original price."
      );
      return;
    }

    if (
      originalPrice < price
    ) {
      setError(
        "Original price cannot be lower than selling price."
      );
      return;
    }

    if (
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      setError(
        "Stock must be a valid non-negative number."
      );
      return;
    }

    // --------------------------------------------------------
    // SAVE
    // --------------------------------------------------------

    try {

      setIsSaving(true);

      if (
        editingProduct
      ) {

        await updateAdminProduct(
          editingProduct.id,
          {
            name: form.name.trim(),
            slug: form.slug.trim(),
            brand: form.brand.trim(),
            category:
              form.category.trim(),
            gender: form.gender.trim() || undefined,
            ageGroup: form.ageGroup.trim() || undefined,
            subcategory: form.subcategory.trim() || undefined,
            price,
            originalPrice,
            imageUrl:
              form.imageUrl.trim(),
            badge:
              form.badge.trim(),
            stock,
          }
        );

        setSuccess(
          "Product updated successfully."
        );

      } else {

        await createAdminProduct(
          {
            name: form.name.trim(),
            slug: form.slug.trim(),
            brand: form.brand.trim(),
            category:
              form.category.trim(),
            gender: form.gender.trim() || undefined,
            ageGroup: form.ageGroup.trim() || undefined,
            subcategory: form.subcategory.trim() || undefined,
            price,
            originalPrice,
            imageUrl:
              form.imageUrl.trim(),
            badge:
              form.badge.trim(),
            stock,
          }
        );

        setSuccess(
          "Product created successfully."
        );
      }

      setShowModal(false);

      setEditingProduct(null);

      setForm(emptyForm);

      setImagePreview("");

      await loadProducts();

    } catch (err) {

      if (
        err instanceof AdminProductApiError
      ) {
        setError(
          err.message
        );

      } else if (
        err instanceof Error
      ) {
        setError(
          err.message
        );

      } else {
        setError(
          "Unable to save product."
        );
      }

    } finally {
      setIsSaving(false);
    }
  }


  // ==========================================================
  // DELETE
  // ==========================================================

  async function handleDelete(product: AdminProduct) {
    const nextActive = !product.active;
    const confirmed = window.confirm(
      nextActive
        ? `Restore "${product.name}" and show it to customers?`
        : `Deactivate "${product.name}"? It will be hidden from customers, while order history is preserved.`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");
      await updateAdminProductStatus(product.id, nextActive);
      setSuccess(
        nextActive
          ? "Product restored successfully."
          : "Product deactivated successfully."
      );
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof AdminProductApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to update product status."
      );
    }
  }

  // ============================================================
  // PRODUCT GALLERY MANAGEMENT
  // ============================================================

  async function loadGallery(productId: number) {
    try {
      setIsGalleryLoading(true);
      setGalleryError("");
      const images = await getAdminProductImages(productId);
      setGalleryImages(
        [...images].sort((a, b) => a.displayOrder - b.displayOrder)
      );
    } catch (err) {
      setGalleryError(
        err instanceof Error ? err.message : "Unable to load product images."
      );
    } finally {
      setIsGalleryLoading(false);
    }
  }

  function openGallery(product: AdminProduct) {
    setGalleryProduct(product);
    setGalleryImages([]);
    setGalleryError("");
    setGallerySuccess("");
    void loadGallery(product.id);
  }

  function closeGallery() {
    if (isGalleryUploading) return;
    setGalleryProduct(null);
    setGalleryImages([]);
    setGalleryError("");
    setGallerySuccess("");
  }

  async function handleGalleryUpload(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    if (!file || !galleryProduct) return;

    setGalleryError("");
    setGallerySuccess("");

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setGalleryError("Only JPG, PNG and WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setGalleryError("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    try {
      setIsGalleryUploading(true);
      const uploaded = await uploadAdminProductImage(file);
      await addAdminProductImage(galleryProduct.id, uploaded.imageUrl);
      await loadGallery(galleryProduct.id);
      setGallerySuccess("Image added to product gallery.");
    } catch (err) {
      setGalleryError(
        err instanceof Error ? err.message : "Unable to upload product image."
      );
    } finally {
      setIsGalleryUploading(false);
      event.target.value = "";
    }
  }

  async function handleSetPrimary(imageId: number) {
    if (!galleryProduct) return;
    try {
      setGalleryError("");
      setGallerySuccess("");
      await setAdminPrimaryProductImage(galleryProduct.id, imageId);
      await loadGallery(galleryProduct.id);
      await loadProducts();
      setGallerySuccess("Primary product image updated.");
    } catch (err) {
      setGalleryError(
        err instanceof Error ? err.message : "Unable to update primary image."
      );
    }
  }

  async function handleGalleryReorder(imageId: number, direction: -1 | 1) {
    if (!galleryProduct) return;
    const currentIndex = galleryImages.findIndex((image) => image.id === imageId);
    const nextIndex = currentIndex + direction;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= galleryImages.length) return;

    const reordered = [...galleryImages];
    [reordered[currentIndex], reordered[nextIndex]] =
      [reordered[nextIndex], reordered[currentIndex]];
    const imageIds = reordered.map((image) => image.id);

    try {
      setGalleryError("");
      setGallerySuccess("");
      const saved = await reorderAdminProductImages(galleryProduct.id, imageIds);
      setGalleryImages(
        [...saved].sort((a, b) => a.displayOrder - b.displayOrder)
      );
      setGallerySuccess("Gallery order updated.");
    } catch (err) {
      setGalleryError(
        err instanceof Error ? err.message : "Unable to reorder images."
      );
    }
  }

  async function handleDeleteGalleryImage(image: AdminProductImage) {
    if (!galleryProduct) return;
    const confirmed = window.confirm("Delete this image from the product gallery?");
    if (!confirmed) return;

    try {
      setGalleryError("");
      setGallerySuccess("");
      await deleteAdminProductImage(galleryProduct.id, image.id);
      await loadGallery(galleryProduct.id);
      await loadProducts();
      setGallerySuccess("Gallery image deleted.");
    } catch (err) {
      setGalleryError(
        err instanceof Error ? err.message : "Unable to delete gallery image."
      );
    }
  }

  // ==========================================================
  // LOADING / AUTH
  // ==========================================================

  if (
    authLoading ||
    !user
  ) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2
          className="h-8 w-8 animate-spin text-slate-700"
        />
      </main>
    );
  }

  if (
    user.role !== "ADMIN"
  ) {
    return null;
  }


  // ==========================================================
  // UI
  // ==========================================================

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">

      <div className="mx-auto max-w-7xl">

        {/* ================================================== */}
        {/* HEADER */}
        {/* ================================================== */}

        <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

          <div>
            <div className="flex items-center gap-3">

              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
                <Package
                  className="h-5 w-5"
                />
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Product Management
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Manage your store catalogue,
                  stock and product images.
                </p>
              </div>

            </div>
          </div>

          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <AdminCsvToolbar
              onImported={() => {
                void loadProducts();
              }}
            />
            <button
              type="button"
              onClick={() => {
                const selected = AUDIENCE_CATEGORIES.find((item) => item.key === selectedAudience);
                const params = new URLSearchParams();
                if (selected) {
                  params.set("category", selected.category);
                  params.set("gender", selected.gender);
                }
                if (selectedSubcategory !== "all") params.set("subcategory", selectedSubcategory);
                router.push(`/admin/products/fashion/new${params.size ? `?${params.toString()}` : ""}`);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98]"
            >
              <Plus
                className="h-4 w-4"
              />

              Add Product
            </button>
          </div>

        </div>


        {/* ================================================== */}
        {/* ALERTS */}
        {/* ================================================== */}

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
            {success}
          </div>
        )}


        {/* CATEGORY-WISE CATALOGUE */}
        <section className="mb-6">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Browse by audience</h2>
              <p className="text-sm text-slate-500">Choose a section to view and manage its products.</p>
            </div>
            <button
              type="button"
              onClick={() => { setSelectedAudience("all"); setSelectedSubcategory("all"); setPage(0); }}
              className={`rounded-lg px-3 py-2 text-xs font-semibold ${selectedAudience === "all" ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-600"}`}
            >
              All products ({catalogProducts.length})
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {AUDIENCE_CATEGORIES.map((category) => {
              const active = selectedAudience === category.key;
              return (
                <button
                  key={category.key}
                  type="button"
                  onClick={() => { setSelectedAudience(category.key); setSelectedSubcategory("all"); setPage(0); }}
                  className={`rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md ${active ? "border-slate-900 bg-slate-900 text-white shadow-md" : "border-slate-200 bg-white text-slate-900 shadow-sm"}`}
                >
                  <span className={`text-xs font-semibold uppercase tracking-wide ${active ? "text-slate-300" : "text-slate-400"}`}>Catalogue section</span>
                  <span className="mt-2 block text-sm font-bold">{category.label}</span>
                  <span className="mt-1 block text-2xl font-bold tabular-nums">{categoryCounts[category.key] ?? 0}</span>
                  <span className={`text-xs ${active ? "text-slate-300" : "text-slate-500"}`}>products</span>
                </button>
              );
            })}
          </div>
          {selectedAudience !== "all" && (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {AUDIENCE_CATEGORIES.find((item) => item.key === selectedAudience)?.label} subcategories
                  </h3>
                  <p className="text-xs text-slate-500">Filter the products by clothing type.</p>
                </div>
                <button
                  type="button"
                  onClick={() => { setSelectedSubcategory("all"); setPage(0); }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${selectedSubcategory === "all" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"}`}
                >
                  All subcategories
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {availableSubcategories.map((subcategory) => (
                  <button
                    key={subcategory}
                    type="button"
                    onClick={() => { setSelectedSubcategory(subcategory); setPage(0); }}
                    className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${selectedSubcategory === subcategory ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-400"}`}
                  >
                    {subcategory}
                    <span className="ml-2 opacity-70">
                      {catalogProducts.filter((product) => getProductAudience(product) === selectedAudience && (product.subcategory || "").toLowerCase() === subcategory.toLowerCase()).length}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ================================================== */}
        {/* TOOLBAR */}
        {/* ================================================== */}

        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

            <div className="relative w-full sm:max-w-md">

              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(0);
                }}
                placeholder="Search products..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-200"
              />

            </div>

            <div className="text-sm text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-900">{filteredProducts.length}</span>
              {" "}products
            </div>

          </div>

        </div>


        {selectedAudience !== "all" && (
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span className="font-semibold text-slate-900">
              {AUDIENCE_CATEGORIES.find((item) => item.key === selectedAudience)?.label}
            </span>
            {selectedSubcategory !== "all" && <><span>/</span><span>{selectedSubcategory}</span></>}
            <button type="button" onClick={() => { setSelectedSubcategory("all"); setPage(0); }} className="ml-1 text-xs font-semibold text-blue-700 hover:underline">Clear subcategory</button>
          </div>
        )}

        {/* ================================================== */}
        {/* PRODUCTS */}
        {/* ================================================== */}

        {isLoading || (search.trim() !== "" && isSearchLoading) ? (

          <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <Loader2
              className="h-8 w-8 animate-spin text-slate-700"
            />
          </div>

        ) : filteredProducts.length === 0 ? (

          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 text-center">

            <Package
              className="mb-3 h-10 w-10 text-slate-300"
            />

            <h2 className="text-lg font-semibold text-slate-900">
              No products found
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Try another search or add a new product.
            </p>

          </div>

        ) : (

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

            {displayedProducts.map(
              (product) => (

                <article
                  key={product.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >

                  {/* IMAGE */}

                  <div className="relative aspect-square overflow-hidden bg-slate-100">

                    {product.imageUrl ? (

                      <Image
                        src={createImageUrl(
                          product.imageUrl
                        )}
                        alt={product.name}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover"
                        unoptimized
                      />

                    ) : (

                      <div className="flex h-full items-center justify-center text-slate-300">
                        <ImageIcon
                          className="h-12 w-12"
                        />
                      </div>

                    )}

                    {product.badge && (
                      <span className="absolute left-3 top-3 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                        {product.badge}
                      </span>
                    )}

                  </div>


                  {/* CONTENT */}

                  <div className="p-4">

                    <div className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">
                      {product.brand}
                    </div>

                    <h2 className="line-clamp-2 min-h-[40px] text-sm font-semibold text-slate-900">
                      {product.name}
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      {product.category}
                    </p>


                    <div className="mt-4 flex items-end justify-between">

                      <div>

                        <div className="text-lg font-bold text-slate-900">
                          ₹
                          {product.price.toLocaleString(
                            "en-IN"
                          )}
                        </div>

                        {product.originalPrice >
                          product.price && (
                          <div className="text-xs text-slate-400 line-through">
                            ₹
                            {product.originalPrice.toLocaleString(
                              "en-IN"
                            )}
                          </div>
                        )}

                      </div>

                      <div className="text-right">

                        <div className="text-xs font-semibold text-slate-700">
                          ⭐{" "}
                          {product.rating.toFixed(
                            1
                          )}
                        </div>

                        <div className="text-[11px] text-slate-400">
                          {product.reviews} reviews
                        </div>

                      </div>

                    </div>


                    {/* STOCK */}

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">

                      <span className="text-xs text-slate-500">
                        Stock
                      </span>

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          product.stock === 0
                            ? "bg-red-100 text-red-700"
                            : product.stock < 10
                            ? "bg-amber-100 text-amber-700"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {product.stock === 0
                          ? "Out of stock"
                          : `${product.stock} available`}
                      </span>

                    </div>


                    {/* ACTIONS */}

                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">

                      <button
                        type="button"
                        onClick={() => openGallery(product)}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 px-2 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        <Images className="h-3.5 w-3.5" />
                        Gallery
                      </button>

                      <button
                        type="button"
                        onClick={() => setVariantsProduct(product)}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 px-2 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        <Ruler className="h-3.5 w-3.5" />
                        Variants
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openEditModal(
                            product
                          )
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        <Pencil
                          className="h-3.5 w-3.5"
                        />

                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleDelete(
                            product
                          )
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-3 py-2.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                      >
                        <Trash2
                          className="h-3.5 w-3.5"
                        />

                        {product.active ? "Deactivate" : "Restore"}
                      </button>

                    </div>

                  </div>

                </article>

              )
            )}

          </div>

        )}


        {/* ================================================== */}
        {/* PAGINATION */}
        {/* ================================================== */}

        {filteredProducts.length > PAGE_SIZE && (

          <div className="mt-8 flex items-center justify-center gap-3">

            <button
              type="button"
              disabled={page === 0}
              onClick={() =>
                setPage(
                  (previous) =>
                    Math.max(
                      0,
                      previous - 1
                    )
                )
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span className="text-sm text-slate-500">
              Page{" "}
              <span className="font-semibold text-slate-900">
                {page + 1}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-900">
                {filteredTotalPages}
              </span>
            </span>

            <button
              type="button"
              disabled={page >= filteredTotalPages - 1}
              onClick={() =>
                setPage(
                  (previous) =>
                    Math.min(
                      filteredTotalPages - 1,
                      previous + 1
                    )
                )
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>

          </div>

        )}

      </div>


      {/* ==================================================== */}
      {/* PRODUCT MODAL */}
      {/* ==================================================== */}

      {showModal && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">

          <div className="max-h-[95vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl">

            {/* MODAL HEADER */}

            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-6">

              <div>

                <h2 className="text-lg font-bold text-slate-900">
                  {editingProduct
                    ? "Edit Product"
                    : "Add New Product"}
                </h2>

                <p className="mt-0.5 text-xs text-slate-500">
                  {editingProduct
                    ? "Update product information."
                    : "Create a new product for your catalogue."}
                </p>

              </div>

              <button
                type="button"
                onClick={
                  closeModal
                }
                disabled={
                  isSaving ||
                  isUploadingImage
                }
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40"
              >
                <X
                  className="h-5 w-5"
                />
              </button>

            </div>


            {/* FORM */}

            <form
              onSubmit={
                handleSubmit
              }
              className="space-y-6 p-5 sm:p-6"
            >

              {/* ERROR */}

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {error}
                </div>
              )}

              {/* ================================================= */}
              {/* IMAGE UPLOAD */}
              {/* ================================================= */}

              <div>

                <label className="mb-2 block text-sm font-semibold text-slate-800">
                  Product Image
                </label>

                <div className="overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50">

                  {imagePreview ? (

                    <div className="relative">

                      <div className="relative aspect-video w-full overflow-hidden bg-slate-100">

                        <Image
                          src={
                            imagePreview
                          }
                          alt="Product preview"
                          fill
                          sizes="100vw"
                          className="object-contain"
                          unoptimized
                        />

                      </div>

                      <div className="absolute right-3 top-3 flex gap-2">

                        <button
                          type="button"
                          onClick={() =>
                            fileInputRef.current?.click()
                          }
                          disabled={
                            isUploadingImage ||
                            isSaving
                          }
                          className="inline-flex items-center gap-2 rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm backdrop-blur transition hover:bg-white disabled:opacity-50"
                        >
                          <Upload
                            className="h-3.5 w-3.5"
                          />

                          Replace
                        </button>

                        <button
                          type="button"
                          onClick={
                            removeSelectedImage
                          }
                          disabled={
                            isUploadingImage ||
                            isSaving
                          }
                          className="rounded-xl bg-white/95 p-2 text-red-600 shadow-sm backdrop-blur transition hover:bg-white disabled:opacity-50"
                        >
                          <Trash2
                            className="h-4 w-4"
                          />
                        </button>

                      </div>

                    </div>

                  ) : (

                    <button
                      type="button"
                      onClick={() =>
                        fileInputRef.current?.click()
                      }
                      disabled={
                        isUploadingImage ||
                        isSaving
                      }
                      className="flex min-h-[220px] w-full flex-col items-center justify-center px-6 py-10 text-center transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >

                      {isUploadingImage ? (

                        <Loader2
                          className="mb-3 h-9 w-9 animate-spin text-slate-700"
                        />

                      ) : (

                        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
                          <Upload
                            className="h-6 w-6 text-slate-600"
                          />
                        </div>

                      )}

                      <span className="text-sm font-semibold text-slate-800">
                        {isUploadingImage
                          ? "Uploading image..."
                          : "Choose product image"}
                      </span>

                      <span className="mt-1 text-xs text-slate-500">
                        JPG, PNG or WEBP • Maximum 5 MB
                      </span>

                    </button>

                  )}

                </div>

                <input
                  ref={
                    fileInputRef
                  }
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={
                    handleImageChange
                  }
                  className="hidden"
                />

                {isUploadingImage && (
                  <div className="mt-3 flex items-center gap-2 text-xs font-medium text-slate-600">
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                    />
                    Uploading image securely...
                  </div>
                )}

                {form.imageUrl && !isUploadingImage && (
                  <p className="mt-2 break-all text-[11px] text-slate-400">
                    Uploaded:{" "}
                    {form.imageUrl}
                  </p>
                )}

              </div>


              {/* ================================================= */}
              {/* BASIC INFORMATION */}
              {/* ================================================= */}

              <div className="grid gap-5 sm:grid-cols-2">

                {/* NAME */}

                <div className="sm:col-span-2">

                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Product Name
                  </label>

                  <input
                    value={
                      form.name
                    }
                    onChange={(
                      event
                    ) => {
                      const value =
                        event.target.value;

                      updateField(
                        "name",
                        value
                      );

                      if (
                        !editingProduct &&
                        !form.slug
                      ) {
                        updateField(
                          "slug",
                          slugify(
                            value
                          )
                        );
                      }
                    }}
                    placeholder="e.g. Premium Cotton Shirt"
                    maxLength={200}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                  />

                </div>


                {/* SLUG */}

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Slug
                  </label>

                  <input
                    value={
                      form.slug
                    }
                    onChange={(
                      event
                    ) =>
                      updateField(
                        "slug",
                        slugify(
                          event.target.value
                        )
                      )
                    }
                    placeholder="premium-cotton-shirt"
                    maxLength={150}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                  />

                </div>


                {/* BRAND */}

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Brand
                  </label>

                  <input
                    value={
                      form.brand
                    }
                    onChange={(
                      event
                    ) =>
                      updateField(
                        "brand",
                        event.target.value
                      )
                    }
                    placeholder="Brand name"
                    maxLength={150}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                  />

                </div>


                {/* CATEGORY */}

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Category
                  </label>

                  <input
                    value={
                      form.category
                    }
                    onChange={(
                      event
                    ) =>
                      updateField(
                        "category",
                        event.target.value
                      )
                    }
                    placeholder="Fashion"
                    maxLength={50}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                  />

                </div>


                {/* FASHION AUDIENCE FIELDS */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-800">Gender / Audience</label>
                  <select value={form.gender} onChange={(event) => updateField("gender", event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
                    <option value="">Select audience</option>
                    {["Men", "Women", "Boys", "Girls", "Kids", "Unisex"].map((value) => <option key={value} value={value}>{value}</option>)}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-800">Age Group</label>
                  <select value={form.ageGroup} onChange={(event) => updateField("ageGroup", event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
                    <option value="">Select age group</option>
                    {["Adults", "Teens", "Kids", "Infants", "Newborn"].map((value) => <option key={value} value={value}>{value}</option>)}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-800">Subcategory</label>
                  <input value={form.subcategory} onChange={(event) => updateField("subcategory", event.target.value)} placeholder="e.g. Polo Shirts" maxLength={80} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm" />
                </div>

                {/* BADGE */}

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Badge
                    <span className="ml-1 font-normal text-slate-400">
                      (optional)
                    </span>
                  </label>

                  <input
                    value={
                      form.badge
                    }
                    onChange={(
                      event
                    ) =>
                      updateField(
                        "badge",
                        event.target.value
                      )
                    }
                    placeholder="Best Seller"
                    maxLength={100}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                  />

                </div>


                {/* SELLING PRICE */}

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Selling Price
                  </label>

                  <div className="relative">

                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                      ₹
                    </span>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={
                        form.price
                      }
                      onChange={(
                        event
                      ) =>
                        updateField(
                          "price",
                          event.target.value
                        )
                      }
                      placeholder="999"
                      className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-9 pr-4 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                    />

                  </div>

                </div>


                {/* ORIGINAL PRICE */}

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Original Price
                  </label>

                  <div className="relative">

                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                      ₹
                    </span>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={
                        form.originalPrice
                      }
                      onChange={(
                        event
                      ) =>
                        updateField(
                          "originalPrice",
                          event.target.value
                        )
                      }
                      placeholder="1499"
                      className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-9 pr-4 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                    />

                  </div>

                </div>


                {/* STOCK */}

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Stock
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={
                      form.stock
                    }
                    onChange={(
                      event
                    ) =>
                      updateField(
                        "stock",
                        event.target.value
                      )
                    }
                    placeholder="50"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                  />

                </div>

              </div>


              {/* ================================================= */}
              {/* ACTIONS */}
              {/* ================================================= */}

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  onClick={
                    closeModal
                  }
                  disabled={
                    isSaving ||
                    isUploadingImage
                  }
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    isSaving ||
                    isUploadingImage
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >

                  {isSaving ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                      />

                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus
                        className="h-4 w-4"
                      />

                      {editingProduct
                        ? "Update Product"
                        : "Create Product"}
                    </>
                  )}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* ==================================================== */}
      {/* PRODUCT GALLERY MODAL */}
      {/* ==================================================== */}
      {galleryProduct && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="gallery-modal-title"
            className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
          >
            <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
              <div>
                <h2 id="gallery-modal-title" className="text-lg font-bold text-slate-900">
                  Product Image Gallery
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {galleryProduct.name} · Manage product photos
                </p>
              </div>
              <button
                type="button"
                onClick={closeGallery}
                disabled={isGalleryUploading}
                aria-label="Close gallery"
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="space-y-5 p-5 sm:p-6">
              {galleryError && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {galleryError}
                </div>
              )}
              {gallerySuccess && (
                <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  {gallerySuccess}
                </div>
              )}

              <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-800">Add product images</p>
                  <p className="mt-1 text-xs text-slate-500">JPG, PNG or WEBP · Maximum 5 MB per image</p>
                </div>
                <button
                  type="button"
                  onClick={() => galleryFileInputRef.current?.click()}
                  disabled={isGalleryUploading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isGalleryUploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {isGalleryUploading ? "Uploading..." : "Upload image"}
                </button>
                <input
                  ref={galleryFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleGalleryUpload}
                  className="hidden"
                />
              </div>

              {isGalleryLoading ? (
                <div className="flex min-h-48 items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-slate-600" />
                </div>
              ) : galleryImages.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
                  <ImageIcon className="mx-auto mb-3 h-10 w-10 text-slate-300" />
                  <p className="text-sm font-semibold text-slate-800">No gallery images yet</p>
                  <p className="mt-1 text-xs text-slate-500">Upload additional photos to show customers more product views.</p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {galleryImages.map((image, index) => (
                    <article key={image.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                      <div className="relative aspect-square bg-slate-100">
                        <Image
                          src={createImageUrl(image.imageUrl)}
                          alt={`${galleryProduct.name} image ${index + 1}`}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-cover"
                          unoptimized
                        />
                        {image.isPrimary && (
                          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-amber-950 shadow-sm">
                            <Star className="h-3 w-3 fill-current" /> Primary
                          </span>
                        )}
                      </div>
                      <div className="space-y-3 p-3">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>Position {index + 1}</span>
                          <span>{image.isPrimary ? "Main product photo" : "Additional photo"}</span>
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                          <button
                            type="button"
                            onClick={() => handleGalleryReorder(image.id, -1)}
                            disabled={index === 0 || isGalleryUploading}
                            aria-label="Move image up"
                            className="inline-flex items-center justify-center rounded-lg border border-slate-200 py-2 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleGalleryReorder(image.id, 1)}
                            disabled={index === galleryImages.length - 1 || isGalleryUploading}
                            aria-label="Move image down"
                            className="inline-flex items-center justify-center rounded-lg border border-slate-200 py-2 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSetPrimary(image.id)}
                            disabled={image.isPrimary || isGalleryUploading}
                            className="col-span-1 rounded-lg border border-slate-200 px-2 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Primary
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteGalleryImage(image)}
                            disabled={isGalleryUploading}
                            aria-label="Delete image"
                            className="inline-flex items-center justify-center rounded-lg border border-red-200 py-2 text-red-600 hover:bg-red-50 disabled:opacity-40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              <div className="flex justify-end border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={closeGallery}
                  disabled={isGalleryUploading}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Done
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {variantsProduct && (
        <ProductVariantsManager
          product={variantsProduct}
          onClose={() => setVariantsProduct(null)}
        />
      )}

    </main>
  );
}