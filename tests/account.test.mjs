import test from "node:test";
import assert from "node:assert/strict";

import { isAccountId, localLogPlan } from "../app/account.ts";
import { normalizeOwner } from "../app/log-sync.ts";

const me = "123e4567-e89b-12d3-a456-426614174000";
const other = "123e4567-e89b-12d3-a456-426614174001";

test("a supabase user id is a storage folder and a sync code is not", () => {
  assert.equal(isAccountId(me), true);
  assert.match(me, /^[A-Za-z0-9-]{8,80}$/);
  assert.equal(isAccountId("abcdefghjk"), false);
  assert.equal(isAccountId("../secret"), false);
  assert.equal(isAccountId(`${me}/extra`), false);
  assert.equal(normalizeOwner("abcd-efgh-jk"), "abcdefghjk");
  assert.equal(normalizeOwner("not a code"), null);
  assert.equal(isAccountId(normalizeOwner("abcd-efgh-jk") ?? ""), false);
});

test("uploads a device that has never signed in, and replaces a different account", () => {
  assert.equal(localLogPlan(null, me), "upload");
  assert.equal(localLogPlan(me, me), "merge");
  assert.equal(localLogPlan(other, me), "replace");
});
