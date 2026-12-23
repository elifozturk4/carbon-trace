import ActivityButtons from "@/components/ActivityButtons";
import GreenStats from "@/components/GreenStats";
import ActionLog from "@/components/ActionLog";

export default function Home() {
  return (
    <main className="page">
      <header className="hero">
        <h1 className="page-title">Aktivite kaydet</h1>
        <p>Fotoğrafını yükle; onaylanırsa Yeşil Puan kazan. Stellar Testnet.</p>
      </header>

      <div className="home-grid">
        <div className="stack">
          <ActivityButtons />
          <ActionLog />
        </div>
        <aside className="home-aside">
          <GreenStats />
        </aside>
      </div>
    </main>
  );
}
