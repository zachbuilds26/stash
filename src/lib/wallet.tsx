"use client";

import { useState, useCallback, useEffect } from "react";
import { RpcProvider, WalletAccountV6, constants as SNconstants, num, validateAndParseAddress } from "starknet";
import type { WALLET_API } from "@starknet-io/types-js";
import { createStore, type Store } from "@starknet-io/get-starknet-discovery";
import type { WalletWithStarknetFeatures } from "@starknet-io/get-starknet-wallet-standard/features";

// Normalize wallet identifiers for matching
function normalizeId(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

// STRK token address on Starknet mainnet
export const STRK_TOKEN = "0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d";

// Frontend provider - mainnet RPC
export const mainnetProvider = new RpcProvider({
  nodeUrl: "https://starknet-mainnet.public.blastapi.io/rpc/v0_7",
});

export interface WalletState {
  isConnected: boolean;
  isConnecting: boolean;
  address: string | null;
  chainId: string | null;
  walletName: string | null;
  walletAccount: WalletAccountV6 | null;
}

export function useWallet() {
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    isConnecting: false,
    address: null,
    chainId: null,
    walletName: null,
    walletAccount: null,
  });

  const [availableWallets, setAvailableWallets] = useState<WalletWithStarknetFeatures[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [store, setStore] = useState<Store | null>(null);

  // Create discovery store once on mount
  useEffect(() => {
    const s: Store = createStore({ eip1193Adapters: [] });
    setStore(s);
    setAvailableWallets(s.getWallets().slice());
    const unsub = s.subscribe((next) => setAvailableWallets(next.slice()));
    return () => unsub();
  }, []);

  // Filter out MetaMask and Braavos
  const pickable = availableWallets.filter((w) => {
    const id = normalizeId(w.name);
    return !id.includes("metamask") && !id.includes("braavos");
  });

  const openConnectModal = useCallback(() => {
    setShowModal(true);
  }, []);

  const connectWallet = useCallback(async (selectedWallet: WalletWithStarknetFeatures) => {
    setWallet((prev) => ({ ...prev, isConnecting: true }));

    try {
      // Connect using WalletAccountV6 (same pattern as starter kit)
      const myWA = await WalletAccountV6.connect(mainnetProvider, selectedWallet);

      // Request accounts
      const result = await (selectedWallet as any).request({ method: "wallet_requestAccounts" });
      let address = "";
      if (typeof result === "string") {
        throw new Error("Wallet not compatible");
      }
      if (Array.isArray(result)) {
        address = validateAndParseAddress(result[0]);
      } else if (result?.accounts) {
        address = validateAndParseAddress(result.accounts[0]);
      }

      // Get chain ID
      let chainId = SNconstants.StarknetChainId.SN_MAIN;
      try {
        const cid = await (selectedWallet as any).request({ method: "wallet_requestChainId" });
        chainId = cid;
      } catch {}

      setWallet({
        isConnected: true,
        isConnecting: false,
        address,
        chainId,
        walletName: selectedWallet.name,
        walletAccount: myWA,
      });
      setShowModal(false);
    } catch (e: any) {
      console.error("Connection failed:", e);
      setWallet((prev) => ({ ...prev, isConnecting: false, isConnecting: false }));
    }
  }, []);

  const disconnect = useCallback(() => {
    setWallet({
      isConnected: false, isConnecting: false,
      address: null, chainId: null, walletName: null, walletAccount: null,
    });
  }, []);

  // Auto-reconnect on load
  useEffect(() => {
    const reconnect = async () => {
      if (!store) return;
      const wallets = store.getWallets();
      for (const w of wallets) {
        const id = normalizeId(w.name);
        if (id.includes("metamask") || id.includes("braavos")) continue;
        try {
          const accounts = await (w as any).request({ method: "eth_accounts" });
          if (accounts?.[0]) {
            await connectWallet(w);
            break;
          }
        } catch {}
      }
    };
    reconnect();
  }, [store, connectWallet]);

  return { ...wallet, availableWallets: pickable, showModal, openConnectModal, connectWallet, disconnect, setShowModal };
}