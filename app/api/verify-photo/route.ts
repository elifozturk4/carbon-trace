// POST /api/verify-photo — fotoğrafı modele sorar; uygunsa zincir işlemini hazırlar.
// API anahtarları sadece burada, sunucuda kullanılır.
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { StrKey } from "@stellar/stellar-sdk";
import { buildRecordTx, ChainError } from "@/lib/chain";
import { ACTIVE_NETWORK, CONTRACT_ADDRESS } from "@/lib/stellar";
import { uploadImageToIPFS, validateImageFile } from "@/lib/ipfs";
import { PHOTO_RULES, checkPhoto } from "@/lib/photoCheck";
import type { ActivityType } from "@/types";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const photo = form?.get("photo");
  const activity = form?.get("activity");
  const address = form?.get("address");

  if (!(photo instanceof File)) return fail("Fotoğraf zorunlu.", 400);
  if (typeof activity !== "string" || !Object.hasOwn(PHOTO_RULES, activity)) return fail("Geçersiz aktivite.", 400);
  if (typeof address !== "string" || !StrKey.isValidEd25519PublicKey(address)) return fail("Geçersiz cüzdan adresi.", 400);
  const invalid = validateImageFile(photo);
  if (invalid) return fail(invalid, 400);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fail("Fotoğraf kontrolü ayarlanmamış: .env.local içinde GEMINI_API_KEY eksik.", 503);

  const adminSecret = process.env.STELLAR_ADMIN_SECRET;
  if (!adminSecret) return fail("Zincir kaydı ayarlanmamış: .env.local içinde STELLAR_ADMIN_SECRET eksik.", 503);

  const bytes = Buffer.from(await photo.arrayBuffer());

  let verdict;
  try {
    verdict = await checkPhoto(activity as ActivityType, photo.type, bytes.toString("base64"), {
      gemini: apiKey,
      nebius: process.env.NEBIUS_API_KEY,
      nebiusModel: process.env.NEBIUS_MODEL,
    });
  } catch (err) {
    console.error("Fotoğraf kontrolü başarısız:", err);
    return fail("Fotoğraf şu an kontrol edilemedi, biraz sonra tekrar dene.", 502);
  }

  if (!verdict.accepted) return NextResponse.json(verdict);

  let xdr: string;
  try {
    xdr = await buildRecordTx({
      user: address,
      activity: activity as ActivityType,
      proof: createHash("sha256").update(bytes).digest(),
      adminSecret,
      contractId: CONTRACT_ADDRESS,
      rpcUrl: ACTIVE_NETWORK.sorobanRpcUrl,
      networkPassphrase: ACTIVE_NETWORK.networkPassphrase,
    });
  } catch (err) {
    if (err instanceof ChainError) {
      return fail(err.code === "PHOTO_USED"
        ? "Bu fotoğraf daha önce kullanılmış. Yeni bir fotoğraf çek."
        : "Cüzdanın Testnet'te etkin değil. Freighter'da Test Net'i seçip ücretsiz test XLM al.", 409);
    }
    console.error("İşlem hazırlanamadı:", err);
    return fail("Stellar ağına ulaşılamadı, biraz sonra tekrar dene.", 502);
  }

  // IPFS yüklemesi başarısız olsa da onaylanan aktivite kaydedilir
  const ipfsHash = await uploadImageToIPFS(photo).catch((err) => {
    console.warn("IPFS yükleme başarısız:", err);
    return undefined;
  });
  return NextResponse.json({ ...verdict, xdr, ipfsHash });
}
