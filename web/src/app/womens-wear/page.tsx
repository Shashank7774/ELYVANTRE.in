import type { Metadata } from "next";

import CollectionPageView, {
  type CollectionSearchParams,
} from "@/features/collections/CollectionPageView";
import { COLLECTIONS } from "@/features/collections/collectionConfig";

export const metadata: Metadata = {
  title: COLLECTIONS.women.metaTitle,
  description: COLLECTIONS.women.metaDescription,
};

type PageProps = {
  searchParams: Promise<CollectionSearchParams>;
};

export default async function WomensWearPage({ searchParams }: PageProps) {
  return (
    <CollectionPageView
      collectionKey="women"
      searchParams={await searchParams}
    />
  );
}
