import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Geist, Geist_Mono } from "next/font/google";

import AnnouncementBar from "@/components/layout/AnnouncementBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import MiniCartDrawer from "@/components/layout/MiniCartDrawer";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import BackToTop from "@/components/common/BackToTop";
import RouteProgressBar from "@/components/common/RouteProgressBar";
import BrandSplashLoader from "@/components/common/BrandSplashLoader";
import GlobalCartToast from "@/components/common/GlobalCartToast";
import WhatsAppFloat from "@/components/common/WhatsAppFloat";

import { WishlistProvider } from "@/context/WishlistContext";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://elyvantre-in.vercel.app"
  ),
  applicationName: "ELYVANTRE",
  title: {
    default: "ELYVANTRE | Fashion for Every Day",
    template: "%s | ELYVANTRE",
  },
  description:
    "Explore everyday fashion for men, women, boys, girls and little ones at ELYVANTRE.",
  keywords: [
    "ELYVANTRE",
    "fashion",
    "mens wear",
    "womens wear",
    "boys wear",
    "girls wear",
    "baby wear",
    "online clothing",
  ],
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: ["/icon.svg"],
  },
  openGraph: {
    type: "website",
    siteName: "ELYVANTRE",
    title: "ELYVANTRE | Fashion for Every Day",
    description:
      "Discover clothing for men, women, boys, girls and little ones.",
  },
  twitter: {
    card: "summary_large_image",
    title: "ELYVANTRE | Fashion for Every Day",
    description:
      "Discover clothing for men, women, boys, girls and little ones.",
  },
};

export const viewport: Viewport = {
  themeColor: "#171717",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-IN"
      className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <BrandSplashLoader />
              <RouteProgressBar />
              <AnnouncementBar />
              <Navbar />
              <div className="flex-1">{children}</div>
              <Footer />
              <MiniCartDrawer />
              <GlobalCartToast />
              <WhatsAppFloat />
              <BackToTop />
              <MobileBottomNav />
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
