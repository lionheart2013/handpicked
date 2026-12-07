import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import authConfig from "./auth.config";
import { dashboardFor } from "@/lib/validators";

const { auth } = NextAuth(authConfig); // edge-safe instance: reads the JWT only

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const user = req.auth?.user;
  const go = (path: string) => NextResponse.redirect(new URL(path, req.nextUrl));

  const isGuestPage = pathname === "/login" || pathname === "/signup";
  const isProtected =
    pathname.startsWith("/candidate") || pathname.startsWith("/employer") || pathname.startsWith("/onboarding");

  if (!user) return isProtected ? go(`/login?callbackUrl=${encodeURIComponent(pathname)}`) : undefined;

  // Signed in, but hasn't picked Candidate/Employer yet (Google/Facebook first login)
  if (!user.role) return pathname.startsWith("/onboarding") ? undefined : isProtected || isGuestPage ? go("/onboarding/role") : undefined;

  if (isGuestPage || pathname.startsWith("/onboarding")) return go(dashboardFor(user.role));
  if (pathname.startsWith("/candidate") && user.role !== "CANDIDATE") return go(dashboardFor(user.role));
  if (pathname.startsWith("/employer") && user.role !== "EMPLOYER") return go(dashboardFor(user.role));
});

export const config = { matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"] };
