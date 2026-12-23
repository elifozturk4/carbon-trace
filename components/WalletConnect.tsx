"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "@/lib/AppContext";
import {
  connectFreighterWallet,
  checkFreighterConnection,
  shortenAddress,
} from "@/lib/stellar";

export default function WalletConnect() {
  const { state, dispatch } = useApp();
  const { walletStatus, walletAddress } = state;
  const isConnected = walletStatus === "CONNECTED";
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const pathname = usePathname();

  // Sayfa açılınca zaten bağlı mı kontrol et
  useEffect(() => {
    checkFreighterConnection().then((key) => {
      if (key) {
        dispatch({ type: "SET_WALLET_ADDRESS", payload: key });
        dispatch({ type: "SET_WALLET_STATUS", payload: "CONNECTED" });
      }
    });
  }, [dispatch]);

  const handleConnect = async () => {
    setErrorMsg(null);
    dispatch({ type: "SET_WALLET_STATUS", payload: "CONNECTING" });
    try {
      const publicKey = await connectFreighterWallet();
      dispatch({ type: "SET_WALLET_ADDRESS", payload: publicKey });
      dispatch({ type: "SET_WALLET_STATUS", payload: "CONNECTED" });
    } catch (err: unknown) {
      dispatch({ type: "SET_WALLET_STATUS", payload: "DISCONNECTED" });
      const msg = err instanceof Error ? err.message : "";
      if (msg === "FREIGHTER_NOT_INSTALLED") {
        setErrorMsg("INSTALL");
      } else {
        // REJECTED veya başka bir hata — popup'ta reddetmiş olabilir
        setErrorMsg("Freighter popup'ında bağlantıyı onaylamayı unutma.");
      }
    }
  };

  const handleDisconnect = () => {
    dispatch({ type: "DISCONNECT_WALLET" });
    setErrorMsg(null);
  };

  return (
    <header className="header">
      <div className="header-bar">
        <Link href="/" className="brand">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2C6 2 3 8 3 12c0 5 4 9 9 9s9-4 9-9C21 5 17 2 12 2z" fill="var(--lime)"/>
            <path d="M12 2v18M8 6c2 2 4 8 4 14M16 6c-2 2-4 8-4 14" stroke="var(--canopy)" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
          CarbonTrace
        </Link>

        <nav className="nav">
          {[{ href: "/", label: "Ana Sayfa" }, { href: "/leaderboard", label: "Sıralama" }].map((link) => (
            <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="wallet">
          {isConnected && walletAddress && <span className="address">{shortenAddress(walletAddress)}</span>}
          {isConnected ? (
            <button className="btn-outline" onClick={handleDisconnect}>Bağlantıyı Kes</button>
          ) : (
            <button className="btn-lime" onClick={handleConnect} disabled={walletStatus === "CONNECTING"}>
              {walletStatus === "CONNECTING" ? "Bağlanıyor..." : "Cüzdanı Bağla"}
            </button>
          )}
        </div>
      </div>

      {/* Hata bandı */}
      {errorMsg === "INSTALL" && (
        <div role="alert" className="notice notice-error">
          <span>Freighter eklentisi bulunamadı. Yükle ve sayfayı yenile.</span>
          <a href="https://www.freighter.app/" target="_blank" rel="noopener noreferrer">freighter.app →</a>
        </div>
      )}
      {errorMsg && errorMsg !== "INSTALL" && (
        <div role="alert" className="notice notice-warn">{errorMsg}</div>
      )}
    </header>
  );
}
