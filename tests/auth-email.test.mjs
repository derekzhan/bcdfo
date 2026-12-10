import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const confirmation = readFileSync(new URL("../supabase/templates/confirmation.html", import.meta.url), "utf8");
const recovery = readFileSync(new URL("../supabase/templates/recovery.html", import.meta.url), "utf8");

test("the confirmation email names the site and explains it", () => {
  assert.match(confirmation, /BC 三文鱼地图/);
  assert.match(confirmation, /BC Salmon Map/);
  assert.match(confirmation, /\{\{ \.ConfirmationURL \}\}/);
  assert.match(confirmation, /\{\{ \.Email \}\}/);
  assert.match(confirmation, /关于 BC 三文鱼地图/);
  assert.match(confirmation, /https:\/\/bcdfo-swkp\.vercel\.app\//);
  assert.match(confirmation, /Fisheries and Oceans Canada/);
  assert.doesNotMatch(confirmation, /Supabase/);
});

test("the password reset email uses the same site footer", () => {
  assert.match(recovery, /BC 三文鱼地图/);
  assert.match(recovery, /\{\{ \.ConfirmationURL \}\}/);
  assert.match(recovery, /关于 BC 三文鱼地图/);
  assert.match(recovery, /https:\/\/bcdfo-swkp\.vercel\.app\//);
  assert.doesNotMatch(recovery, /Supabase/);
});
