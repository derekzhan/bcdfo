import { isAccountId } from "../../../account";
import { copyPrefix } from "../../../catch-storage";
import { normalizeOwner } from "../../../log-sync";
import { currentUser } from "../../../supabase/server";

export const dynamic = "force-dynamic";

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || !isAccountId(user.id)) return json({ error: "unauthorized" }, 401);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad-code" }, 400);
  }
  const code = normalizeOwner(typeof body === "object" && body && "code" in body ? String((body as { code: unknown }).code) : "");
  if (!code) return json({ error: "bad-code" }, 400);
  const copied = await copyPrefix(code, user.id);
  if (!copied) return json({ error: "unavailable" }, 503);
  return json({ id: user.id });
}
