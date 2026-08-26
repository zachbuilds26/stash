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

  // Discover wallets: combine starknet-discovery with manual scan
  useEffect(() => {
    const discovered: WalletWithStarknetFeatures[] = [];
    const seen = new Set<string>();

    const addWallet = (name: string, wallet: WalletWithStarknetFeatures) => {
      const key = name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        discovered.push(wallet);
      }
    };

    // 1. Starknet discovery store (catches starknet-flavored wallets)
    const store: Store = createStore({ eip1193Adapters: [] });
    for (const w of store.getWallets()) {
      addWallet(w.name, w);
    }
    const unsub = store.subscribe((next) => {
      for (const w of next) addWallet(w.name, w);
      setAvailableWallets([...discovered]);
    });

    // 2. Manual scan: check window.okxwallet
    const scan = async () => {
      const sn = (window as any).starknet;
      if (sn) {
        const wallets = Array.isArray(sn) ? sn : [sn];
        for (const w of wallets) {
          if (w?.name) addWallet(w.name, w as any);
        }
      }

      // Check window.okxwallet specifically
      const okx = (window as any).okxwallet;
      if (okx?.starknet) {
        const name = okx.starknet.name || "OKX Wallet";
        addWallet(name, okx.starknet as any);
      }

      setAvailableWallets([...discovered]);
    };

    // Run scan after a small delay to let wallets inject
    const timer = setTimeout(scan, 300);

    return () => {
      unsub();
      clearTimeout(timer);
    };
  }, []);

  const openConnectModal = useCallback(() => {
    setShowModal(true);
  }, []);

  const connectWallet = useCallback(async (selectedWallet: WalletWithStarknetFeatures) => {
    setWallet((prev) => ({ ...prev, isConnecting: true }));

    try {
      // Try enabling the wallet
      const w = selectedWallet as any;
      if (w.enable) {
        try { await w.enable(); } catch {}
      }

      // Try WalletAccountV6.connect
      let myWA: WalletAccountV6;
      try {
        myWA = await WalletAccountV6.connect(mainnetProvider, selectedWallet);
      } catch {
        // Fallback: try to get accounts via request
        let address = "";
        if (w.request) {
          try {
            const accounts = await w.request({ method: "starknet_requestAccounts" });
            address = Array.isArray(accounts) ? accounts[0] : accounts;
          } catch {
            try {
              const accounts = await w.request({ method: "wallet_requestAccounts" });
              address = Array.isArray(accounts) ? accounts[0] : accounts?.accounts?.[0] || "";
            } catch {}
          }
        }

        if (!address) {
          // Try starknet_accounts
          try {
            const accounts = await w.request({ method: "starknet_accounts" });
            address = Array.isArray(accounts) ? accounts[0] : accounts?.accounts?.[0] || "";
          } catch {}
        }

        if (!address) throw new Error("Could not get wallet address");

        // Create a minimal wallet account without WalletAccountV6
        address = validateAndParseAddress(address);

        setWallet({
          isConnected: true, isConnecting: false,
          address, chainId: SNconstants.StarknetChainId.SN_MAIN,
          walletName: w.name || selectedWallet.name, walletAccount: null,
        });
        setShowModal(false);
        return;
      }

      // WalletAccountV6 connected - get accounts
      const result = await (selectedWallet as any).request({ method: "starknet_requestAccounts" }).catch(async () => {
        return await (selectedWallet as any).request({ method: "wallet_requestAccounts" });
      });

      let address = "";
      if (typeof result === "string") {
        throw new Error("Wallet returned invalid format");
      }
      if (Array.isArray(result)) {
        address = validateAndParseAddress(result[0]);
      } else if (result?.accounts) {
        address = validateAndParseAddress(result.accounts[0]);
      } else if (myWA.address) {
        address = validateAndParseAddress(myWA.address);
      }

      if (!address) throw new Error("Could not get address from wallet");

      let chainId = SNconstants.StarknetChainId.SN_MAIN;
      try {
        const cid = await (selectedWallet as any).request({ method: "wallet_requestChainId" });
        chainId = cid;
      } catch {}

      setWallet({
        isConnected: true, isConnecting: false,
        address, chainId, walletName: selectedWallet.name, walletAccount: myWA,
      });
      setShowModal(false);
    } catch (e: any) {
      console.error("Connection failed:", e?.message ?? e);
      setWallet((prev) => ({ ...prev, isConnecting: false }));
    }
  }, []);

  const disconnect = useCallback(() => {
    setWallet({ isConnected: false, isConnecting: false, address: null, chainId: null, walletName: null, walletAccount: null });
  }, []);

  // Auto-reconnect: check if any wallet is already authorized
  useEffect(() => {
    const reconnect = async () => {
      const sn = (window as any).starknet;
      if (!sn) return;
      const wallets = Array.isArray(sn) ? sn : [sn];
      for (const w of wallets) {
        try {
          if (w.request) {
            const accounts = await w.request({ method: "starknet_accounts" });
            const addr = Array.isArray(accounts) ? accounts[0] : accounts?.accounts?.[0];
            if (addr) {
              // Reconnect with this wallet
              connectWallet(w);
              return;
            }
          }
        } catch {}
      }
    };
    reconnect();
  }, [connectWallet]);

  return { ...wallet, availableWallets, showModal, openConnectModal, connectWallet, disconnect, setShowModal };
}