import Link from "next/link";
import { auth } from "@/lib/auth";
import { SignInButton } from "@/components/sign-in-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Brain } from "lucide-react";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/40 bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="flex h-14 items-center px-4 md:px-6 max-w-7xl mx-auto">
          <Link href="/" className="flex items-center gap-2 font-semibold text-lg">
            <Brain className="h-5 w-5 text-primary" />
            <span>Braindump</span>
          </Link>

          <nav className="ml-6 hidden md:flex items-center gap-6 text-sm">
            <Link href="/links" className="text-muted-foreground hover:text-foreground transition-colors">
              Links
            </Link>
            <Link href="/graph" className="text-muted-foreground hover:text-foreground transition-colors">
              Graph
            </Link>
            <Link href="/search" className="text-muted-foreground hover:text-foreground transition-colors">
              Search
            </Link>
            <Link href="/collections" className="text-muted-foreground hover:text-foreground transition-colors">
              Collections
            </Link>
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
            {session?.user ? (
              <Link href="/api/auth/signout">
                <span className="text-sm text-muted-foreground hover:text-foreground">
                  Sign out
                </span>
              </Link>
            ) : (
              <SignInButton />
            )}
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-6">
        {children}
      </main>
    </div>
  );
}
