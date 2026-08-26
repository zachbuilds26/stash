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
    const { connect } = await import("get-starknet");
    const discovered = await connect({ modalMode: "neverAsk" });
    if (discovered) {
      setAvailableWallets([discovered]);
      return [discovered];
    }
    setAvailableWallets([]);
    return [];
  }, []);

  const openConnectModal = useCallback(async () => {
    await discoverWallets();
    setShowModal(true);
  }, [discoverWallets]);

  const connectWallet = useCallback(async (walletObj: any) => {
    setWallet((prev) => ({ ...prev, isConnecting: true }));
    try {
      if (walletObj.enable) {
        await walletObj.enable();
      }
      const address = walletObj.account?.getAddress
        ? await walletObj.account.getAddress()
        : (await walletObj.request({ method: "wallet_requestAccounts" }))[0];
      const chainId = walletObj.account?.getChainId
        ? await walletObj.account.getChainId()
        : await walletObj.request({ method: "wallet_requestChainId" });

      setWallet({
        isConnected: true,
        isConnecting: false,
        address,
        chainId,
        walletName: walletObj.name || "Starknet Wallet",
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

  useEffect(() => {
    const reconnect = async () => {
      try {
        const { connect } = await import("get-starknet");
        const auto = await connect({ modalMode: "neverAsk" });
        if (auto?.account?.getAddress) {
          const address = await auto.account.getAddress();
          if (address) {
            setWallet({
              isConnected: true, isConnecting: false, address,
              chainId: auto.chainId || "starknet-mainnet",
              walletName: auto.name || "Starknet Wallet",
            });
          }
        }
      } catch {}
    };
    reconnect();
  }, []);

  return { ...wallet, availableWallets, showModal, openConnectModal, connectWallet, disconnect, setShowModal };
}