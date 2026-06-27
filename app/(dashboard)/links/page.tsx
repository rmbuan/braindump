"use client";

import { useTRPC } from "@trpc/react-query";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LinkCard } from "@/components/link-card";
import { LinkCreate } from "@/components/link-create";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, Search, Loader2 } from "lucide-react";

export default function LinksPage() {
  const trpc = useTRPC();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const { data, isLoading } = trpc.links.list.useQuery(
    { search: debouncedSearch, page: 1, limit: 20 },
    { enabled: !!debouncedSearch || true }
  );

  const links = data?.links || [];

  setTimeout(() => {
    if (search !== debouncedSearch) {
      const timer = setTimeout(() => setDebouncedSearch(search), 300);
      return () => clearTimeout(timer);
    }
  }, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Links</h1>
          <p className="text-muted-foreground">
            {data?.total ?? 0} links saved
          </p>
        </div>
        <LinkCreate onCreated={() => router.refresh()} />
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search links..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : links.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-border rounded-xl">
          <p className="text-muted-foreground mb-4">No links yet</p>
          <LinkCreate onCreated={() => router.refresh()} />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {links.map((link) => (
            <LinkCard key={link.id} link={link} />
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((page) => (
            <Button
              key={page}
              variant={page === 1 ? "default" : "outline"}
              size="sm"
              onClick={() => router.push(`/links?page=${page}`)}
            >
              {page}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
