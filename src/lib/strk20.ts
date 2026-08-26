import { num, shortString } from "starknet";
import type { WALLET_API } from "@starknet-io/types-js";
import type { WalletAccountV6 } from "starknet";

// STRK token address on Starknet mainnet
export const STRK_TOKEN = "0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d";
export const ETH_TOKEN = "0x049d36570d4e46f48e99674bd3fcc84644ddd6b96f7c741b1562b82f9e004dc7";
export const USDC_TOKEN = "0x053c91253bc9682c04929ca02ed00b3e423f6710d2ee7e0d5ebb06f3ecf368a8";

export type TokenInfo = {
  symbol: string;
  address: string;
  decimals: number;
  color: string;
  icon: string;
};

export const TOKENS: TokenInfo[] = [
  { symbol: "STRK", address: STRK_TOKEN, decimals: 18, color: "#e63946", icon: "S" },
  { symbol: "ETH", address: ETH_TOKEN, decimals: 18, color: "#627eea", icon: "E" },
  { symbol: "USDC", address: USDC_TOKEN, decimals: 6, color: "#2775ca", icon: "U" },
];

// Format a felt amount (18 decimals) as human string
export function fmtAmount(amount: bigint, decimals: number): string {
  const whole = amount / BigInt(10 ** decimals);
  const frac = (amount % BigInt(10 ** decimals)).toString().padStart(decimals, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : `${whole}`;
}

// Parse human amount string to bigint
export function parseAmount(amount: string, decimals: number): bigint {
  if (!amount || amount === "0") return 0n;
  const parts = amount.split(".");
  const whole = BigInt(parts[0] || "0");
  const frac = parts[1] ? BigInt(parts[1].padEnd(decimals, "0").slice(0, decimals)) : 0n;
  return whole * BigInt(10 ** decimals) + frac;
}

// Shorten hex for display
export function shortHex(h: string): string {
  const hex = num.toHex(h);
  return hex.length <= 13 ? hex : `${hex.slice(0, 7)}...${hex.slice(-4)}`;
}

// Pretty status
function prettyStatus(finality?: string, exec?: string): string {
  const f = finality === "ACCEPTED_ON_L2" ? "Accepted on L2"
    : finality === "ACCEPTED_ON_L1" ? "Accepted on L1"
    : finality === "RECEIVED" ? "Received"
    : finality ?? "";
  const e = exec === "SUCCEEDED" ? "Succeeded" : exec === "REVERTED" ? "Reverted" : "";
  return [f, e].filter(Boolean).join(" · ") || "Confirmed";
}

export type TxResult = {
  status: "pending" | "ok" | "error";
  title: string;
  txHash?: string;
  rows?: { label: string; value: string; hash?: string }[];
  note?: string;
};

// Submit STRK20 action via WalletAccountV6
export async function submitStrk20Action(
  walletAccount: WalletAccountV6,
  actions: WALLET_API.STRK20_ACTION[],
  amountLabel: string,
  provider: any,
): Promise<TxResult> {
  let txH: string;
  try {
    const r = await walletAccount.strk20InvokeTransaction(actions);
    txH = r.transaction_hash;
  } catch (error: any) {
    return {
      status: "error",
      title: "Transaction failed",
      note: error?.message ?? String(error),
    };
  }

  // Wait for confirmation
  try {
    const txR = await provider.waitForTransaction(txH, {
      retries: 400,
      retryInterval: 3000,
    });
    const r = txR?.value ?? txR;
    const exec: string | undefined = r?.execution_status;
    const finality: string | undefined = r?.finality_status;
    const reverted = exec === "REVERTED";
    const feeRaw = r?.actual_fee?.amount ?? r?.actual_fee;
    let feeStr = "";
    try { if (feeRaw) feeStr = `${fmtAmount(num.toBigInt(feeRaw), 18)} STRK`; } catch {}

    return {
      status: reverted ? "error" : "ok",
      title: reverted ? "Transaction reverted" : "Transaction confirmed",
      txHash: txH,
      rows: [
        { label: "Amount", value: amountLabel },
        { label: "Status", value: prettyStatus(finality, exec) },
        ...(feeStr ? [{ label: "Network fee", value: feeStr }] : []),
        { label: "Transaction", value: shortHex(txH), hash: txH },
      ],
    };
  } catch (error: any) {
    return {
      status: "pending",
      title: "Transaction submitted (waiting for confirmation...)",
      txHash: txH,
      rows: [
        { label: "Amount", value: amountLabel },
        { label: "Transaction", value: shortHex(txH), hash: txH },
      ],
      note: error?.message,
    };
  }
}

// Shield tokens into the privacy pool
export async function shieldTokens(
  walletAccount: WalletAccountV6,
  tokenAddress: string,
  amount: bigint,
  provider: any,
): Promise<TxResult> {
  const actions: WALLET_API.STRK20_ACTION[] = [
    { type: "deposit", token: tokenAddress, amount: num.toHex(amount) },
  ];
  const token = TOKENS.find((t) => t.address === tokenAddress);
  const label = `${fmtAmount(amount, token?.decimals ?? 18)} ${token?.symbol ?? "?"}`;
  return submitStrk20Action(walletAccount, actions, label, provider);
}

// Unshield tokens from the privacy pool
export async function unshieldTokens(
  walletAccount: WalletAccountV6,
  tokenAddress: string,
  amount: bigint,
  recipient: string,
  provider: any,
): Promise<TxResult> {
  const actions: WALLET_API.STRK20_ACTION[] = [
    { type: "withdraw", token: tokenAddress, amount: num.toHex(amount), recipient },
  ];
  const token = TOKENS.find((t) => t.address === tokenAddress);
  const label = `${fmtAmount(amount, token?.decimals ?? 18)} ${token?.symbol ?? "?"}`;
  return submitStrk20Action(walletAccount, actions, label, provider);
}

// Query shielded balances
export async function queryBalances(walletAccount: WalletAccountV6): Promise<TxResult> {
  try {
    const r = await walletAccount.strk20Balances([]);
    const data = r?.value ?? r;
    const arr = Array.isArray(data) ? data : [];
    if (!arr.length) {
      return { status: "ok", title: "No shielded balances", note: "This account holds nothing in the privacy pool yet." };
    }
    const rows = arr.map((b: any) => {
      const token = b?.token ?? b?.token_address ?? b?.[0];
      const amount = b?.amount ?? b?.balance ?? b?.[1];
      const tokenInfo = TOKENS.find((t) => t.address === token);
      const decimals = tokenInfo?.decimals ?? 18;
      const symbol = tokenInfo?.symbol ?? shortHex(token);
      let amtStr = "?";
      try { amtStr = `${fmtAmount(num.toBigInt(amount), decimals)} ${symbol}`; } catch { amtStr = String(amount); }
      return { label: symbol, value: amtStr };
    });
    return { status: "ok", title: "Shielded balances", rows };
  } catch (error: any) {
    return { status: "error", title: "Failed to query balances", note: error?.message };
  }
}