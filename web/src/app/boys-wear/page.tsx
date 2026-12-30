import type { Metadata } from "next";

import CollectionPageView, {
  type CollectionSearchParams,
} from "@/features/collections/CollectionPageView";
import { COLLECTIONS } from "@/features/collections/collectionConfig";

export const metadata: Metadata = {
  title: COLLECTIONS.boys.metaTitle,
  description: COLLECTIONS.boys.metaDescription,
};

type PageProps = {
  searchParams: Promise<CollectionSearchParams>;
};

export default async function BoysWearPage({ searchParams }: PageProps) {
  return (
    <CollectionPageView
      collectionKey="boys"
      searchParams={await searchParams}
    />
  );
}
