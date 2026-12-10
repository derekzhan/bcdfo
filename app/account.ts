const ACCOUNT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Supabase user ids are UUIDs, which also fit the storage path check.
export function isAccountId(value: string) {
  return ACCOUNT_ID.test(value) && /^[A-Za-z0-9-]{8,80}$/.test(value);
}

export type LocalLogPlan = "upload" | "merge" | "replace";

// Empty means this browser's fish were logged before any account, so they
// belong to whoever signs in. A different id means someone else used this device.
export function localLogPlan(storedUserId: string | null, nextUserId: string): LocalLogPlan {
  if (!storedUserId) return "upload";
  if (storedUserId === nextUserId) return "merge";
  return "replace";
}
