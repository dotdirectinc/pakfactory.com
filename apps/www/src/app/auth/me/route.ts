import { NextResponse } from "next/server";
import { customerApi, type CustomerMe } from "@/lib/customer-api/client";
import { readSession } from "@/lib/customer-api/session";

/**
 * Display-only account for the site header (`useNavAccount`). Authorizes nothing: the
 * account pages check `/customer/me` themselves. An expired token reads as signed out
 * here; the next account page visit refreshes it.
 */
export async function GET() {
  const session = await readSession();
  if (!session?.accessToken || session.expired) return NextResponse.json({ signedIn: false }, { headers: noStore });
  try {
    const me = await customerApi<CustomerMe>("GET", "/customer/me", { accessToken: session.accessToken });
    const email = me.user?.email ?? "";
    return NextResponse.json(
      { signedIn: true, displayName: me.profile?.fullName || email, email },
      { headers: noStore },
    );
  } catch {
    return NextResponse.json({ signedIn: false }, { headers: noStore });
  }
}

const noStore = { "Cache-Control": "private, no-store" };
