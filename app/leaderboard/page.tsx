"use client";

import { useEffect, useState } from "react";
import { fetchLeaderboard, shortenAddress, LeaderboardEntry } from "@/lib/stellar";
import { useApp } from "@/lib/AppContext";

export default function LeaderboardPage() {
  const { state, userStats } = useApp();
  const [mockData, setMockData] = useState<LeaderboardEntry[] | null>(null);

  // Sadece mock veriyi bir kez çek
  useEffect(() => {
    fetchLeaderboard().then(setMockData);
  }, []);

  // Mock veri + kullanıcının gerçek verisi; userStats değişince güncellenir
  const entries: LeaderboardEntry[] = [...(mockData ?? [])];
  if (mockData && state.walletAddress && userStats.totalGreenPoints > 0) {
    entries.push({
      wallet: shortenAddress(state.walletAddress),
      totalPoints: userStats.totalGreenPoints,
      activityCount: userStats.activitiesCount,
      isCurrentUser: true,
    });
  }
  entries.sort((a, b) => b.totalPoints - a.totalPoints);

  const myRank = entries.findIndex((e) => e.isCurrentUser) + 1;

  return (
    <main className="page page-narrow">
      <header className="hero">
        <h1 className="page-title">Sıralama</h1>
        <p>{myRank > 0 ? `${entries.length} cüzdan arasında ${myRank}. sıradasın.` : "En çok Yeşil Puan toplayan cüzdanlar."}</p>
      </header>

      {mockData && (
        <ol className="podium" aria-label="İlk üç">
          {entries.slice(0, 3).map((entry, i) => (
            <li key={entry.wallet}>
              <span className="medal">{i + 1}</span>
              <span className="address">{entry.wallet}</span>
              <strong>{entry.totalPoints} YP</strong>
            </li>
          ))}
        </ol>
      )}

      <section className="card board">
        <p className="panel-head small">Örnek veri: kendi satırın dışındaki cüzdanlar gerçek değil.</p>
        {!mockData ? (
          <p className="empty">Yükleniyor...</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Sıra</th>
                <th scope="col">Cüzdan</th>
                <th scope="col" className="num">Aktivite</th>
                <th scope="col" className="num">Puan</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry, i) => (
                <tr key={entry.wallet} className={entry.isCurrentUser ? "me" : undefined}>
                  <td>{i + 1}</td>
                  <td>
                    <span className="address">{entry.wallet}</span>
                    {entry.isCurrentUser && " (sen)"}
                  </td>
                  <td className="num">{entry.activityCount}</td>
                  <td className="num"><strong>{entry.totalPoints}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
