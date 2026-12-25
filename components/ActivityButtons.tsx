"use client";

import { useState, useRef, useEffect } from "react";
import { useApp, ACTIVITY_POINTS, ACTIVITY_COLORS } from "@/lib/AppContext";
import { submitActivityToChain, getTxExplorerUrl } from "@/lib/stellar";
import { getIPFSUrl, validateImageFile } from "@/lib/ipfs";
import { ActivityType } from "@/types";

// ---- İKONLAR ----
const BikeIcon = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/>
    <path d="M15 6h-4l-3 11.5"/><path d="M9 6l2.5 6h7"/><path d="M18.5 17.5L14 8"/>
  </svg>
);
const RecycleIcon = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 19H4.5a2.5 2.5 0 010-5H7"/><path d="M17 5h2.5a2.5 2.5 0 010 5H17"/>
    <path d="M12 2l3 3-3 3"/><path d="M12 22l-3-3 3-3"/><path d="M12 5v14"/>
    <path d="M5 12H2l3-3"/><path d="M19 12h3l-3 3"/>
  </svg>
);
const PlantIcon = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22V12"/>
    <path d="M12 12C12 8 8 5 4 6c0 4 3 7 8 6z"/>
    <path d="M12 12C12 8 16 5 20 6c0 4-3 7-8 6z"/>
  </svg>
);
const BusIcon = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="13" rx="2"/>
    <path d="M3 9h18"/><circle cx="7.5" cy="19.5" r="1.5"/><circle cx="16.5" cy="19.5" r="1.5"/>
    <path d="M7.5 18v-1.5M16.5 18v-1.5M8 4V2M16 4V2"/>
  </svg>
);

interface ActivityDef {
  type: ActivityType;
  label: string;
  question: string;
  photoHint: string;
  desc: string;
  points: number;
  icon: React.ReactNode;
  color: string;
}

const ACTIVITIES: ActivityDef[] = [
  {
    type: "BIKE_TO_WORK",
    label: "İşe Bisikletle",
    question: "Bugün işe bisikletle gittin mi?",
    photoHint: "Bisikletinin fotoğrafını çek (yolda ya da park halinde).",
    desc: "Sıfır emisyonlu işe gidiş",
    points: ACTIVITY_POINTS.BIKE_TO_WORK,
    icon: <BikeIcon />,
    color: ACTIVITY_COLORS.BIKE_TO_WORK,
  },
  {
    type: "RECYCLE",
    label: "Geri Dönüşüm",
    question: "Bugün geri dönüşüm yaptın mı?",
    photoHint: "Geri dönüşüm kutusuna atarken ya da ayrılmış atık torbanı çek.",
    desc: "Atık ayrıştırma yaptım",
    points: ACTIVITY_POINTS.RECYCLE,
    icon: <RecycleIcon />,
    color: ACTIVITY_COLORS.RECYCLE,
  },
  {
    type: "PLANT_TREE",
    label: "Ağaç Diktim",
    question: "Bugün ağaç diktin mi?",
    photoHint: "Diktiğin fidanın ya da ağacın fotoğrafını çek.",
    desc: "Doğaya katkı sağladım",
    points: ACTIVITY_POINTS.PLANT_TREE,
    icon: <PlantIcon />,
    color: ACTIVITY_COLORS.PLANT_TREE,
  },
  {
    type: "PUBLIC_TRANSPORT",
    label: "Toplu Taşıma",
    question: "Bugün toplu taşıma kullandın mı?",
    photoHint: "Biletinin ya da durakta, araçta çektiğin fotoğrafı yükle.",
    desc: "Otobüs/metro kullandım",
    points: ACTIVITY_POINTS.PUBLIC_TRANSPORT,
    icon: <BusIcon />,
    color: ACTIVITY_COLORS.PUBLIC_TRANSPORT,
  },
];

// ---- MODAL STATE TİPİ ----
type ModalState =
  | { step: "idle" }
  | { step: "confirm"; def: ActivityDef }
  | { step: "loading"; def: ActivityDef; checkingPhoto: boolean }
  | { step: "rejected"; def: ActivityDef; checked: boolean; reason: string; title?: string }
  | { step: "success"; def: ActivityDef; txHash: string; ipfsHash?: string };

// ---- FOTOĞRAF ALANI ----
function PhotoUploader({ onFileSelect, preview }: {
  onFileSelect: (f: File | null) => void;
  preview: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File) => {
    const err = validateImageFile(file);
    if (err) { setError(err); return; }
    setError(null);
    onFileSelect(file);
  };

  return (
    <div>
      {preview ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Seçilen fotoğraf" className="preview" />
          <button type="button" className="link" onClick={() => onFileSelect(null)}>Fotoğrafı kaldır</button>
        </>
      ) : (
        <button
          type="button"
          className="dropzone"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (file) handleFile(file);
          }}
        >
          <strong>Fotoğraf seç</strong>
          <span className="small">ya da buraya sürükle · JPG, PNG, WEBP, en fazla 5 MB</span>
        </button>
      )}

      {error && <p role="alert" className="error">{error}</p>}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = ""; // aynı dosyayı tekrar seçebilmek için
        }}
      />
    </div>
  );
}

// ---- ONAY PENCERESİ ----
// <dialog>: odak hapsi ve Esc tarayıcıdan gelir.
function ConfirmModal({ modal, onConfirm, onRetry, onClose }: {
  modal: Exclude<ModalState, { step: "idle" }>;
  onConfirm: (file: File) => void;
  onRetry: (def: ActivityDef) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const { def, step } = modal;

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const handleFileSelect = (f: File | null) => {
    setSelectedFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  };

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="dialog-title"
      onCancel={(e) => { e.preventDefault(); if (step !== "loading") onClose(); }}
      // Tarayıcı ikinci Esc'te zorla kapatabilir; kontrol sürerken geri aç.
      onClose={() => { if (step === "loading" && !ref.current?.open) ref.current?.showModal(); }}
      onClick={(e) => { if (step === "confirm" && e.target === e.currentTarget) onClose(); }}
    >
      <div className="dialog-body">
        {modal.step === "confirm" && (
          <>
            <h2 id="dialog-title" className="panel-title">{def.question}</h2>
            <p className="small">{def.photoHint} Onaylanırsa +{def.points} YP.</p>
            <PhotoUploader onFileSelect={handleFileSelect} preview={preview} />
            <p className="small">Fotoğraf, kontrol için Google Gemini yapay zekâ servisine (yoğunsa Nebius'a) gönderilir. Yüz, plaka veya kimlik görünmesin.</p>
            <div className="dialog-actions">
              <button type="button" className="btn-outline" onClick={onClose}>Vazgeç</button>
              <button type="button" className="btn-lime" disabled={!selectedFile} onClick={() => selectedFile && onConfirm(selectedFile)}>
                Kontrole gönder
              </button>
            </div>
          </>
        )}

        {modal.step === "loading" && (
          <div aria-live="polite">
            <h2 id="dialog-title" className="panel-title">
              {modal.checkingPhoto ? "Fotoğraf kontrol ediliyor..." : "Cüzdanda onayla"}
            </h2>
            <p className="small">{modal.checkingPhoto ? "Bu birkaç saniye sürebilir." : "Freighter penceresinde işlemi onayla; Stellar Testnet'e yazılacak."}</p>
          </div>
        )}

        {modal.step === "rejected" && (
          <>
            <h2 id="dialog-title" className="panel-title">
              {modal.title ?? (modal.checked ? "Fotoğraf kabul edilmedi" : "Fotoğraf kontrol edilemedi")}
            </h2>
            <p role="alert" className="error">{modal.reason}</p>
            <p className="small">Puan verilmedi. {def.photoHint}</p>
            <div className="dialog-actions">
              <button type="button" className="btn-outline" onClick={onClose}>Kapat</button>
              <button type="button" className="btn-lime" onClick={() => onRetry(def)}>Tekrar dene</button>
            </div>
          </>
        )}

        {modal.step === "success" && (
          <>
            <h2 id="dialog-title" className="panel-title">+{def.points} Yeşil Puan eklendi</h2>
            <p className="small">
              {def.label} Stellar Testnet&apos;e yazıldı.{" "}
              <a href={getTxExplorerUrl(modal.txHash)} target="_blank" rel="noopener noreferrer" className="mono">İşlemi gör ↗</a>
            </p>
            {modal.ipfsHash && (
              <p className="small">
                Fotoğraf IPFS&apos;te:{" "}
                <a href={getIPFSUrl(modal.ipfsHash)} target="_blank" rel="noopener noreferrer" className="mono">
                  {modal.ipfsHash.slice(0, 20)}... ↗
                </a>
              </p>
            )}
            <div className="dialog-actions">
              <button type="button" className="btn-lime" onClick={onClose}>Tamam</button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

// ---- AKTİVİTE KARTI ----
function ActivityCard({ def, disabled, count, onOpen }: {
  def: ActivityDef; disabled: boolean; count: number;
  onOpen: (def: ActivityDef) => void;
}) {
  return (
    <li className="activity" style={{ "--accent": def.color } as React.CSSProperties}>
      <div className="activity-top">
        <span className="activity-icon" aria-hidden="true">{def.icon}</span>
        <div>
          <h3 className="activity-title">{def.label}</h3>
          <p className="small">{def.desc}</p>
        </div>
      </div>
      <div className="activity-bottom">
        <p className="activity-points">
          +{def.points} <span>Yeşil Puan{count > 0 && ` · bugün ${count} kez`}</span>
        </p>
        <button className="btn-lime activity-button" disabled={disabled} onClick={() => onOpen(def)} aria-label={`${def.label} kaydet`}>
          Kaydet
        </button>
      </div>
    </li>
  );
}

// ---- ANA BİLEŞEN ----
export default function ActivityButtons() {
  const { state, dispatch } = useApp();
  const disabled = state.walletStatus !== "CONNECTED";
  const [modal, setModal] = useState<ModalState>({ step: "idle" });

  const countToday = (type: ActivityType) =>
    state.activities.filter((a) => a.type === type && new Date(a.timestamp).toDateString() === new Date().toDateString()).length;

  const handleOpen = (def: ActivityDef) =>
    setModal({ step: "confirm", def });

  const handleConfirm = async (photoFile: File) => {
    if (modal.step !== "confirm") return;
    const def = modal.def;
    let ipfsHash: string | undefined;
    let xdr: string;

    // ---- ADIM 1: Fotoğrafı sunucuda kontrol ettir (uygunsa IPFS'e yüklenir) ----
    setModal({ step: "loading", def, checkingPhoto: true });
    try {
      const form = new FormData();
      form.append("photo", photoFile);
      form.append("activity", def.type);
      form.append("address", state.walletAddress!);
      const res = await fetch("/api/verify-photo", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok || !data.accepted) {
        setModal({ step: "rejected", def, checked: res.ok, reason: data.reason ?? data.error });
        return;
      }
      ipfsHash = data.ipfsHash;
      xdr = data.xdr;
    } catch {
      setModal({ step: "rejected", def, checked: false, reason: "Sunucuya ulaşılamadı, tekrar dene." });
      return;
    }

    // ---- ADIM 2: Blockchain'e kaydet ----
    setModal({ step: "loading", def, checkingPhoto: false });
    try {
      const { txHash } = await submitActivityToChain(xdr, state.walletAddress!);

      dispatch({
        type: "ADD_ACTIVITY",
        payload: {
          id: txHash,
          type: def.type,
          timestamp: Date.now(),
          greenPoints: def.points,
          txHash,
          // ipfsHash types/index.ts'e eklenecek
        },
      });

      setModal({ step: "success", def, txHash, ipfsHash });
    } catch (err) {
      setModal({ step: "rejected", def, checked: false, title: "İşlem tamamlanmadı", reason: err instanceof Error ? err.message : "Bilinmeyen hata." });
    }
  };

  return (
    <section>
      <div className="section-head">
        <h2 className="panel-title">Aktiviteler</h2>
        {disabled && <p className="small">Kaydetmek için cüzdanını bağla.</p>}
      </div>

      <ul className="activity-grid">
        {ACTIVITIES.map((def) => (
          <ActivityCard
            key={def.type}
            def={def}
            disabled={disabled}
            count={countToday(def.type)}
            onOpen={handleOpen}
          />
        ))}
      </ul>

      {/* Kapanınca kaldırılır: önceki fotoğraf sonraki aktiviteye taşınmasın */}
      {modal.step !== "idle" && (
        <ConfirmModal
          modal={modal}
          onConfirm={handleConfirm}
          onRetry={handleOpen}
          onClose={() => setModal({ step: "idle" })}
        />
      )}
    </section>
  );
}
