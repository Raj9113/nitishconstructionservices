import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAllowedAdminEmail } from "@/lib/ncs/auth";

export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user || !user.email) {
      return NextResponse.json(
        { authorized: false, error: "Invalid credentials" },
        { status: 401 }
      );
    }

    if (!isAllowedAdminEmail(user.email)) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { authorized: false, error: "Invalid credentials" },
        { status: 403 }
      );
    }

    return NextResponse.json({ authorized: true });
  } catch {
    return NextResponse.json(
      { authorized: false, error: "Invalid credentials" },
      { status: 401 }
    );
  }
}
