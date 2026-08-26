"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useWallet, mainnetProvider, STRK_TOKEN, ETH_TOKEN, USDC_TOKEN } from "@/lib/wallet";
import { TOKENS, shieldTokens, unshieldTokens, queryBalances, parseAmount, fmtAmount, type TxResult } from "@/lib/strk20";
import WalletModal from "@/lib/WalletModal";
import type { WalletWithStarknetFeatures } from "@starknet-io/get-starknet-wallet-standard/features";

function WalletIcon({ style }: { style?: React.CSSProperties }) {
  return (
    <svg style={{ width: 20, height: 20, ...style }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="6" width="20" height="14" rx="2" />
      <path d="M2 10h20" />
      <circle cx="17" cy="14" r="1.5" fill="currentColor" />
    </svg>
  );
}

function ShieldIcon({ style }: { style?: React.CSSProperties }) {
  return (
    <svg style={{ width: 24, height: 24, ...style }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 3L4 7v5c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V7l-8-4z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

function BotIcon({ style }: { style?: React.CSSProperties }) {
  return (
    <svg style={{ width: 24, height: 24, ...style }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="5" y="7" width="14" height="12" rx="2" />
      <circle cx="9" cy="13" r="1.5" />
      <circle cx="15" cy="13" r="1.5" />
      <path d="M9 17h6" />
      <path d="M12 3v4" />
      <circle cx="12" cy="3" r="1" />
    </svg>
  );
}

function ArrowIcon({ style }: { style?: React.CSSProperties }) {
  return (
    <svg style={{ width: 16, height: 16, ...style }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
    </svg>
  );
}

type Tab = "shield" | "unshield" | "compound";

type ActivityEntry = {
  type: "shield" | "unshield";
  token: string;
  amount: string;
  time: string;
  result: TxResult;
};

export default function DashboardPage() {
  const router = useRouter();
  const {
    isConnected, isConnecting, address, walletAccount, chainId,
    availableWallets, showModal, openConnectModal, connectWallet, disconnect, setShowModal,
  } = useWallet();

  const [activeTab, setActiveTab] = useState<Tab>("shield");
  const [selectedToken, setSelectedToken] = useState(0);
  const [amount, setAmount] = useState("");
  const [compoundEnabled, setCompoundEnabled] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shieldedBalance, setShieldedBalance] = useState("0.00");
  const [totalEarned, setTotalEarned] = useState("0.00");
  const [txPending, setTxPending] = useState(false);
  const [txResult, setTxResult] = useState<TxResult | null>(null);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);

  const copyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShield = async () => {
    if (!amount || parseFloat(amount) <= 0) return;

    // Need WalletAccountV6 for STRK20
    if (!walletAccount) {
      setTxResult({ status: "error", title: "Wallet not ready", note: "Your wallet does not support STRK20 transactions. Try Argent X or Braavos." });
      return;
    }

    const token = TOKENS[selectedToken];
    const parsedAmount = parseAmount(amount, token.decimals);
    if (parsedAmount <= 0n) return;

    setTxPending(true);
    setTxResult(null);
    try {
      const result = await shieldTokens(walletAccount, token.address, parsedAmount, mainnetProvider);
      setTxResult(result);

      if (result.status === "ok" || result.status === "pending") {
        const newBalance = parseFloat(shieldedBalance) + parseFloat(amount);
        setShieldedBalance(newBalance.toFixed(4));
        setActivity((prev) => [{ type: "shield", token: token.symbol, amount, time: "Just now", result }, ...prev]);
        setAmount("");
      }
    } catch (e: any) {
      setTxResult({ status: "error", title: "Shield failed", note: e?.message ?? String(e) });
    } finally {
      setTxPending(false);
    }
  };

  const handleUnshield = async () => {
    if (!address || !amount || parseFloat(amount) <= 0) return;

    if (!walletAccount) {
      setTxResult({ status: "error", title: "Wallet not ready", note: "Your wallet does not support STRK20 transactions. Try Argent X or Braavos." });
      return;
    }

    const token = TOKENS[selectedToken];
    const parsedAmount = parseAmount(amount, token.decimals);
    if (parsedAmount <= 0n) return;

    setTxPending(true);
    setTxResult(null);
    try {
      const result = await unshieldTokens(walletAccount, token.address, parsedAmount, address, mainnetProvider);
      setTxResult(result);

      if (result.status === "ok" || result.status === "pending") {
        const newBalance = Math.max(0, parseFloat(shieldedBalance) - parseFloat(amount));
        setShieldedBalance(newBalance.toFixed(4));
        setActivity((prev) => [{ type: "unshield", token: token.symbol, amount, time: "Just now", result }, ...prev]);
        setAmount("");
      }
    } catch (e: any) {
      setTxResult({ status: "error", title: "Unshield failed", note: e?.message ?? String(e) });
    } finally {
      setTxPending(false);
    }
  };

  const toggleCompound = () => {
    setCompoundEnabled(!compoundEnabled);
  };

  const handleConnect = async (w: WalletWithStarknetFeatures) => {
    await connectWallet(w);
    // Force re-render check
    console.log("After connect - isConnected:", isConnected, "address:", address);
  };

  const wrap: React.CSSProperties = { maxWidth: "var(--max-width)", margin: "0 auto", padding: "0 1.5rem" };
  const card: React.CSSProperties = { background: "var(--surface-default)", border: "1px solid var(--border-color-default)", padding: "1.5rem" };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>

      {/* Wallet Modal */}
      <WalletModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        wallets={availableWallets}
        onConnect={handleConnect}
        isConnecting={isConnecting}
      />

      {/* Header */}
      <header style={{ borderBottom: "1px solid var(--border-color-default)", padding: "1rem 0" }}>
        <div style={{ ...wrap, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", cursor: "pointer" }} onClick={() => router.push("/")}>
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" fill="#e63946" />
              <path d="M16 6L8 10v6c0 5.56 3.84 10.74 9 12 5.16-1.26 9-6.44 9-12v-6l-8-4z" fill="#fff" />
            </svg>
            <span style={{ fontSize: "1rem", fontWeight: 600, color: "var(--text-heading)" }}>STASH</span>
          </div>
          {isConnected ? (
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", background: "var(--surface-raised)", padding: "0.5rem 1rem", fontSize: "0.8125rem", color: "var(--text-heading)" }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e" }} />
                {address?.slice(0, 6)}...{address?.slice(-4)}
                <button onClick={copyAddress} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", padding: 2 }}>
                  {copied ? "✓" : <CopyIcon />}
                </button>
              </div>
              <button onClick={disconnect} style={{ background: "none", border: "1px solid var(--border-color-default)", color: "var(--text-muted)", padding: "0.5rem 1rem", fontSize: "0.75rem", cursor: "pointer", fontFamily: "var(--font-mono)" }}>
                Disconnect
              </button>
            </div>
          ) : (
            <button onClick={openConnectModal} className="button-primary" style={{ height: "2.5rem", padding: "0 1.25rem" }}>
              <WalletIcon />
              <span className="text-label-200" style={{ fontSize: "0.75rem" }}>Connect Wallet</span>
            </button>
          )}
        </div>
      </header>

      {/* Main */}
      <main style={{ flex: 1, padding: "3rem 0" }}>
        {!isConnected ? (
          <div style={{ ...wrap, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh", textAlign: "center" }}>
            <ShieldIcon style={{ width: 64, height: 64, color: "var(--surface-action)", marginBottom: "2rem" }} />
            <h1 style={{ fontSize: "2rem", fontWeight: 600, color: "var(--text-heading)", marginBottom: "1rem" }}>Connect Your Wallet</h1>
            <p style={{ color: "var(--text-muted)", marginBottom: "2rem", maxWidth: "24rem" }}>Connect your Starknet wallet to start shielding tokens and earning yield.</p>
            <button onClick={openConnectModal} className="button-primary" style={{ height: "3rem", padding: "0 2rem" }}>
              <WalletIcon />
              <span className="text-label-200">Connect Wallet</span>
            </button>
          </div>
        ) : (
          <div style={wrap}>
            {/* Balance cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem", marginBottom: "2rem" }}>
              <div style={{ ...card, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Shielded Balance</span>
                <span style={{ fontSize: "2rem", fontWeight: 700, color: "var(--text-heading)" }}>{shieldedBalance} <span style={{ fontSize: "1rem", color: "var(--text-muted)" }}>{TOKENS[selectedToken].symbol}</span></span>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Private balance in pool</span>
              </div>
              <div style={{ ...card, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Total Earned</span>
                <span style={{ fontSize: "2rem", fontWeight: 700, color: "#22c55e" }}>+{totalEarned} <span style={{ fontSize: "1rem", color: "var(--text-muted)" }}>{TOKENS[selectedToken].symbol}</span></span>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Auto-compounding</span>
              </div>
              <div style={{ ...card, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Compound Status</span>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <BotIcon style={{ color: compoundEnabled ? "#22c55e" : "var(--text-muted)" }} />
                  <span style={{ fontSize: "1.5rem", fontWeight: 600, color: compoundEnabled ? "#22c55e" : "var(--text-muted)" }}>{compoundEnabled ? "Active" : "Paused"}</span>
                </div>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{compoundEnabled ? "Compounding hourly" : "Enable to start earning"}</span>
              </div>
            </div>

            {/* Action + Activity side by side */}
            <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>

              {/* Action panel */}
              <div style={{ ...card, flex: "1 1 20rem", minWidth: "20rem" }}>
                <div style={{ display: "flex", gap: "0", marginBottom: "1.5rem", borderBottom: "1px solid var(--border-color-default)" }}>
                  {([["shield", "Shield"], ["unshield", "Unshield"], ["compound", "Compound"]] as const).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => { setActiveTab(key); setTxResult(null); }}
                      style={{
                        flex: 1, padding: "0.75rem", background: "none", border: "none", borderBottom: activeTab === key ? "2px solid var(--surface-action)" : "2px solid transparent",
                        color: activeTab === key ? "var(--text-heading)" : "var(--text-muted)", fontSize: "0.875rem", fontWeight: 600, cursor: "pointer", fontFamily: "var(--font-mono)",
                        transition: "color 0.2s",
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div style={{ marginBottom: "1rem" }}>
                  <label style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "block", marginBottom: "0.5rem" }}>Token</label>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    {TOKENS.map((token, i) => (
                      <button
                        key={token.symbol}
                        onClick={() => setSelectedToken(i)}
                        style={{
                          display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 1rem",
                          background: selectedToken === i ? "var(--surface-elevated)" : "var(--surface-raised)",
                          border: `1px solid ${selectedToken === i ? "var(--surface-action)" : "var(--border-color-default)"}`,
                          color: "var(--text-heading)", fontSize: "0.8125rem", cursor: "pointer", fontFamily: "var(--font-mono)",
                        }}
                      >
                        <span style={{ width: 20, height: 20, borderRadius: "50%", background: token.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.625rem", fontWeight: 700, color: "#fff" }}>{token.icon}</span>
                        {token.symbol}
                      </button>
                    ))}
                  </div>
                </div>

                {activeTab !== "compound" && (
                  <div style={{ marginBottom: "1rem" }}>
                    <label style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "block", marginBottom: "0.5rem" }}>Amount</label>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        disabled={txPending}
                        style={{
                          flex: 1, padding: "0.75rem 1rem", background: "var(--surface-raised)", border: "1px solid var(--border-color-default)",
                          color: "var(--text-heading)", fontSize: "1rem", fontFamily: "var(--font-mono)", outline: "none", opacity: txPending ? 0.6 : 1,
                        }}
                        onFocus={(e) => e.currentTarget.style.borderColor = "var(--surface-action)"}
                        onBlur={(e) => e.currentTarget.style.borderColor = "var(--border-color-default)"}
                      />
                      <button
                        onClick={() => setAmount(activeTab === "shield" ? "100" : shieldedBalance)}
                        disabled={txPending}
                        style={{ padding: "0.75rem 1rem", background: "var(--surface-elevated)", border: "1px solid var(--border-color-default)", color: "var(--text-heading)", fontSize: "0.75rem", fontWeight: 600, cursor: txPending ? "wait" : "pointer", fontFamily: "var(--font-mono)", textTransform: "uppercase" }}
                      >
                        Max
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === "compound" && (
                  <div style={{ marginBottom: "1.5rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem", background: "var(--surface-raised)", border: "1px solid var(--border-color-default)" }}>
                      <div>
                        <div style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-heading)" }}>Auto-Compound</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Reinvest rewards automatically</div>
                      </div>
                      <button
                        onClick={toggleCompound}
                        style={{
                          width: 48, height: 26, borderRadius: 13, border: "none", cursor: "pointer", position: "relative", transition: "background 0.2s",
                          background: compoundEnabled ? "#22c55e" : "var(--surface-elevated)",
                        }}
                      >
                        <div style={{
                          width: 20, height: 20, borderRadius: "50%", background: "#fff", position: "absolute", top: 3,
                          left: compoundEnabled ? 25 : 3, transition: "left 0.2s",
                        }} />
                      </button>
                    </div>
                    {compoundEnabled && (
                      <div style={{ marginTop: "1rem", padding: "1rem", background: "rgba(34, 197, 94, 0.1)", border: "1px solid rgba(34, 197, 94, 0.2)" }}>
                        <div style={{ fontSize: "0.8125rem", color: "#22c55e", fontWeight: 600 }}>Compound is active</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>Rewards will be reinvested every hour</div>
                      </div>
                    )}
                  </div>
                )}

                <button
                  onClick={activeTab === "shield" ? handleShield : activeTab === "unshield" ? handleUnshield : toggleCompound}
                  disabled={txPending}
                  className="button-primary"
                  style={{ width: "100%", height: "3rem", opacity: txPending ? 0.7 : 1 }}
                >
                  <span className="text-label-200">
                    {txPending ? "Processing..." : activeTab === "shield" ? "Shield Tokens" : activeTab === "unshield" ? "Unshield Tokens" : compoundEnabled ? "Stop Compounding" : "Start Compounding"}
                  </span>
                  {!txPending && <ArrowIcon style={{ transform: "rotate(90deg)" }} />}
                </button>

                <div style={{ marginTop: "1rem", padding: "0.75rem", background: "var(--surface-raised)", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <ShieldIcon style={{ width: 16, height: 16, color: "var(--surface-action)" }} />
                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Your balance and activity are private</span>
                </div>
              </div>

              {/* Activity */}
              <div style={{ ...card, flex: "1 1 18rem", minWidth: "18rem" }}>
                <h3 style={{ fontSize: "1rem", fontWeight: 600, color: "var(--text-heading)", marginBottom: "1rem" }}>Recent Activity</h3>

                {/* TX Result */}
                {txResult && (
                  <div style={{ marginBottom: "1rem", padding: "0.75rem", background: txResult.status === "error" ? "rgba(230,57,70,0.1)" : txResult.status === "pending" ? "rgba(251,191,36,0.1)" : "rgba(34,197,94,0.1)", border: `1px solid ${txResult.status === "error" ? "rgba(230,57,70,0.3)" : txResult.status === "pending" ? "rgba(251,191,36,0.3)" : "rgba(34,197,94,0.3)"}` }}>
                    <div style={{ fontSize: "0.8125rem", fontWeight: 600, color: txResult.status === "error" ? "#e63946" : txResult.status === "pending" ? "#fbbf24" : "#22c55e", marginBottom: "0.5rem" }}>
                      {txResult.status === "pending" ? "⏳" : txResult.status === "ok" ? "✓" : "✗"} {txResult.title}
                    </div>
                    {txResult.rows?.map((row, i) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--text-muted)", padding: "0.125rem 0" }}>
                        <span>{row.label}</span>
                        {row.hash ? (
                          <a href={`https://voyager.online/tx/${row.hash}`} target="_blank" rel="noreferrer" style={{ color: "var(--surface-action)", textDecoration: "none" }}>
                            {row.value} ↗
                          </a>
                        ) : (
                          <span style={{ color: "var(--text-heading)" }}>{row.value}</span>
                        )}
                      </div>
                    ))}
                    {txResult.note && <div style={{ fontSize: "0.6875rem", color: "var(--text-muted)", marginTop: "0.5rem", wordBreak: "break-all" }}>{txResult.note}</div>}
                  </div>
                )}

                {activity.length > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    {activity.map((entry, i) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.75rem", background: "var(--surface-raised)" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                          <ShieldIcon style={{ width: 16, height: 16, color: "var(--surface-action)" }} />
                          <div>
                            <div style={{ fontSize: "0.8125rem", color: "var(--text-heading)" }}>
                              {entry.type === "shield" ? "Shielded" : "Unshielded"} {entry.token}
                            </div>
                            <div style={{ fontSize: "0.6875rem", color: "var(--text-muted)" }}>{entry.time}</div>
                          </div>
                        </div>
                        <span style={{ fontSize: "0.8125rem", color: "var(--text-heading)" }}>
                          {entry.type === "shield" ? "+" : "-"}{entry.amount} {entry.token}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontSize: "0.8125rem", color: "var(--text-muted)", textAlign: "center", padding: "2rem" }}>No activity yet. Shield some tokens to get started.</p>
                )}
              </div>

            </div>
          </div>
        )}
      </main>

      <footer style={{ borderTop: "1px solid var(--border-color-default)", padding: "1rem 0" }}>
        <div style={{ ...wrap, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Stash — Private DeFi on Starknet</span>
          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>STRK20 Hackathon</span>
        </div>
      </footer>
    </div>
  );
}