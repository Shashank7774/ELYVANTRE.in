
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { Product } from "@/features/products/ProductCard";
import { useAuth } from "@/context/AuthContext";

import {
  getWishlist,
  addToWishlist as addWishlistAPI,
  removeFromWishlist as removeWishlistAPI,
  mergeWishlist as mergeWishlistAPI,
} from "@/services/wishlistService";

const STORAGE_KEY = "elyvantre-guest-wishlist";

type WishlistContextType = {
  items: Product[];
  itemCount: number;
  isLoading: boolean;
  error: string | null;
  isInWishlist: (productId: number) => boolean;
  addToWishlist: (product: Product) => Promise<void>;
  removeFromWishlist: (productId: number) => Promise<void>;
  toggleWishlist: (product: Product) => Promise<void>;
};

const WishlistContext = createContext<WishlistContextType | undefined>(
  undefined
);

function readGuestWishlist(): Product[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is Product =>
        item &&
        typeof item.id === "number" &&
        typeof item.name === "string"
    );
  } catch {
    return [];
  }
}

function saveGuestWishlist(items: Product[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: authLoading } = useAuth();

  const [items, setItems] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load guest wishlist or synchronize with database after authentication.
  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    async function initializeWishlist() {
      setIsLoading(true);
      setError(null);

      if (!user) {
        const guestItems = readGuestWishlist();

        if (!cancelled) {
          setItems(guestItems);
          setIsLoading(false);
        }

        return;
      }

      try {
        const guestItems = readGuestWishlist();
        const guestIds = guestItems.map((item) => item.id);

        // Merge guest wishlist into the authenticated user's database wishlist.
        if (guestIds.length > 0) {
          await mergeWishlistAPI(guestIds);
        }

        const serverItems = await getWishlist();

        if (cancelled) return;

        setItems(serverItems);

        // Clear guest wishlist only after successful synchronization.
        if (guestIds.length > 0) {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load wishlist."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    initializeWishlist();

    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  const isInWishlist = useCallback(
    (productId: number) =>
      items.some((item) => item.id === productId),
    [items]
  );

  const addToWishlist = useCallback(
    async (product: Product) => {
      setError(null);

      if (isInWishlist(product.id)) return;

      if (user) {
        try {
          const savedProduct = await addWishlistAPI(product.id);

          setItems((previous) =>
            previous.some((item) => item.id === savedProduct.id)
              ? previous
              : [savedProduct, ...previous]
          );
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to add product to wishlist."
          );
          throw err;
        }
      } else {
        setItems((previous) => {
          const updated = [product, ...previous];
          saveGuestWishlist(updated);
          return updated;
        });
      }
    },
    [user, isInWishlist]
  );

  const removeFromWishlist = useCallback(
    async (productId: number) => {
      setError(null);

      if (user) {
        try {
          await removeWishlistAPI(productId);
          setItems((previous) =>
            previous.filter((item) => item.id !== productId)
          );
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to remove product from wishlist."
          );
          throw err;
        }
      } else {
        setItems((previous) => {
          const updated = previous.filter(
            (item) => item.id !== productId
          );
          saveGuestWishlist(updated);
          return updated;
        });
      }
    },
    [user]
  );

  const toggleWishlist = useCallback(
    async (product: Product) => {
      if (isInWishlist(product.id)) {
        await removeFromWishlist(product.id);
      } else {
        await addToWishlist(product);
      }
    },
    [isInWishlist, addToWishlist, removeFromWishlist]
  );

  const value = useMemo(
    () => ({
      items,
      itemCount: items.length,
      isLoading: isLoading || authLoading,
      error,
      isInWishlist,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
    }),
    [
      items,
      isLoading,
      authLoading,
      error,
      isInWishlist,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
    ]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error(
      "useWishlist must be used inside WishlistProvider"
    );
  }

  return context;
}
