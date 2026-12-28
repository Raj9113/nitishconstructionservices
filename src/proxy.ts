import type { NextRequest } from "next/server";
import { handleAuthGuard } from "@/lib/supabase/middleware";

// Next.js 16 server-side Proxy (replaces deprecated middleware.ts convention)
export async function proxy(request: NextRequest) {
  return handleAuthGuard(request);
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/ncs-vault-login",
    "/ncs-vault-login/:path*",
    "/api/:path*",
  ],
};
