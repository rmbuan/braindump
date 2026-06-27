import { auth } from "@/lib/auth";
import Link from "next/link";
import { Brain, Plus, Search, Network, Folder, ArrowRight } from "lucide-react";

export default async function HomePage() {
  const session = await auth();

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] text-center px-4">
      <div className="mb-8">
        <Brain className="h-16 w-16 text-primary mx-auto mb-4" />
        <h1 className="text-4xl font-bold tracking-tight mb-2">
          Your knowledge, visualized
        </h1>
        <p className="text-lg text-muted-foreground max-w-md">
          Dump links, auto-extract metadata, and connect them in an interactive knowledge graph.
        </p>
      </div>

      {!session ? (
        <div className="flex gap-4">
          <Link
            href="/api/auth/signin"
            className="inline-flex items-center justify-center rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors"
          >
            Get Started
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full max-w-3xl mt-8">
          <Link
            href="/links"
            className="flex flex-col items-center gap-3 rounded-xl border border-border/50 bg-card p-6 hover:border-primary/50 transition-colors group"
          >
            <Plus className="h-8 w-8 text-muted-foreground group-hover:text-primary transition-colors" />
            <span className="font-medium">Save Links</span>
            <span className="text-xs text-muted-foreground">Paste a URL to get started</span>
          </Link>
          <Link
            href="/graph"
            className="flex flex-col items-center gap-3 rounded-xl border border-border/50 bg-card p-6 hover:border-primary/50 transition-colors group"
          >
            <Network className="h-8 w-8 text-muted-foreground group-hover:text-primary transition-colors" />
            <span className="font-medium">Knowledge Graph</span>
            <span className="text-xs text-muted-foreground">Visualize your connections</span>
          </Link>
          <Link
            href="/search"
            className="flex flex-col items-center gap-3 rounded-xl border border-border/50 bg-card p-6 hover:border-primary/50 transition-colors group"
          >
            <Search className="h-8 w-8 text-muted-foreground group-hover:text-primary transition-colors" />
            <span className="font-medium">Search</span>
            <span className="text-xs text-muted-foreground">Find anything instantly</span>
          </Link>
          <Link
            href="/collections"
            className="flex flex-col items-center gap-3 rounded-xl border border-border/50 bg-card p-6 hover:border-primary/50 transition-colors group"
          >
            <Folder className="h-8 w-8 text-muted-foreground group-hover:text-primary transition-colors" />
            <span className="font-medium">Collections</span>
            <span className="text-xs text-muted-foreground">Organize your library</span>
          </Link>
        </div>
      )}
    </div>
  );
}
