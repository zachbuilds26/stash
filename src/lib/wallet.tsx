"use client";

import { useState, useCallback, useEffect } from "react";
import { createStore, type Store } from "@starknet-io/get-starknet-discovery";
import type { WalletWithStarknetFeatures } from "@starknet-io/get-starknet-wallet-standard/features";

interface WalletState {
  isConnected: boolean;
  isConnecting: boolean;
  address: string | null;
  chainId: string | null;
  walletName: string | null;
}

export function useWallet() {
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    isConnecting: false,
    address: null,
    chainId: null,
    walletName: null,
  });

  const [availableWallets, setAvailableWallets] = useState<WalletWithStarknetFeatures[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [store, setStore] = useState<Store | null>(null);

  useEffect(() => {
    const s: Store = createStore({ eip1193Adapters: [] });
    setStore(s);
    setAvailableWallets(s.getWallets().slice());
    const unsub = s.subscribe((next) => setAvailableWallets(next.slice()));
    return () => unsub();
  }, []);

  const openConnectModal = useCallback(() => {
    setShowModal(true);
  }, []);

  const connectWallet = useCallback(async (selectedWallet: WalletWithStarknetFeatures) => {
    setWallet((prev) => ({ ...prev, isConnecting: true }));
    try {
      // Request accounts from the wallet
      const result = await selectedWallet["starknet:-requestAccounts"]?.();
      if (!result) throw new Error("No accounts returned");

      const accounts = (result as any)?.accounts || result;
      const address = Array.isArray(accounts) ? accounts[0]?.address || accounts[0] : accounts;

      if (!address) throw new Error("No address found");

      // Get chain ID
      const chainId = await selectedWallet["starknet:requestChainId"]?.() || "starknet-mainnet";

      setWallet({
        isConnected: true,
        isConnecting: false,
        address: String(address),
        chainId: String(chainId),
        walletName: selectedWallet.name || "Starknet Wallet",
      });
      setShowModal(false);
    } catch (e) {
      console.error("Connection failed:", e);
      setWallet((prev) => ({ ...prev, isConnecting: false }));
    }
  }, []);

  const disconnect = useCallback(() => {
    setWallet({ isConnected: false, isConnecting: false, address: null, chainId: null, walletName: null });
  }, []);

  // Auto-reconnect
  useEffect(() => {
    if (!store) return;
    const wallets = store.getWallets();
    for (const w of wallets) {
      if (w["starknet:isConnected"]?.()) {
        const addr = w["starknet:account"]?.()?.address;
        if (addr) {
          setWallet({
            isConnected: true, isConnecting: false, address: String(addr),
            chainId: String(w["starknet:chainId"]?.() || "starknet-mainnet"),
            walletName: w.name || "Starknet Wallet",
          });
          break;
        }
      }
    }
  }, [store]);

  return { ...wallet, availableWallets, showModal, openConnectModal, connectWallet, disconnect, setShowModal };
}