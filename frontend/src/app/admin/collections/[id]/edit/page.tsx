"use client";

import { useParams } from "next/navigation";
import CollectionFormPage from "@/components/admin/collections/CollectionFormPage";

export default function EditCollectionPage() {
  const params = useParams<{ id: string }>();

  return <CollectionFormPage mode="edit" collectionId={params.id} />;
}
