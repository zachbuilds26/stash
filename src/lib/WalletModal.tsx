"use client";

import type { WalletWithStarknetFeatures } from "@starknet-io/get-starknet-wallet-standard/features";

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  wallets: WalletWithStarknetFeatures[];
  onConnect: (wallet: WalletWithStarknetFeatures) => void;
  isConnecting: boolean;
}

export default function WalletModal({ isOpen, onClose, wallets, onConnect, isConnecting }: WalletModalProps) {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 100,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--surface-default)", border: "1px solid var(--border-color-default)",
          padding: "2rem", width: "100%", maxWidth: "24rem", maxHeight: "80vh", overflow: "auto",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <h3 style={{ fontSize: "1.125rem", fontWeight: 600, color: "var(--text-heading)" }}>Connect Wallet</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: "1.5rem", cursor: "pointer", padding: "0.25rem", lineHeight: 1 }}>×</button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {wallets.length > 0 ? (
            wallets.map((w) => (
              <button
                key={w.name}
                onClick={() => onConnect(w)}
                disabled={isConnecting}
                style={{
                  display: "flex", alignItems: "center", gap: "1rem", padding: "1rem",
                  background: "var(--surface-raised)", border: "1px solid var(--border-color-default)",
                  color: "var(--text-heading)", cursor: isConnecting ? "wait" : "pointer",
                  fontFamily: "var(--font-mono)", fontSize: "0.875rem", fontWeight: 500,
                  transition: "border-color 0.2s, background 0.2s", opacity: isConnecting ? 0.6 : 1,
                }}
                onMouseEnter={(e) => { if (!isConnecting) { e.currentTarget.style.borderColor = "var(--surface-action)"; e.currentTarget.style.background = "var(--surface-elevated)"; } }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border-color-default)"; e.currentTarget.style.background = "var(--surface-raised)"; }}
              >
                {w.icon ? (
                  <img src={w.icon} alt={w.name} style={{ width: 32, height: 32, borderRadius: 4 }} />
                ) : (
                  <div style={{ width: 32, height: 32, borderRadius: 4, background: "var(--surface-elevated)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", fontWeight: 700, color: "var(--surface-action)" }}>
                    {w.name?.charAt(0) || "W"}
                  </div>
                )}
                <span>{w.name}</span>
                {isConnecting && <span style={{ marginLeft: "auto", color: "var(--text-muted)", fontSize: "0.75rem" }}>Connecting...</span>}
              </button>
            ))
          ) : (
            <div style={{ textAlign: "center", padding: "2rem" }}>
              <p style={{ color: "var(--text-muted)", marginBottom: "0.5rem" }}>No wallets detected</p>
              <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                Install a Starknet wallet like{" "}
                <a href="https://www.ready.co/" target="_blank" rel="noreferrer" style={{ color: "var(--surface-action)" }}>Ready</a> or{" "}
                <a href="https://www.xverse.app/" target="_blank" rel="noreferrer" style={{ color: "var(--surface-action)" }}>Xverse</a>.
              </p>
            </div>
          )}
        </div>

        <p style={{ fontSize: "0.6875rem", color: "var(--text-muted)", marginTop: "1.5rem", textAlign: "center" }}>
          By connecting, you agree to Stash&apos;s Terms of Service
        </p>
      </div>
    </div>
  );
}