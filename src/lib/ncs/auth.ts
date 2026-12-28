import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Parses comma-separated ADMIN_EMAILS from server environment.
 * Fail-closed: if ADMIN_EMAILS is unset or empty, no email is allowed.
 */
export function getAllowedAdminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS ?? "";
  const emails = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.length > 0);
  return new Set(emails);
}

export function isAllowedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const allowlist = getAllowedAdminEmails();
  if (allowlist.size === 0) return false;
  return allowlist.has(email.trim().toLowerCase());
}

/**
 * Verifies the current SSR session cookie against Supabase Auth + ADMIN_EMAILS.
 * If a user is signed in with an unauthorized email, signs them out.
 */
export async function getAuthenticatedAdmin(): Promise<{
  email: string;
  id: string;
} | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user || !user.email) {
      return null;
    }

    if (!isAllowedAdminEmail(user.email)) {
      await supabase.auth.signOut();
      return null;
    }

    return { email: user.email, id: user.id };
  } catch {
    return null;
  }
}
