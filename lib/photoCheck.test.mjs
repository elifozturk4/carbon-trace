// Çalıştır: node --test lib/photoCheck.test.mjs   (Node 22.18+)
import test from "node:test";
import assert from "node:assert/strict";
import { parseVerdict, checkPhoto } from "./photoCheck.ts";

test("sadece düzgün biçimli cevap karar sayılır", () => {
  assert.deepEqual(parseVerdict('{"accepted":true,"reason":"Bisiklet var."}'), { accepted: true, reason: "Bisiklet var." });
  assert.equal(parseVerdict('{"accepted":false,"reason":"Kedi."}').accepted, false);
  for (const bad of [undefined, "", "evet", "null", '{"accepted":"true","reason":"x"}', '{"accepted":true}'])
    assert.equal(parseVerdict(bad), null);
});

test("Gemini hata verirse Nebius'a sorulur; Gemini reddederse sorulmaz", async (t) => {
  t.mock.method(console, "warn", () => {});
  const keys = { gemini: "g", nebius: "n", nebiusModel: "m" };
  const no = JSON.stringify({ accepted: false, reason: "masa" });
  let geminiDown = true;
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    calls.push(new URL(url).host);
    if (String(url).includes("nebius")) return Response.json({ choices: [{ message: { content: no } }] });
    if (geminiDown) return new Response("busy", { status: 503 });
    return Response.json({ candidates: [{ content: { parts: [{ text: no }] } }] });
  });

  assert.equal((await checkPhoto("RECYCLE", "image/png", "", keys)).accepted, false);
  assert.equal(calls.length, 2);
  geminiDown = false;
  await checkPhoto("RECYCLE", "image/png", "", keys);
  assert.equal(calls.length, 3);
});
