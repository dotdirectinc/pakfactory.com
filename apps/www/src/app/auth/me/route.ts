import { NextResponse } from "next/server";
import { loadSignedInMe } from "@/lib/auth/shared-session";

/**
 * Display-only account for the site header (`useNavAccount`). Authorizes nothing: the
 * account pages check `/customer/me` themselves. An expired token reads as signed out
 * here. A live website session or the shared workspace cookie both count (ADR-030).
 */
export async function GET() {
  const me = await loadSignedInMe();
  if (!me) return NextResponse.json({ signedIn: false }, { headers: noStore });
  const email = me.user?.email ?? "";
  return NextResponse.json(
    { signedIn: true, displayName: me.profile?.fullName || email, email },
    { headers: noStore },
  );
}

const noStore = { "Cache-Control": "private, no-store" };
