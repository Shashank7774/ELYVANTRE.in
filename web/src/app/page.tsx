import HeroSection from "@/features/home/HeroSection";
import CategorySection from "@/features/home/CategorySection";
import FeaturedProducts from "@/features/products/FeaturedProducts";
import LookbookSection from "@/features/home/LookbookSection";
import DealsSection from "@/features/home/DealsSection";

export default function Home() {
  return (
    <main>
      <HeroSection />
      <CategorySection />
      <FeaturedProducts />
      <LookbookSection />
      <DealsSection />
    </main>
  );
}