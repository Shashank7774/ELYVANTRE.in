"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, LayoutGrid, Search, ShoppingBag } from "lucide-react";

import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { itemCount, openCartDrawer } = useCart();
  const { itemCount: wishlistCount } = useWishlist();

  // Hide on admin pages to preserve dashboard space
  if (pathname.startsWith("/admin")) return null;

  const isHome = pathname === "/";
  const isShop =
    pathname.startsWith("/shop") ||
    pathname.startsWith("/mens-wear") ||
    pathname.startsWith("/womens-wear") ||
    pathname.startsWith("/boys-wear") ||
    pathname.startsWith("/girls-wear") ||
    pathname.startsWith("/baby-wear") ||
    pathname.startsWith("/fashion");
  const isWishlist = pathname.startsWith("/wishlist");

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(0,0,0,0.06)] backdrop-blur-xl lg:hidden"
    >
      <div className="grid h-16 grid-cols-5 items-center">
        <Link
          href="/"
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition ${
            isHome ? "text-[#171717]" : "text-neutral-500"
          }`}
        >
          <Home size={19} strokeWidth={isHome ? 2.2 : 1.7} />
          <span>Home</span>
          {isHome && <span className="h-1 w-1 rounded-full bg-[#c6a77a]" />}
        </Link>

        <Link
          href="/mens-wear"
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition ${
            isShop ? "text-[#171717]" : "text-neutral-500"
          }`}
        >
          <LayoutGrid size={19} strokeWidth={isShop ? 2.2 : 1.7} />
          <span>Shop</span>
          {isShop && <span className="h-1 w-1 rounded-full bg-[#c6a77a]" />}
        </Link>

        <Link
          href="/shop"
          className="flex flex-col items-center gap-1 text-[10px] font-semibold text-neutral-500 transition active:scale-95"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#171717] text-[#f3e6cc] shadow-md">
            <Search size={16} />
          </span>
        </Link>

        <Link
          href="/wishlist"
          className={`relative flex flex-col items-center gap-1 text-[10px] font-semibold transition ${
            isWishlist ? "text-[#171717]" : "text-neutral-500"
          }`}
        >
          <span className="relative">
            <Heart size={19} strokeWidth={isWishlist ? 2.2 : 1.7} />
            {wishlistCount > 0 && (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                {wishlistCount > 99 ? "99+" : wishlistCount}
              </span>
            )}
          </span>
          <span>Wishlist</span>
        </Link>

        <button
          type="button"
          onClick={openCartDrawer}
          className="relative flex flex-col items-center gap-1 text-[10px] font-semibold text-neutral-500 transition active:scale-95"
          aria-label="Open shopping bag"
        >
          <span className="relative">
            <ShoppingBag size={19} strokeWidth={1.7} />
            {itemCount > 0 && (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#171717] px-1 text-[9px] font-bold text-white">
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </span>
          <span>Bag</span>
        </button>
      </div>
    </nav>
  );
}
