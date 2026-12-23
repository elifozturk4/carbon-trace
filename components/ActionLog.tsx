"use client";

import { useApp, ACTIVITY_LABELS, ACTIVITY_COLORS } from "@/lib/AppContext";
import { ActivityRecord } from "@/types";
import { getTxExplorerUrl } from "@/lib/stellar";

function timeAgo(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return `${diff} sn önce`;
  if (diff < 3600) return `${Math.floor(diff / 60)} dk önce`;
  return `${Math.floor(diff / 3600)} sa önce`;
}

function LogRow({ entry }: { entry: ActivityRecord }) {
  const isMock = entry.txHash?.startsWith("mock_");
  const explorerUrl = entry.txHash && !isMock ? getTxExplorerUrl(entry.txHash) : null;

  return (
    <li className="row">
      <span className="dot" style={{ background: ACTIVITY_COLORS[entry.type] }} aria-hidden="true" />
      <div className="row-main">
        <p className="row-title">{ACTIVITY_LABELS[entry.type]}</p>
        <p className="small">
          {timeAgo(entry.timestamp)}
          {" · "}
          {explorerUrl ? (
            <a href={explorerUrl} target="_blank" rel="noopener noreferrer" className="mono">
              {entry.txHash!.slice(0, 16)}... ↗
            </a>
          ) : (
            "zincire yazılmadı (test)"
          )}
        </p>
      </div>
      <span className="row-points">+{entry.greenPoints} YP</span>
    </li>
  );
}

export default function ActionLog() {
  const { state } = useApp();
  const { activities, walletStatus } = state;
  const connected = walletStatus === "CONNECTED";

  return (
    <section className="card">
      <div className="panel-head">
        <h2 className="panel-title">Geçmiş</h2>
        {connected && activities.length > 0 && <p className="small">{activities.length} kayıt</p>}
      </div>

      {!connected || activities.length === 0 ? (
        <p className="empty">{connected ? "Henüz aktivite yok." : "Geçmişini görmek için cüzdanını bağla."}</p>
      ) : (
        <ul className="log">
          {activities.map((entry) => <LogRow key={entry.id} entry={entry} />)}
        </ul>
      )}
    </section>
  );
}
