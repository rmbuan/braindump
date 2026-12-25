"use client";

import { trpc } from "@/lib/trpc/react";
import { useEffect, useState } from "react";
import { LinkCard } from "@/components/link-card";
import { Input } from "@/components/ui/input";
import { Search, Loader2 } from "lucide-react";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // Search once typing pauses.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data, isLoading, isFetching } = trpc.links.list.useQuery(
    { search: debouncedQuery, page: 1, limit: 20 },
    { enabled: debouncedQuery.length > 0 }
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Search</h1>
        <p className="text-muted-foreground">
          Search across all your saved links
        </p>
      </div>

      <div className="relative max-w-2xl">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by title, URL, or content..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      {isFetching && (
        <div className="flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {debouncedQuery.length > 0 && !isLoading && (
        <div>
          <p className="text-sm text-muted-foreground mb-4">
            {data?.total ?? 0} results for &quot;{debouncedQuery}&quot;
          </p>
          {data?.links && data.links.length > 0 ? (
            <div className="space-y-3">
              {data.links.map((link) => (
                <LinkCard key={link.id} link={link} compact />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-8">
              No results found
            </p>
          )}
        </div>
      )}
    </div>
  );
}
