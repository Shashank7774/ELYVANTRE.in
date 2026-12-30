import type { Metadata } from "next";

import CollectionPageView, {
  type CollectionSearchParams,
} from "@/features/collections/CollectionPageView";
import { COLLECTIONS } from "@/features/collections/collectionConfig";

export const metadata: Metadata = {
  title: COLLECTIONS.baby.metaTitle,
  description: COLLECTIONS.baby.metaDescription,
};

type PageProps = {
  searchParams: Promise<CollectionSearchParams>;
};

export default async function BabyWearPage({ searchParams }: PageProps) {
  return (
    <CollectionPageView
      collectionKey="baby"
      searchParams={await searchParams}
    />
  );
}
