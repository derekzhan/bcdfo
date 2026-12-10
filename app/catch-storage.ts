const BUCKET = "catch-log";

export function storage(path: string, init: RequestInit = {}) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  headers.set("authorization", `Bearer ${key}`);
  return fetch(`${url}/storage/v1/${path}`, { ...init, headers, cache: "no-store" });
}

export async function listNames(owner: string) {
  const response = await storage(`object/list/${BUCKET}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ prefix: `${owner}/`, limit: 1000, offset: 0 }),
  });
  if (!response?.ok) return null;
  const body = await response.json();
  if (!Array.isArray(body)) return null;
  return body.flatMap((item) => (typeof item?.name === "string" ? [item.name] : []));
}

export async function removeObject(path: string) {
  const response = await storage(`object/${BUCKET}/${path}`, { method: "DELETE" });
  if (!response) return false;
  if (response.ok || response.status === 404) return true;
  // Storage answers a missing object with HTTP 400 and a NoSuchKey body.
  const text = await response.text();
  return text.includes("NoSuchKey") || text.includes("Object not found");
}

const OBJECT_NAME = /^[A-Za-z0-9-]{8,80}\.(json|jpg)$/;

// Copies one sync-code folder onto an account, then removes the code folder.
// A second import of the same names overwrites, so it stays one copy.
export async function copyPrefix(from: string, to: string) {
  const names = await listNames(from);
  if (!names) return false;
  const files = names.filter((name) => OBJECT_NAME.test(name));
  for (const name of files) {
    const got = await storage(`object/${BUCKET}/${from}/${name}`);
    if (!got?.ok) return false;
    const type = name.endsWith(".jpg") ? "image/jpeg" : "application/json";
    const body = await got.arrayBuffer();
    const put = await storage(`object/${BUCKET}/${to}/${name}`, {
      method: "POST",
      headers: { "content-type": type, "x-upsert": "true" },
      body,
    });
    if (!put?.ok) return false;
  }
  for (const name of files) {
    if (!(await removeObject(`${from}/${name}`))) return false;
  }
  return true;
}

export async function deletePrefix(owner: string) {
  const names = await listNames(owner);
  if (!names) return false;
  for (const name of names) {
    if (!OBJECT_NAME.test(name)) continue;
    if (!(await removeObject(`${owner}/${name}`))) return false;
  }
  return true;
}

export async function deleteAuthUser(id: string) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return false;
  const response = await fetch(`${url}/auth/v1/admin/users/${id}`, {
    method: "DELETE",
    headers: { apikey: key, authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  return response.ok;
}
