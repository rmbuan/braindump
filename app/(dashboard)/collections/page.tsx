"use client";

import { useTRPC } from "@trpc/react-query";
import { CollectionCard } from "@/components/collection-card";
import { CollectionCreate } from "@/components/collection-create";
import { Folder } from "lucide-react";

export default function CollectionsPage() {
  const trpc = useTRPC();

  const { data: collections, isLoading } = trpc.collections.list.useQuery();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Collections</h1>
          <p className="text-muted-foreground">
            Organize your links into collections
          </p>
        </div>
        <CollectionCreate />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Folder className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : collections && collections.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {collections.map((col) => (
            <CollectionCard key={col.id} collection={col} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 border border-dashed border-border rounded-xl">
          <Folder className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground mb-4">No collections yet</p>
          <CollectionCreate />
        </div>
      )}
    </div>
  );
}
