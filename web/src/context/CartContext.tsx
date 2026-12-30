"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Product } from "@/features/products/ProductCard";
import type { ProductVariant } from "@/services/productService";
import { useAuth } from "@/context/AuthContext";
import {
  clearServerCart,
  fetchServerCart,
  mergeServerCart,
  removeServerCartItem,
  updateServerCartItem,
  upsertServerCartItem,
  type ServerCartItem,
} from "@/services/cartService";

export type CartItem = {
  cartKey: string;
  product: Product;
  variant?: ProductVariant;
  quantity: number;
};

type CartContextType = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  cartNotice: string | null;
  isCartDrawerOpen: boolean;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  toggleCartDrawer: () => void;
  addToCart: (product: Product, variant?: ProductVariant, quantity?: number) => void;
  removeFromCart: (cartKey: string | number) => void;
  updateQuantity: (cartKey: string | number, quantity: number) => void;
  clearCart: () => void;
  clearCartNotice: () => void;
};

const CartContext = createContext<CartContextType | undefined>(undefined);
const CART_STORAGE_KEY = "yourstore-cart";

function mapServerItemToCartItem(row: ServerCartItem): CartItem {
  const product: Product = {
    id: row.productId,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    category: row.category,
    gender: row.gender ?? null,
    ageGroup: row.ageGroup ?? null,
    subcategory: row.subcategory ?? null,
    price: Number(row.price),
    originalPrice: Number(row.originalPrice),
    rating: Number(row.rating),
    reviews: Number(row.reviews),
    imageUrl: row.imageUrl,
    badge: row.badge ?? undefined,
    stock: Number(row.productStock),
  };

  const variant: ProductVariant | undefined =
    row.variantId != null
      ? {
          id: row.variantId,
          productId: row.productId,
          sku: row.variantSku ?? "",
          size: row.variantSize ?? "",
          color: row.variantColor ?? "",
          stock: Number(row.variantStock ?? 0),
          priceOverride:
            row.variantPriceOverride != null
              ? Number(row.variantPriceOverride)
              : null,
          active: Boolean(row.variantActive ?? true),
        }
      : undefined;

  return {
    cartKey: row.cartKey,
    product,
    variant,
    quantity: row.quantity,
  };
}

function readLocalCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry: Record<string, unknown>) => {
      const product = entry?.product as Product | undefined;
      const quantityRaw = entry?.quantity;
      if (
        !product ||
        typeof product.id !== "number" ||
        typeof quantityRaw !== "number"
      ) {
        return [];
      }
      const variant = entry.variant as ProductVariant | undefined;
      const stock = Number(variant?.stock ?? product.stock);
      const quantity = Math.min(Math.max(1, Math.floor(quantityRaw)), stock);
      if (stock <= 0 || quantity <= 0) return [];
      const cartKey =
        typeof entry.cartKey === "string"
          ? entry.cartKey
          : `${product.id}:${variant?.id ?? "default"}`;
      return [{ cartKey, product, variant, quantity }];
    });
  } catch (error) {
    console.error("Failed to restore cart:", error);
    localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: authLoading } = useAuth();

  const [items, setItems] = useState<CartItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [cartNotice, setCartNotice] = useState<string | null>(null);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const lastSyncedUserIdRef = useRef<number | null>(null);

  // Initial local hydration for immediate UI paint.
  useEffect(() => {
    setItems(readLocalCart());
    setIsHydrated(true);
  }, []);

  // Keep guest cart persisted in localStorage; mirror authenticated cart too for offline paint.
  useEffect(() => {
    if (isHydrated) {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    }
  }, [items, isHydrated]);

  // Synchronize with backend whenever auth state resolves to a signed-in user.
  useEffect(() => {
    if (!isHydrated || authLoading) return;

    if (!user) {
      lastSyncedUserIdRef.current = null;
      return;
    }

    if (lastSyncedUserIdRef.current === user.id) return;
    lastSyncedUserIdRef.current = user.id;

    let cancelled = false;
    const syncCart = async () => {
      try {
        const localItems = readLocalCart();
        const serverRows =
          localItems.length > 0
            ? await mergeServerCart(
                localItems.map((entry) => ({
                  productId: entry.product.id,
                  variantId: entry.variant?.id ?? null,
                  quantity: entry.quantity,
                }))
              )
            : await fetchServerCart();

        if (!cancelled) {
          setItems(serverRows.map(mapServerItemToCartItem));
        }
      } catch (err) {
        console.error("Cart sync skipped:", err);
      }
    };

    void syncCart();
    return () => {
      cancelled = true;
    };
  }, [user, authLoading, isHydrated]);

  const openCartDrawer = () => setIsCartDrawerOpen(true);
  const closeCartDrawer = () => setIsCartDrawerOpen(false);
  const toggleCartDrawer = () => setIsCartDrawerOpen((prev) => !prev);

  const addToCart = (
    product: Product,
    variant?: ProductVariant,
    quantity = 1
  ) => {
    const stock = Number(variant?.stock ?? product.stock);
    const cartKey = `${product.id}:${variant?.id ?? "default"}`;
    if (stock <= 0) {
      setCartNotice(`${product.name} is currently out of stock.`);
      return;
    }

    let shouldSync = false;
    const safeQty = Math.max(1, quantity);

    setItems((current) => {
      const existing = current.find((item) => item.cartKey === cartKey);
      const currentQty = existing?.quantity ?? 0;
      const nextQty = Math.min(currentQty + safeQty, stock);
      if (nextQty === currentQty) {
        setCartNotice(
          `Only ${stock} unit${stock === 1 ? "" : "s"} available for this selection.`
        );
        return current;
      }
      shouldSync = true;
      setCartNotice(`${product.name} added to bag.`);
      if (existing) {
        return current.map((item) =>
          item.cartKey === cartKey
            ? { ...item, product, variant, quantity: nextQty }
            : item
        );
      }
      return [...current, { cartKey, product, variant, quantity: nextQty }];
    });

    if (user && shouldSync) {
      upsertServerCartItem({
        productId: product.id,
        variantId: variant?.id ?? null,
        quantity: safeQty,
      })
        .then((rows) => setItems(rows.map(mapServerItemToCartItem)))
        .catch((err) => console.error("Cart upsert sync failed:", err));
    }
  };

  const removeFromCart = (key: string | number) => {
    const removedKeys: string[] = [];
    setItems((current) =>
      current.filter((item) => {
        const match = item.cartKey === String(key) || item.product.id === key;
        if (match) removedKeys.push(item.cartKey);
        return !match;
      })
    );
    setCartNotice("Product removed from bag.");

    if (user) {
      const keyToDelete = removedKeys[0] ?? String(key);
      removeServerCartItem(keyToDelete)
        .then((rows) => setItems(rows.map(mapServerItemToCartItem)))
        .catch((err) => console.error("Cart delete sync failed:", err));
    }
  };

  const updateQuantity = (key: string | number, quantity: number) => {
    let targetCartKey: string | null = null;
    let clampedQty = Math.floor(quantity);

    setItems((current) =>
      current.flatMap((item) => {
        if (item.cartKey !== String(key) && item.product.id !== key) return [item];
        targetCartKey = item.cartKey;
        if (quantity <= 0) {
          clampedQty = 0;
          return [];
        }
        const stock = Number(item.variant?.stock ?? item.product.stock);
        const next = Math.min(Math.floor(quantity), stock);
        clampedQty = next;
        if (quantity > stock) {
          setCartNotice(`Only ${stock} unit${stock === 1 ? "" : "s"} available.`);
        }
        return next > 0 ? [{ ...item, quantity: next }] : [];
      })
    );

    if (user && targetCartKey) {
      updateServerCartItem(targetCartKey, clampedQty)
        .then((rows) => setItems(rows.map(mapServerItemToCartItem)))
        .catch((err) => console.error("Cart update sync failed:", err));
    }
  };

  const clearCart = () => {
    setItems([]);
    setCartNotice(null);
    if (user) {
      clearServerCart().catch((err) =>
        console.error("Cart clear sync failed:", err)
      );
    }
  };

  const clearCartNotice = () => setCartNotice(null);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum +
          Number(item.variant?.priceOverride ?? item.product.price) *
            item.quantity,
        0
      ),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        cartNotice,
        isCartDrawerOpen,
        openCartDrawer,
        closeCartDrawer,
        toggleCartDrawer,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        clearCartNotice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
