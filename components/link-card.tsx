"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useTRPC } from "@trpc/react-query";
import { ExternalLink, Tag, Plus, X, Loader2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

interface LinkCardProps {
  link: {
    id: string;
    url: string;
    title?: string | null;
    description?: string | null;
    faviconUrl?: string | null;
    ogImageUrl?: string | null;
    domain?: string | null;
    tags: { tag: { name: string } }[];
    _count?: { backlinksTo: number; backlinksFrom: number };
  };
  compact?: boolean;
}

export function LinkCard({ link, compact }: LinkCardProps) {
  const trpc = useTRPC();
  const [addingTag, setAddingTag] = useState(false);
  const [newTag, setNewTag] = useState("");

  const addTagMutation = trpc.links.addTag.useMutation({
    onSuccess: () => {
      toast.success("Tag added");
      setAddingTag(false);
      setNewTag("");
    },
    onError: () => toast.error("Failed to add tag"),
  });

  const deleteMutation = trpc.links.delete.useMutation({
    onSuccess: () => toast.success("Link deleted"),
    onError: () => toast.error("Failed to delete"),
  });

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTag.trim()) return;
    addTagMutation.mutate({ linkId: link.id, tagName: newTag.trim() });
  };

  return (
    <Card className="overflow-hidden hover:border-primary/50 transition-colors group">
      {link.ogImageUrl && !compact && (
        <div className="h-32 bg-muted relative">
          <img
            src={link.ogImageUrl}
            alt=""
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        </div>
      )}

      <CardHeader className={`${compact ? "py-3 px-4" : "pb-3"} ${!compact && link.ogImageUrl ? "pt-0" : ""}`}>
        <div className="flex items-start gap-2">
          {link.faviconUrl && (
            <img
              src={link.faviconUrl}
              alt=""
              className="w-4 h-4 mt-1 flex-shrink-0"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          )}
          <CardTitle className="text-sm line-clamp-2">
            <Link
              href={`/links/${link.id}`}
              className="hover:text-primary transition-colors"
            >
              {link.title || link.url}
            </Link>
          </CardTitle>
        </div>
      </CardHeader>

      <CardContent className={`${compact ? "px-4 pb-3" : "pb-4"} ${!compact && link.ogImageUrl ? "pt-0" : ""}`}>
        {!compact && link.description && (
          <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
            {link.description}
          </p>
        )}

        <div className="flex flex-wrap gap-1 mb-3">
          {link.tags.map(({ tag }) => (
            <span
              key={tag.name}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-xs text-secondary-foreground"
            >
              <Tag className="h-3 w-3" />
              {tag.name}
              <Button
                variant="ghost"
                size="icon"
                className="h-3 w-3 p-0 hover:bg-transparent"
                onClick={() => {
                  // TODO: remove tag
                }}
              >
                <X className="h-2 w-2" />
              </Button>
            </span>
          ))}

          {addingTag ? (
            <form onSubmit={handleAddTag} className="inline-flex items-center gap-1">
              <Input
                autoFocus
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                placeholder="tag"
                className="h-6 w-20 px-1.5 text-xs"
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 p-0"
                type="submit"
                disabled={addTagMutation.isPending}
              >
                {addTagMutation.isPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Plus className="h-3 w-3" />
                )}
              </Button>
            </form>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 p-0"
              onClick={() => setAddingTag(true)}
            >
              <Plus className="h-3 w-3" />
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">{link.domain}</span>
          <div className="flex gap-2">
            {link._count?.backlinksTo ? (
              <span className="text-xs text-muted-foreground">
                {link._count.backlinksTo} backlinks
              </span>
            ) : null}
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={() => window.open(link.url, "_blank")}
            >
              <ExternalLink className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
              onClick={() => deleteMutation.mutate(link.id)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <X className="h-3 w-3" />
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
