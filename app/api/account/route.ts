import { isAccountId } from "../../account";
import { deleteAuthUser, deletePrefix } from "../../catch-storage";
import { currentUser } from "../../supabase/server";

export const dynamic = "force-dynamic";

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

export async function DELETE() {
  const user = await currentUser();
  if (!user || !isAccountId(user.id)) return json({ error: "unauthorized" }, 401);
  const cleared = await deletePrefix(user.id);
  if (!cleared) return json({ error: "unavailable" }, 503);
  const removed = await deleteAuthUser(user.id);
  if (!removed) return json({ error: "unavailable" }, 503);
  return json({ id: user.id });
}
