"use client";

import { useApp, ACTIVITY_LABELS, ACTIVITY_POINTS, ACTIVITY_COLORS } from "@/lib/AppContext";
import { ActivityType } from "@/types";

const ROWS: ActivityType[] = ["BIKE_TO_WORK", "RECYCLE", "PLANT_TREE", "PUBLIC_TRANSPORT"];

export default function GreenStats() {
  const { userStats, state } = useApp();
  const connected = state.walletStatus === "CONNECTED";

  return (
    <section className="card summary">
      <div className="panel-head">
        <h2 className="panel-title">Özetim</h2>
        {connected && <p className="small">{userStats.activitiesCount} aktivite</p>}
      </div>

      {!connected ? (
        <p className="empty">Puanlarını görmek için cüzdanını bağla.</p>
      ) : (
        <>
          <p className="total">
            <strong>{userStats.totalGreenPoints}</strong> Yeşil Puan
          </p>
          <dl className="stats">
            {ROWS.map((type) => {
              const earned = userStats.breakdown[type] * ACTIVITY_POINTS[type];
              const share = userStats.totalGreenPoints ? (earned / userStats.totalGreenPoints) * 100 : 0;
              return (
                <div key={type} className="stat-row" style={{ "--accent": ACTIVITY_COLORS[type] } as React.CSSProperties}>
                  <dt>{ACTIVITY_LABELS[type]}</dt>
                  <dd>{earned} YP</dd>
                  <span className="bar" aria-hidden="true"><span style={{ width: `${share}%` }} /></span>
                </div>
              );
            })}
          </dl>
        </>
      )}
    </section>
  );
}
