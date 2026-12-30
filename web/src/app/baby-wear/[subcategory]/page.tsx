import type { Metadata } from "next";

import CollectionPageView, {
  buildSubcategoryMetadata,
  type CollectionSearchParams,
} from "@/features/collections/CollectionPageView";

type PageProps = {
  params: Promise<{ subcategory: string }>;
  searchParams: Promise<CollectionSearchParams>;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ subcategory: string }>;
}): Promise<Metadata> {
  const { subcategory } = await params;
  return buildSubcategoryMetadata("baby", subcategory);
}

export default async function BabyWearSubcategoryPage({
  params,
  searchParams,
}: PageProps) {
  const [{ subcategory }, query] = await Promise.all([params, searchParams]);
  return (
    <CollectionPageView
      collectionKey="baby"
      subcategorySlug={subcategory}
      searchParams={query}
    />
  );
}
