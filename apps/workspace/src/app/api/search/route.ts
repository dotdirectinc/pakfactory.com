import { NextResponse } from "next/server";
import { listRequests } from "@/lib/api/requests";
import { getCurrentViewer } from "@/lib/auth/session";
import { runWorkspaceSearch } from "@/lib/search/run-search";
import { isWorkspaceSearchScope } from "@/lib/search/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  await getCurrentViewer();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const query =
    typeof body === "object" &&
    body !== null &&
    "query" in body &&
    typeof (body as { query: unknown }).query === "string"
      ? (body as { query: string }).query
      : "";

  const scopeRaw =
    typeof body === "object" &&
    body !== null &&
    "scope" in body &&
    typeof (body as { scope: unknown }).scope === "string"
      ? (body as { scope: string }).scope
      : "all";

  if (!isWorkspaceSearchScope(scopeRaw)) {
    return NextResponse.json({ error: "invalid_scope" }, { status: 400 });
  }

  const requests = await listRequests();
  const result = runWorkspaceSearch({ query, scope: scopeRaw, requests });

  return NextResponse.json(result);
}
