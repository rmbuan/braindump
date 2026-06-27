"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FolderOpen, Users, Eye } from "lucide-react";
import Link from "next/link";

interface CollectionCardProps {
  collection: {
    id: string;
    name: string;
    description?: string | null;
    isPublic: boolean;
    _count: { links: number };
  };
}

export function CollectionCard({ collection }: CollectionCardProps) {
  return (
    <Card className="hover:border-primary/50 transition-colors group">
      <CardHeader>
        <div className="flex items-start justify-between">
          <CardTitle className="text-lg">{collection.name}</CardTitle>
          <div className="flex gap-1">
            {collection.isPublic && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-xs text-primary">
                <Eye className="h-3 w-3" />
                Public
              </span>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {collection.description && (
          <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
            {collection.description}
          </p>
        )}
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground flex items-center gap-1">
            <FolderOpen className="h-4 w-4" />
            {collection._count.links} links
          </span>
          <Link href={`/collections/${collection.id}`}>
            <Button variant="ghost" size="sm">
              View <span className="ml-1">→</span>
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
