"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Heart,
  LoaderCircle,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from "lucide-react";

import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useWishlist } from "@/context/WishlistContext";
import BrandLogo from "@/components/brand/BrandLogo";
import ScrollProgressBar from "@/components/common/ScrollProgressBar";
import {
  COLLECTIONS,
  type CollectionKey,
} from "@/features/collections/collectionConfig";
import { getProductsPage } from "@/services/productService";
import type { Product } from "@/features/products/ProductCard";
import { resolveProductImageUrl } from "@/lib/imageUtils";

type ShopItem = {
  key?: CollectionKey;
  name: string;
  href: string;
  description: string;
};

const shopCategories: ShopItem[] = [
  { key: "men", name: "Men’s Wear", href: "/mens-wear", description: "Clothing for men" },
  { key: "women", name: "Women’s Wear", href: "/womens-wear", description: "Clothing for women" },
  { key: "boys", name: "Boys Wear", href: "/boys-wear", description: "Everyday styles for boys" },
  { key: "girls", name: "Girls Wear", href: "/girls-wear", description: "Styles for every occasion" },
  { key: "baby", name: "Baby Wear", href: "/baby-wear", description: "Comfort for little ones" },
  { name: "All Clothing", href: "/shop", description: "Explore the full collection" },
  { name: "Deals & Offers", href: "/deals", description: "Shop your favourites" },
];

const ALL_SUBCATEGORY_SHORTCUTS = (Object.keys(COLLECTIONS) as CollectionKey[]).flatMap(
  (key) => {
    const col = COLLECTIONS[key];
    return col.subcategories.map((sub) => ({
      label: `${col.label} · ${sub.name}`,
      href: `${col.route}/${sub.slug}`,
      keywords: `${col.label} ${sub.name} ${col.gender}`.toLowerCase(),
    }));
  }
);

const TRENDING_SEARCHES = [
  "Shirts",
  "Kurtis",
  "Jeans",
  "Dresses",
  "Polo",
  "Rompers",
];

const RECENT_SEARCH_KEY = "elyvantre_recent_searches";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [activeCollectionKey, setActiveCollectionKey] = useState<CollectionKey>("men");
  const [expandedMobileKey, setExpandedMobileKey] = useState<CollectionKey | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Live search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(RECENT_SEARCH_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setRecentSearches(parsed.slice(0, 5));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const saveRecentSearch = (term: string) => {
    const cleaned = term.trim();
    if (cleaned.length < 2) return;
    setRecentSearches((prev) => {
      const next = [
        cleaned,
        ...prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase()),
      ].slice(0, 5);
      try {
        window.localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      window.localStorage.removeItem(RECENT_SEARCH_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const hoverCloseTimer = useRef<number | null>(null);

  const { itemCount, openCartDrawer } = useCart();
  const { itemCount: wishlistCount } = useWishlist();
  const { user, isLoading, isAuthenticated, logout } = useAuth();

  const activeCollection = COLLECTIONS[activeCollectionKey];

  const matchingShortcuts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return ALL_SUBCATEGORY_SHORTCUTS.filter((item) => item.keywords.includes(q)).slice(0, 4);
  }, [searchQuery]);

  // Frosted glass header transition on scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close menus on outside click or ESC key
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setShopOpen(false);
      }
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setSuggestionsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShopOpen(false);
        setSuggestionsOpen(false);
        setSearchOpen(false);
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Lock background page scroll while mobile navigation menu is open
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  // Debounced live search suggestions
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        setSearchLoading(true);
        const data = await getProductsPage({ search: trimmed, page: 0, size: 5 });
        if (!cancelled) {
          setSearchResults(data.content);
        }
      } catch {
        if (!cancelled) {
          setSearchResults([]);
        }
      } finally {
        if (!cancelled) {
          setSearchLoading(false);
        }
      }
    }, 260);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  const closeMenus = () => {
    setMenuOpen(false);
    setShopOpen(false);
    setSearchOpen(false);
    setSuggestionsOpen(false);
  };

  const openShopMenu = () => {
    if (hoverCloseTimer.current) {
      window.clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
    setShopOpen(true);
  };

  const scheduleCloseShopMenu = () => {
    if (hoverCloseTimer.current) {
      window.clearTimeout(hoverCloseTimer.current);
    }
    hoverCloseTimer.current = window.setTimeout(() => {
      setShopOpen(false);
    }, 150);
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) saveRecentSearch(trimmed);
    closeMenus();
    router.push(trimmed ? `/shop?search=${encodeURIComponent(trimmed)}` : "/shop");
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;

    try {
      setIsLoggingOut(true);
      await logout();
      closeMenus();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const isCollectionRoute =
    pathname.startsWith("/mens-wear") ||
    pathname.startsWith("/womens-wear") ||
    pathname.startsWith("/boys-wear") ||
    pathname.startsWith("/girls-wear") ||
    pathname.startsWith("/baby-wear");

  return (
    <header
      className={`sticky top-0 z-50 border-b text-neutral-900 transition-all duration-300 ${
        scrolled
          ? "border-black/10 bg-white/92 shadow-md shadow-black/[0.04] backdrop-blur-xl"
          : "border-black/5 bg-white/95 shadow-sm backdrop-blur-lg"
      }`}
    >
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-2 px-3.5 sm:gap-4 sm:px-8 lg:px-10">
        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-neutral-100 lg:hidden"
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        {/* Brand */}
        <div onClick={closeMenus} className="shrink-0">
          <BrandLogo compact />
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-7 lg:flex">
          {/* 2-Column Shop Mega Menu */}
          <div
            ref={dropdownRef}
            className="relative"
            onMouseEnter={openShopMenu}
            onMouseLeave={scheduleCloseShopMenu}
          >
            <button
              type="button"
              onClick={() => setShopOpen((prev) => !prev)}
              className={`relative flex items-center gap-1.5 py-3 text-sm font-semibold transition hover:text-[#9a8060] ${
                isCollectionRoute ? "text-[#171717]" : ""
              }`}
              aria-expanded={shopOpen}
            >
              Shop
              <ChevronDown
                size={15}
                className={`transition-transform duration-200 ${shopOpen ? "rotate-180" : ""}`}
              />
              {isCollectionRoute && (
                <span className="absolute bottom-1.5 left-0 right-0 h-[2px] rounded-full bg-[#c6a77a]" />
              )}
            </button>

            {shopOpen && (
              <div className="animate-dropdown-in absolute left-0 top-full z-50 mt-1 grid w-[580px] grid-cols-[240px_1fr] overflow-hidden rounded-2xl border border-[#e8e2d8] bg-white shadow-2xl shadow-black/10">
                {/* Left Column: Departments */}
                <div className="border-r border-[#f1ece4] bg-[#faf9f7] p-2.5">
                  {shopCategories.map((category) => {
                    const isHovered = category.key === activeCollectionKey;
                    const isCurrent = pathname.startsWith(category.href);
                    return (
                      <Link
                        key={category.name}
                        href={category.href}
                        onMouseEnter={() => {
                          if (category.key) setActiveCollectionKey(category.key);
                        }}
                        onFocus={() => {
                          if (category.key) setActiveCollectionKey(category.key);
                        }}
                        onClick={closeMenus}
                        className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 transition ${
                          isHovered || isCurrent
                            ? "bg-white text-black shadow-sm"
                            : "text-neutral-700 hover:bg-white/70"
                        }`}
                      >
                        <div>
                          <p className="text-sm font-semibold">{category.name}</p>
                          <p className="mt-0.5 text-[11px] text-neutral-500">
                            {category.description}
                          </p>
                        </div>
                        <ArrowRight
                          size={15}
                          className={`transition-transform ${
                            isHovered ? "translate-x-0.5 text-[#9a8060]" : "text-neutral-400"
                          }`}
                        />
                      </Link>
                    );
                  })}
                </div>

                {/* Right Column: Live Subcategories Preview */}
                <div className="flex flex-col justify-between p-5">
                  <div>
                    <div
                      className={`mb-4 rounded-2xl bg-gradient-to-br ${activeCollection.heroGradientClass} p-4`}
                    >
                      <p className="text-[9px] font-semibold uppercase tracking-[0.26em] text-black/55">
                        {activeCollection.eyebrow}
                      </p>
                      <div className="mt-1 flex items-center justify-between">
                        <p className="font-serif text-2xl italic text-[#201e1b]">
                          {activeCollection.label}
                        </p>
                        <Link
                          href={activeCollection.route}
                          onClick={closeMenus}
                          className="rounded-full bg-white/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#201e1b] backdrop-blur transition hover:bg-white"
                        >
                          View all
                        </Link>
                      </div>
                    </div>

                    <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
                      Subcategories
                    </p>

                    <div className="grid grid-cols-2 gap-1.5">
                      {activeCollection.subcategories.map((sub) => (
                        <Link
                          key={sub.slug}
                          href={`${activeCollection.route}/${sub.slug}`}
                          onClick={closeMenus}
                          className="group flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-neutral-700 transition hover:bg-[#faf9f7] hover:text-black"
                        >
                          <span>{sub.name}</span>
                          <ChevronRight
                            size={13}
                            className="text-neutral-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#9a8060]"
                          />
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 border-t border-neutral-100 pt-3">
                    <Link
                      href="/shop"
                      onClick={closeMenus}
                      className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-xs font-semibold text-[#201e1b] transition hover:text-[#9a8060]"
                    >
                      <Sparkles size={14} className="text-[#c6a77a]" />
                      Explore full ELYVANTRE collection
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          <Link
            href="/fashion"
            className={`relative py-3 text-sm font-medium transition hover:text-[#9a8060] ${
              pathname === "/fashion" ? "font-semibold text-black" : ""
            }`}
          >
            Clothing
            {pathname === "/fashion" && (
              <span className="absolute bottom-1.5 left-0 right-0 h-[2px] rounded-full bg-[#c6a77a]" />
            )}
          </Link>

          <Link
            href="/deals"
            className={`relative py-3 text-sm font-medium transition hover:text-[#9a8060] ${
              pathname === "/deals" ? "font-semibold text-black" : ""
            }`}
          >
            Deals
            {pathname === "/deals" && (
              <span className="absolute bottom-1.5 left-0 right-0 h-[2px] rounded-full bg-[#c6a77a]" />
            )}
          </Link>
        </nav>

        {/* Desktop Live Search */}
        <div ref={searchBoxRef} className="relative hidden lg:block">
          <form
            onSubmit={handleSearchSubmit}
            className="flex w-60 items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-4 py-2.5 transition focus-within:border-[#9a8060] focus-within:bg-white focus-within:shadow-sm xl:w-72"
          >
            <Search size={16} className="shrink-0 text-neutral-500" />
            <input
              type="search"
              name="search"
              value={searchQuery}
              onFocus={() => setSuggestionsOpen(true)}
              onChange={(event) => {
                const value = event.target.value;
                setSearchQuery(value);
                setSuggestionsOpen(true);
                if (value.trim().length < 2) {
                  setSearchResults([]);
                  setSearchLoading(false);
                }
              }}
              placeholder="Search shirts, kurtis, rompers..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400"
              autoComplete="off"
            />
            {searchLoading && (
              <LoaderCircle size={14} className="shrink-0 animate-spin text-muted" />
            )}
          </form>

          {suggestionsOpen && searchQuery.trim().length < 2 && (
            <div className="animate-dropdown-in absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-[#e8e2d8] bg-white p-4 shadow-2xl shadow-black/10 xl:w-96">
              {recentSearches.length > 0 && (
                <div className="mb-4">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                      Recent Searches
                    </p>
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      className="text-[10px] font-semibold text-[#9a8060] hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recentSearches.map((term) => (
                      <Link
                        key={term}
                        href={`/shop?search=${encodeURIComponent(term)}`}
                        onClick={() => {
                          saveRecentSearch(term);
                          closeMenus();
                        }}
                        className="rounded-full border border-[#e7e1d7] bg-[#faf9f7] px-3 py-1 text-xs font-medium text-[#201e1b] transition hover:border-[#9a8060]"
                      >
                        {term}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                Trending Now
              </p>
              <div className="flex flex-wrap gap-1.5">
                {TRENDING_SEARCHES.map((term) => (
                  <Link
                    key={term}
                    href={`/shop?search=${encodeURIComponent(term)}`}
                    onClick={() => {
                      saveRecentSearch(term);
                      closeMenus();
                    }}
                    className="rounded-full border border-[#dfd8cc] bg-white px-3 py-1 text-xs font-semibold text-[#171717] transition hover:border-black hover:bg-[#171717] hover:text-white"
                  >
                    {term}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {suggestionsOpen && searchQuery.trim().length >= 2 && (
            <div className="animate-dropdown-in absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-[#e8e2d8] bg-white p-2 shadow-2xl shadow-black/10 xl:w-96">
              {matchingShortcuts.length > 0 && (
                <div className="mb-2 border-b border-neutral-100 pb-2">
                  <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                    Categories
                  </p>
                  {matchingShortcuts.map((shortcut) => (
                    <Link
                      key={shortcut.href}
                      href={shortcut.href}
                      onClick={closeMenus}
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-neutral-700 transition hover:bg-[#faf9f7] hover:text-black"
                    >
                      <span>{shortcut.label}</span>
                      <ArrowRight size={13} className="text-[#9a8060]" />
                    </Link>
                  ))}
                </div>
              )}

              {searchResults.length > 0 ? (
                <div className="space-y-1">
                  <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                    Products
                  </p>
                  {searchResults.map((product) => (
                    <Link
                      key={product.id}
                      href={`/products/${product.slug}`}
                      onClick={closeMenus}
                      className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-[#faf9f7]"
                    >
                      <img
                        src={resolveProductImageUrl(product.imageUrl)}
                        alt={product.name}
                        className="h-12 w-10 shrink-0 rounded-lg bg-secondary object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-neutral-900">
                          {product.name}
                        </p>
                        <p className="text-[11px] text-muted">{product.brand}</p>
                      </div>
                      <span className="shrink-0 text-xs font-semibold text-neutral-900">
                        ₹{product.price.toLocaleString("en-IN")}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                !searchLoading && (
                  <p className="px-3 py-4 text-center text-xs text-muted">
                    No quick matches for “{searchQuery.trim()}”.
                  </p>
                )
              )}

              <Link
                href={`/shop?search=${encodeURIComponent(searchQuery.trim())}`}
                onClick={closeMenus}
                className="mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-[#faf9f7] px-3 py-2.5 text-xs font-semibold text-[#201e1b] transition hover:bg-black hover:text-white"
              >
                View all results <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </div>

        {/* Right Actions (Consistent 40x40 Circular Hit Targets) */}
        <div className="flex shrink-0 items-center gap-1">
          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-neutral-100 lg:hidden"
            aria-label="Search products"
            aria-expanded={searchOpen}
          >
            <Search size={20} />
          </button>

          {/* Wishlist (Fixed matching circular hover & badge alignment) */}
          <Link
            href="/wishlist"
            aria-label={`Wishlist, ${wishlistCount} items`}
            className="relative flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-neutral-100"
          >
            <Heart size={20} />
            {wishlistCount > 0 && (
              <span
                key={`wl-${wishlistCount}`}
                className="animate-badge-bounce absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-sm"
              >
                {wishlistCount > 99 ? "99+" : wishlistCount}
              </span>
            )}
          </Link>

          {/* Account */}
          {isLoading ? (
            <div className="hidden h-10 w-10 items-center justify-center sm:flex">
              <div className="h-5 w-5 animate-pulse rounded-full bg-neutral-200" />
            </div>
          ) : isAuthenticated && user ? (
            <Link
              href="/account"
              className="hidden h-10 items-center gap-2 rounded-full px-3 text-sm font-medium transition hover:bg-neutral-100 sm:flex"
              aria-label="My account"
            >
              <User size={19} />
              <span className="max-w-24 truncate">{user.firstName}</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden h-10 items-center gap-2 rounded-full px-3 text-sm font-medium transition hover:bg-neutral-100 sm:flex"
            >
              <User size={19} />
              Login
            </Link>
          )}

          {/* Cart (Opens Slide-Over Mini-Cart Drawer) */}
          <button
            type="button"
            onClick={openCartDrawer}
            className="relative flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-neutral-100"
            aria-label="Open shopping bag"
          >
            <ShoppingBag size={20} />
            {itemCount > 0 && (
              <span
                key={`cart-${itemCount}`}
                className="animate-badge-bounce absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-[10px] font-bold text-white shadow-sm"
              >
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Search */}
      {searchOpen && (
        <div className="animate-dropdown-in border-t border-neutral-100 bg-white px-5 py-4 lg:hidden">
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-3 rounded-full border border-neutral-200 bg-neutral-50 px-4 py-3 focus-within:border-[#9a8060]"
          >
            <Search size={18} className="text-neutral-500" />
            <input
              autoFocus
              type="search"
              name="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search your favourite products..."
              className="w-full bg-transparent text-sm outline-none"
            />
            <button type="submit" className="text-sm font-semibold">
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation with Expandable Subcategory Accordion */}
      {menuOpen && (
        <div className="animate-dropdown-in max-h-[calc(100dvh-76px)] overflow-y-auto overscroll-contain border-t border-neutral-100 bg-white px-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-5 shadow-xl lg:hidden">
          <nav className="flex flex-col gap-1">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
              Explore ELYVANTRE
            </p>

            {shopCategories.map((category) => {
              const colKey = category.key;
              const isExpanded = colKey !== undefined && expandedMobileKey === colKey;

              if (!colKey) {
                return (
                  <Link
                    key={category.name}
                    href={category.href}
                    onClick={closeMenus}
                    className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition hover:bg-neutral-50"
                  >
                    {category.name}
                    <ArrowRight size={16} className="text-neutral-400" />
                  </Link>
                );
              }

              const col = COLLECTIONS[colKey];
              return (
                <div key={category.name} className="rounded-xl">
                  <div className="flex items-center justify-between rounded-xl hover:bg-neutral-50">
                    <Link
                      href={category.href}
                      onClick={closeMenus}
                      className="flex-1 px-3 py-3 text-sm font-semibold"
                    >
                      {category.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMobileKey((prev) => (prev === colKey ? null : colKey))
                      }
                      aria-label={`Toggle ${category.name} subcategories`}
                      aria-expanded={isExpanded}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100"
                    >
                      <ChevronDown
                        size={16}
                        className={`transition-transform duration-200 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="mb-2 ml-3 grid grid-cols-2 gap-1 border-l-2 border-[#e9dfd0] pl-3">
                      {col.subcategories.map((sub) => (
                        <Link
                          key={sub.slug}
                          href={`${col.route}/${sub.slug}`}
                          onClick={closeMenus}
                          className="rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-600 transition hover:bg-[#faf9f7] hover:text-black"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            <Link
              href="/wishlist"
              onClick={closeMenus}
              className="mt-1 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-neutral-50"
            >
              <Heart size={18} />
              Wishlist
              {wishlistCount > 0 && (
                <span className="ml-auto rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <div className="my-3 border-t border-neutral-100" />

            {!isLoading && (
              <>
                {isAuthenticated && user ? (
                  <>
                    <Link
                      href="/account"
                      onClick={closeMenus}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-neutral-50"
                    >
                      <User size={18} />
                      {user.firstName} {user.lastName}
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={isLoggingOut}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <LogOut size={18} />
                      {isLoggingOut ? "Signing out..." : "Logout"}
                    </button>
                  </>
                ) : (
                  <Link
                    href="/login"
                    onClick={closeMenus}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-neutral-50"
                  >
                    <User size={18} />
                    Login / Sign Up
                  </Link>
                )}
              </>
            )}
          </nav>
        </div>
      )}
      {/* Gold Scroll Progress Hairline Bar */}
      <ScrollProgressBar />
    </header>
  );
}
