"use client";

import { useState, useCallback, useEffect } from "react";

interface WalletState {
  isConnected: boolean;
  isConnecting: boolean;
  address: string | null;
  chainId: string | null;
  walletName: string | null;
}

interface DetectedWallet {
  name: string;
  provider: any;
  icon?: string;
}

export function useWallet() {
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    isConnecting: false,
    address: null,
    chainId: null,
    walletName: null,
  });

  const [availableWallets, setAvailableWallets] = useState<DetectedWallet[]>([]);
  const [showModal, setShowModal] = useState(false);

  // Detect all wallets in browser
  const discoverWallets = useCallback(async () => {
    if (typeof window === "undefined") return [];

    const wallets: DetectedWallet[] = [];
    const seen = new Set<string>();

    const addWallet = (name: string, provider: any) => {
      if (!seen.has(name) && provider) {
        seen.add(name);
        wallets.push({ name, provider });
      }
    };

    // 1. Check window.ethereum (EIP-6963 providers array)
    const eth = window.ethereum as any;
    if (eth?.providers && Array.isArray(eth.providers)) {
      for (const p of eth.providers) {
        const name = p.name || p.info?.name || p._metamask?.isMetaMask ? "MetaMask" : null;
        if (name) addWallet(name, p);
      }
    }

    // 2. Check single ethereum provider
    if (eth) {
      if (eth.isMetaMask) addWallet("MetaMask", eth);
      else if (eth.isOkxWallet || eth._isOkxWallet) addWallet("OKX Wallet", eth);
      else if (eth.isCoinbaseWallet) addWallet("Coinbase Wallet", eth);
      else if (eth.isBraveWallet) addWallet("Brave Wallet", eth);
      else if (eth.isPhantom) addWallet("Phantom", eth);
      else addWallet("Browser Wallet", eth);
    }

    // 3. Check OKX wallet
    if ((window as any).okxwallet) {
      const okx = (window as any).okxwallet;
      if (okx.starknet) addWallet("OKX Wallet (Starknet)", okx.starknet);
      if (!seen.has("OKX Wallet")) addWallet("OKX Wallet", okx);
    }

    // 4. Check starknet object
    const sn = (window as any).starknet;
    if (sn) {
      const arr = Array.isArray(sn) ? sn : [sn];
      for (const w of arr) {
        const name = w.name || "Starknet Wallet";
        addWallet(name, w);
      }
    }

    setAvailableWallets(wallets);
    return wallets;
  }, []);

  const openConnectModal = useCallback(async () => {
    await discoverWallets();
    setShowModal(true);
  }, [discoverWallets]);

  const connectWallet = useCallback(async (wallet: DetectedWallet) => {
    setWallet((prev) => ({ ...prev, isConnecting: true }));

    try {
      const provider = wallet.provider;
      let address = "";
      let chainId = "";

      // Try enabling first
      if (provider.enable) {
        try { await provider.enable(); } catch {}
      }

      // Try starknet methods
      if (provider.account?.getAddress) {
        try { address = await provider.account.getAddress(); } catch {}
      }
      if (provider.account?.getChainId) {
        try { chainId = await provider.account.getChainId(); } catch {}
      }

      // Try request methods
      if (!address && provider.request) {
        try {
          const accounts = await provider.request({ method: "eth_requestAccounts" });
          address = accounts?.[0] || "";
          const chain = await provider.request({ method: "eth_chainId" });
          chainId = chain || "";
        } catch {
          try {
            const accounts = await provider.request({ method: "wallet_requestAccounts" });
            address = accounts?.[0] || "";
          } catch {}
        }
      }

      // Try starknet_requestAccounts
      if (!address && provider.request) {
        try {
          const accounts = await provider.request({ method: "starknet_requestAccounts" });
          address = Array.isArray(accounts) ? accounts[0] : accounts;
        } catch {}
      }

      if (!address) throw new Error("Could not get wallet address");

      setWallet({
        isConnected: true,
        isConnecting: false,
        address,
        chainId: chainId || "starknet-mainnet",
        walletName: wallet.name,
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

  // Auto-reconnect on load
  useEffect(() => {
    const reconnect = async () => {
      const wallets = await discoverWallets();
      for (const w of wallets) {
        try {
          const provider = w.provider;
          if (provider.request) {
            const accounts = await provider.request({ method: "eth_accounts" });
            if (accounts?.[0]) {
              const chain = await provider.request({ method: "eth_chainId" }).catch(() => "starknet-mainnet");
              setWallet({
                isConnected: true, isConnecting: false,
                address: accounts[0], chainId: chain, walletName: w.name,
              });
              break;
            }
          }
        } catch {}
      }
    };
    reconnect();
  }, [discoverWallets]);

  return { ...wallet, availableWallets, showModal, openConnectModal, connectWallet, disconnect, setShowModal };
}