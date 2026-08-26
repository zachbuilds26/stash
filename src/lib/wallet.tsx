"use client";

import { useState, useCallback, useEffect } from "react";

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

  const [availableWallets, setAvailableWallets] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);

  const discoverWallets = useCallback(async () => {
    const wallets: any[] = [];

    // 1. get-starknet native wallets
    try {
      const { connect } = await import("get-starknet");
      const discovered = await connect({ modalMode: "neverAsk" });
      if (discovered) wallets.push({ provider: discovered, name: discovered.name || "Starknet Wallet", source: "starknet" });
    } catch {}

    // 2. Scan window for ANY injected provider
    if (typeof window !== "undefined") {
      const seen = new Set<string>();

      // Check ethereum providers array (EIP-6963 / CAIP)
      const eth = window.ethereum as any;
      if (eth) {
        // Single provider
        if (eth.isMetaMask && !seen.has("MetaMask")) { seen.add("MetaMask"); wallets.push({ provider: eth, name: "MetaMask", source: "evm" }); }
        if (eth.isOkxWallet && !seen.has("OKX Wallet")) { seen.add("OKX Wallet"); wallets.push({ provider: eth, name: "OKX Wallet", source: "evm" }); }
        if (eth.isCoinbaseWallet && !seen.has("Coinbase Wallet")) { seen.add("Coinbase Wallet"); wallets.push({ provider: eth, name: "Coinbase Wallet", source: "evm" }); }

        // Multiple providers (EIP-6963)
        if (eth.providers && Array.isArray(eth.providers)) {
          for (const p of eth.providers) {
            const n = p.name || p.info?.name || "Unknown Wallet";
            if (!seen.has(n)) { seen.add(n); wallets.push({ provider: p, name: n, source: "evm" }); }
          }
        }
      }

      // OKX wallet
      const okx = (window as any).okxwallet;
      if (okx && !seen.has("OKX Wallet")) {
        seen.add("OKX Wallet");
        wallets.push({ provider: okx, name: "OKX Wallet", source: "evm" });
      }
    }

    setAvailableWallets(wallets);
    return wallets;
  }, []);

  const openConnectModal = useCallback(async () => {
    await discoverWallets();
    setShowModal(true);
  }, [discoverWallets]);

  const connectWallet = useCallback(async (walletObj: any) => {
    setWallet((prev) => ({ ...prev, isConnecting: true }));
    try {
      const provider = walletObj.provider;
      const name = walletObj.name;
      let address = "";
      let chainId = "";

      // Try Starknet methods first
      if (provider.account?.getAddress) {
        try { address = await provider.account.getAddress(); } catch {}
      }
      if (provider.account?.getChainId) {
        try { chainId = await provider.account.getChainId(); } catch {}
      }

      // Fallback to EVM methods
      if (!address && provider.request) {
        try {
          const accounts = await provider.request({ method: "eth_requestAccounts" });
          address = accounts?.[0] || "";
          const chain = await provider.request({ method: "eth_chainId" });
          chainId = chain || "";
        } catch {}
      }

      // Try enabling
      if (!address && provider.enable) {
        try {
          await provider.enable();
          if (provider.account?.getAddress) address = await provider.account.getAddress();
        } catch {}
      }

      if (!address) throw new Error("Could not get address");

      setWallet({ isConnected: true, isConnecting: false, address, chainId, walletName: name });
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
    const reconnect = async () => {
      try {
        const { connect } = await import("get-starknet");
        const auto = await connect({ modalMode: "neverAsk" });
        if (auto?.account?.getAddress) {
          const address = await auto.account.getAddress();
          if (address) {
            setWallet({ isConnected: true, isConnecting: false, address, chainId: auto.chainId || "starknet-mainnet", walletName: auto.name || "Starknet Wallet" });
          }
        }
      } catch {}
    };
    reconnect();
  }, []);

  return { ...wallet, availableWallets, showModal, openConnectModal, connectWallet, disconnect, setShowModal };
}