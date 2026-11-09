import test from "node:test";
import assert from "node:assert/strict";

import { tipNotes } from "../app/tips-content.ts";

test("the fishing tips page links both notes", () => {
  assert.equal(tipNotes.length, 2);
  for (const note of tipNotes) {
    assert.match(note.href, /xiaohongshu\.com\/explore\/.+\?xsec_token=/);
    assert.ok(note.title.zh && note.title.en);
    assert.ok(note.about.zh && note.about.en);
  }
});
