"use client";

import { useState, useEffect, useCallback } from "react";
import { connect, StarknetWalletConnector } from "get-starknet";

interface WalletState {
  isConnected: boolean;
  isConnecting: boolean;
  address: string | null;
  connector: StarknetWalletConnector | null;
  chainId: string | null;
}

export function useWallet() {
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    isConnecting: false,
    address: null,
    connector: null,
    chainId: null,
  });

  const [availableWallets, setAvailableWallets] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);

  const discoverWallets = useCallback(async () => {
    try {
      const discovered = await connect({ modalMode: "neverAsk" });
      if (discovered) {
        setAvailableWallets([discovered]);
      }
    } catch (e) {
      console.log("No wallets found via get-starknet, trying window.starknet");
      if (typeof window !== "undefined" && (window as any).starknet) {
        const sn = (window as any).starknet;
        const wallets = Array.isArray(sn) ? sn : [sn];
        setAvailableWallets(wallets);
      }
    }
  }, []);

  const openConnectModal = useCallback(async () => {
    await discoverWallets();
    setShowModal(true);
  }, [discoverWallets]);

  const connectWallet = useCallback(async (walletObj: any) => {
    setWallet((prev) => ({ ...prev, isConnecting: true }));
    try {
      let address: string;
      let chainId: string;

      if (walletObj.enable) {
        await walletObj.enable();
        address = await walletObj.account.getAddress();
        chainId = await walletObj.account.getChainId();
      } else if (walletObj.request) {
        const accounts = await walletObj.request({ method: "wallet_requestAccounts" });
        address = accounts[0];
        chainId = await walletObj.request({ method: "wallet_requestChainId" });
      } else {
        throw new Error("Unknown wallet format");
      }

      setWallet({
        isConnected: true,
        isConnecting: false,
        address,
        connector: walletObj,
        chainId,
      });
      setShowModal(false);
    } catch (e) {
      console.error("Connection failed:", e);
      setWallet((prev) => ({ ...prev, isConnecting: false }));
    }
  }, []);

  const disconnect = useCallback(() => {
    if (wallet.connector?.disconnect) {
      wallet.connector.disconnect();
    }
    setWallet({
      isConnected: false,
      isConnecting: false,
      address: null,
      connector: null,
      chainId: null,
    });
  }, [wallet.connector]);

  return {
    ...wallet,
    availableWallets,
    showModal,
    openConnectModal,
    connectWallet,
    disconnect,
    setShowModal,
  };
}