// Çalıştır: node --test lib/photoCheck.test.mjs   (Node 22.18+)
import test from "node:test";
import assert from "node:assert/strict";
import { parseVerdict } from "./photoCheck.ts";

test("sadece düzgün biçimli cevap karar sayılır", () => {
  assert.deepEqual(parseVerdict('{"accepted":true,"reason":"Bisiklet var."}'), { accepted: true, reason: "Bisiklet var." });
  assert.equal(parseVerdict('{"accepted":false,"reason":"Kedi."}').accepted, false);
  for (const bad of [undefined, "", "evet", "null", '{"accepted":"true","reason":"x"}', '{"accepted":true}'])
    assert.equal(parseVerdict(bad), null);
});
