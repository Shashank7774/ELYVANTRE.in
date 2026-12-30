import type { Metadata } from "next";

import CollectionPageView, {
  type CollectionSearchParams,
} from "@/features/collections/CollectionPageView";
import { COLLECTIONS } from "@/features/collections/collectionConfig";

export const metadata: Metadata = {
  title: COLLECTIONS.girls.metaTitle,
  description: COLLECTIONS.girls.metaDescription,
};

type PageProps = {
  searchParams: Promise<CollectionSearchParams>;
};

export default async function GirlsWearPage({ searchParams }: PageProps) {
  return (
    <CollectionPageView
      collectionKey="girls"
      searchParams={await searchParams}
    />
  );
}
