import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const protectedPaths = ["/links", "/graph", "/search", "/collections"];

// Only sends signed-out visitors to the login page. Every API procedure checks the login itself.
export default auth((request) => {
  const path = request.nextUrl.pathname;

  if (protectedPaths.some((p) => path.startsWith(p)) && !request.auth) {
    return NextResponse.redirect(new URL("/api/auth/signin", request.url));
  }

  return NextResponse.next();
});

export const config = {
  // Sessions are stored in the database, and Prisma needs Node.js rather than the edge runtime.
  runtime: "nodejs",
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
