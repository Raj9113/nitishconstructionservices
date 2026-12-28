import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function isEmailAllowed(email: string | null | undefined): boolean {
  if (!email) return false;
  const raw = process.env.ADMIN_EMAILS ?? "";
  const allowed = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (allowed.length === 0) return false;
  return allowed.includes(email.trim().toLowerCase());
}

function copyCookies(source: NextResponse, target: NextResponse) {
  for (const cookie of source.cookies.getAll()) {
    target.cookies.set(cookie);
  }
  return target;
}

/**
 * Core @supabase/ssr request guard used by Next.js 16 Proxy (`src/proxy.ts`).
 * - Protects `/dashboard` (+ subpaths) and `/api/ncs/*`: unauthenticated or non-allowlisted
 *   requests receive a generic 404 (never redirecting to `/ncs-vault-login`).
 * - Redirects authenticated allowlisted admins away from `/ncs-vault-login` to `/dashboard`.
 * - Signs out any logged-in user whose email is not in `ADMIN_EMAILS`.
 */
export async function handleAuthGuard(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const normalizedPath =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;

  const isDashboardRoute =
    normalizedPath === "/dashboard" || normalizedPath.startsWith("/dashboard/");
  const isProtectedApiRoute =
    normalizedPath.startsWith("/api/ncs") ||
    normalizedPath.startsWith("/api/dashboard");
  const isLoginRoute = normalizedPath === "/ncs-vault-login";

  if (!isDashboardRoute && !isProtectedApiRoute && !isLoginRoute) {
    return NextResponse.next();
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    if (isProtectedApiRoute) {
      return new NextResponse("Not Found", { status: 404 });
    }
    if (isDashboardRoute) {
      return NextResponse.rewrite(new URL("/__ncs_404__", request.url), {
        status: 404,
      });
    }
    supabaseResponse.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthorizedAdmin = Boolean(user?.email && isEmailAllowed(user.email));

  // If signed in with an email NOT in ADMIN_EMAILS, force immediate sign-out
  if (user && !isAuthorizedAdmin) {
    await supabase.auth.signOut();
  }

  if (isDashboardRoute) {
    if (!isAuthorizedAdmin) {
      // Rewrite to an unmatched route with HTTP 404 so strangers see a generic 404
      // and never discover /ncs-vault-login.
      const notFoundRes = NextResponse.rewrite(
        new URL("/__ncs_404__", request.url),
        { status: 404 }
      );
      notFoundRes.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      return copyCookies(supabaseResponse, notFoundRes);
    }
    supabaseResponse.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return supabaseResponse;
  }

  if (isProtectedApiRoute) {
    if (!isAuthorizedAdmin) {
      const api404 = NextResponse.json({ error: "Not Found" }, { status: 404 });
      return copyCookies(supabaseResponse, api404);
    }
    return supabaseResponse;
  }

  if (isLoginRoute) {
    if (isAuthorizedAdmin) {
      const redirectRes = NextResponse.redirect(new URL("/dashboard", request.url));
      redirectRes.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      return copyCookies(supabaseResponse, redirectRes);
    }
    supabaseResponse.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return supabaseResponse;
  }

  return supabaseResponse;
}
