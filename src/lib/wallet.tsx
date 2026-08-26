"use client";

import { useState, useCallback, useEffect } from "react";
import { RpcProvider, WalletAccountV6, constants as SNconstants, num, validateAndParseAddress } from "starknet";
import type { WALLET_API } from "@starknet-io/types-js";
import { createStore, type Store } from "@starknet-io/get-starknet-discovery";
import type { WalletWithStarknetFeatures } from "@starknet-io/get-starknet-wallet-standard/features";

export const STRK_TOKEN = "0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d";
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
    isConnected: false, isConnecting: false, address: null, chainId: null, walletName: null, walletAccount: null,
  });

  const [availableWallets, setAvailableWallets] = useState<WalletWithStarknetFeatures[]>([]);
  const [showModal, setShowModal] = useState(false);

  // Discover wallets
  useEffect(() => {
    const discovered: WalletWithStarknetFeatures[] = [];
    const seen = new Set<string>();

    const addWallet = (name: string, w: WalletWithStarknetFeatures) => {
      const key = name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        discovered.push(w);
      }
    };

    const store: Store = createStore({ eip1193Adapters: [] });
    for (const w of store.getWallets()) {
      addWallet(w.name, w);
    }
    const unsub = store.subscribe((next) => {
      for (const w of next) addWallet(w.name, w);
      setAvailableWallets([...discovered]);
    });

    // Also scan window.starknet and window.okxwallet
    setTimeout(() => {
      const sn = (window as any).starknet;
      if (sn) {
        const wallets = Array.isArray(sn) ? sn : [sn];
        for (const w of wallets) {
          if (w?.name) addWallet(w.name, w as any);
        }
      }
      setAvailableWallets([...discovered]);
    }, 500);

    return () => unsub();
  }, []);

  const openConnectModal = useCallback(() => {
    setShowModal(true);
  }, []);

  const connectWallet = useCallback(async (selectedWallet: WalletWithStarknetFeatures) => {
    setWallet((prev) => ({ ...prev, isConnecting: true }));

    try {
      const w = selectedWallet as any;

      // Step 1: Try to enable/activate the wallet
      if (w.enable) {
        try { await w.enable(); } catch {}
      }

      // Step 2: Get accounts - try multiple methods
      let address = "";
      const methods = [
        "starknet_requestAccounts",
        "wallet_requestAccounts",
        "eth_requestAccounts",
        "starknet_accounts",
        "eth_accounts",
      ];

      for (const method of methods) {
        try {
          if (!w.request) continue;
          const result = await w.request({ method });
          console.log(`[${method}] result:`, result);

          if (Array.isArray(result) && result.length > 0) {
            address = result[0];
            break;
          } else if (result?.accounts?.length > 0) {
            address = result.accounts[0];
            break;
          } else if (typeof result === "string" && result.startsWith("0x")) {
            address = result;
            break;
          }
        } catch (e) {
          console.log(`[${method}] failed:`, e);
        }
      }

      // Step 3: Try myAccounts / selectedAddress
      if (!address && w.account?.address) {
        address = w.account.address;
      }
      if (!address && w.selectedAddress) {
        address = w.selectedAddress;
      }

      if (!address) throw new Error("No accounts found. Is your wallet unlocked?");

      // Step 4: Validate address
      try {
        address = validateAndParseAddress(address);
      } catch {}

      // Step 5: Get chain ID
      let chainId = SNconstants.StarknetChainId.SN_MAIN;
      try {
        if (w.request) {
          const cid = await w.request({ method: "wallet_requestChainId" });
          if (cid) chainId = cid;
        }
      } catch {}

      // Step 6: Try to create WalletAccountV6 for STRK20 support
      let walletAccount: WalletAccountV6 | null = null;
      try {
        walletAccount = await WalletAccountV6.connect(mainnetProvider, selectedWallet);
        console.log("WalletAccountV6 created:", walletAccount);
      } catch (e) {
        console.log("WalletAccountV6 failed (STRK20 not available):", e);
      }

      // Step 7: Set connected state
      setWallet({
        isConnected: true,
        isConnecting: false,
        address,
        chainId,
        walletName: w.name || selectedWallet.name,
        walletAccount,
      });
      setShowModal(false);

    } catch (e: any) {
      console.error("Wallet connection error:", e);
      alert("Connection failed: " + (e?.message ?? String(e)));
      setWallet((prev) => ({ ...prev, isConnecting: false }));
    }
  }, []);

  const disconnect = useCallback(() => {
    setWallet({ isConnected: false, isConnecting: false, address: null, chainId: null, walletName: null, walletAccount: null });
  }, []);

  return { ...wallet, availableWallets, showModal, openConnectModal, connectWallet, disconnect, setShowModal };
}