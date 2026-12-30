import type { Metadata } from "next";

import CollectionPageView, {
  type CollectionSearchParams,
} from "@/features/collections/CollectionPageView";
import { COLLECTIONS } from "@/features/collections/collectionConfig";

export const metadata: Metadata = {
  title: COLLECTIONS.men.metaTitle,
  description: COLLECTIONS.men.metaDescription,
};

type PageProps = {
  searchParams: Promise<CollectionSearchParams>;
};

export default async function MensWearPage({ searchParams }: PageProps) {
  return (
    <CollectionPageView
      collectionKey="men"
      searchParams={await searchParams}
    />
  );
}
