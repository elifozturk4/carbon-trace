// POST /api/verify-photo — fotoğrafı modele sorar, uygunsa IPFS'e yükler.
// API anahtarları sadece burada, sunucuda kullanılır.
import { NextResponse } from "next/server";
import { uploadImageToIPFS, validateImageFile } from "@/lib/ipfs";
import { PHOTO_RULES, buildPrompt, parseVerdict } from "@/lib/photoCheck";
import type { ActivityType } from "@/types";

const MODEL = "gemini-3.5-flash";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const photo = form?.get("photo");
  const activity = form?.get("activity");

  if (!(photo instanceof File)) return fail("Fotoğraf zorunlu.", 400);
  if (typeof activity !== "string" || !Object.hasOwn(PHOTO_RULES, activity)) return fail("Geçersiz aktivite.", 400);
  const invalid = validateImageFile(photo);
  if (invalid) return fail(invalid, 400);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fail("Fotoğraf kontrolü ayarlanmamış: .env.local içinde GEMINI_API_KEY eksik.", 503);

  let verdict;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(30_000),
      cache: "no-store",
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildPrompt(activity as ActivityType) }] },
        contents: [{
          role: "user",
          parts: [{ inlineData: { mimeType: photo.type, data: Buffer.from(await photo.arrayBuffer()).toString("base64") } }],
        }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: { accepted: { type: "BOOLEAN" }, reason: { type: "STRING" } },
            required: ["accepted", "reason"],
          },
        },
      }),
    });
    if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
    const data = await res.json();
    verdict = parseVerdict(data.candidates?.[0]?.content?.parts?.[0]?.text);
    if (!verdict) throw new Error("Gemini beklenmeyen cevap: " + JSON.stringify(data));
  } catch (err) {
    console.error("Fotoğraf kontrolü başarısız:", err);
    return fail("Fotoğraf şu an kontrol edilemedi, biraz sonra tekrar dene.", 502);
  }

  if (!verdict.accepted) return NextResponse.json(verdict);

  // IPFS yüklemesi başarısız olsa da onaylanan aktivite kaydedilir
  const ipfsHash = await uploadImageToIPFS(photo).catch((err) => {
    console.warn("IPFS yükleme başarısız:", err);
    return undefined;
  });
  return NextResponse.json({ ...verdict, ipfsHash });
}
