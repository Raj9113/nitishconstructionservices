import { createBrowserClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let browserClient: SupabaseClient | null = null;
let serverAnonClient: SupabaseClient | null = null;

/**
 * Returns a cookie-backed @supabase/ssr browser client in the browser
 * (automatically sending the authenticated user's session JWT on all RLS queries),
 * or a stateless client in non-browser contexts, or null when env vars are missing.
 */
export function getSupabase(): SupabaseClient | null {
  if (!url || !key) return null;
  if (typeof window !== "undefined") {
    if (!browserClient) {
      browserClient = createBrowserClient(url, key);
    }
    return browserClient;
  }
  if (!serverAnonClient) {
    serverAnonClient = createClient(url, key, { auth: { persistSession: false } });
  }
  return serverAnonClient;
}

export type Enquiry = {
  name: string;
  phone: string;
  email?: string;
  service?: string;
  location?: string;
  message?: string;
};
