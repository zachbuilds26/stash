"use client";

import { useState, useCallback, useEffect } from "react";

interface WalletState {
  isConnected: boolean;
  isConnecting: boolean;
  address: string | null;
  chainId: string | null;
  walletName: string | null;
}

declare global {
  interface Window {
    starknet?: any;
    okxwallet?: any;
    ethereum?: any;
  }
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

    // Check for Starknet-native wallets via get-starknet
    try {
      const { connect } = await import("get-starknet");
      const discovered = await connect({ modalMode: "neverAsk" });
      if (discovered) {
        wallets.push({ ...discovered, _type: "starknet-native", _name: discovered.name || "Starknet Wallet" });
      }
    } catch (e) {
      // get-starknet not available or no wallets
    }

    // Check window.starknet (legacy)
    if (typeof window !== "undefined") {
      if (window.starknet) {
        const sn = Array.isArray(window.starknet) ? window.starknet : [window.starknet];
        for (const w of sn) {
          if (!wallets.find((x) => x._name === w.name)) {
            wallets.push({ ...w, _type: "starknet-legacy", _name: w.name || "Starknet Wallet" });
          }
        }
      }

      // OKX Wallet
      if (window.okxwallet) {
        // OKX has both EVM and Starknet
        if (window.okxwallet.starknet) {
          wallets.push({ ...window.okxwallet.starknet, _type: "okx-starknet", _name: "OKX Wallet" });
        }
        // Also add as generic EVM that might support Starknet
        if (!wallets.find((w) => w._name === "OKX Wallet")) {
          wallets.push({ ...window.okxwallet, _type: "okx-evm", _name: "OKX Wallet" });
        }
      }

      // MetaMask (if it has Starknet snap)
      if (window.ethereum?.isMetaMask) {
        wallets.push({ ...window.ethereum, _type: "metamask", _name: "MetaMask" });
      }

      // Coinbase Wallet
      if (window.ethereum?.isCoinbaseWallet) {
        wallets.push({ ...window.ethereum, _type: "coinbase", _name: "Coinbase Wallet" });
      }
    }

    setAvailableWallets(wallets);
    return wallets;
  }, []);

  const openConnectModal = useCallback(async () => {
    const wallets = await discoverWallets();
    setShowModal(true);
  }, [discoverWallets]);

  const connectWallet = useCallback(async (walletObj: any) => {
    setWallet((prev) => ({ ...prev, isConnecting: true }));

    try {
      let address: string = "";
      let chainId: string = "";
      const name = walletObj._name || walletObj.name || "Wallet";

      // Starknet-native wallets (get-starknet style)
      if (walletObj._type === "starknet-native" || walletObj._type === "starknet-legacy") {
        if (walletObj.enable) {
          await walletObj.enable();
        }
        if (walletObj.account?.getAddress) {
          address = await walletObj.account.getAddress();
          chainId = await walletObj.account.getChainId();
        } else if (walletObj.request) {
          const accounts = await walletObj.request({ method: "wallet_requestAccounts" });
          address = accounts[0];
          chainId = await walletObj.request({ method: "wallet_requestChainId" });
        }
      }

      // OKX Starknet
      else if (walletObj._type === "okx-starknet") {
        if (walletObj.enable) {
          await walletObj.enable();
        }
        if (walletObj.account?.getAddress) {
          address = await walletObj.account.getAddress();
        } else if (walletObj.request) {
          const accounts = await walletObj.request({ method: "starknet_requestAccounts" });
          address = accounts[0];
        }
        chainId = "starknet-mainnet";
      }

      // OKX EVM / MetaMask / Coinbase — try to get accounts and derive Starknet address
      else if (walletObj._type === "okx-evm" || walletObj._type === "metamask" || walletObj._type === "coinbase") {
        if (walletObj.request) {
          const accounts = await walletObj.request({ method: "eth_requestAccounts" });
          address = accounts[0];
          const chain = await walletObj.request({ method: "eth_chainId" });
          chainId = chain;
        }
      }

      // Generic fallback
      else {
        if (walletObj.enable) {
          await walletObj.enable();
        }
        if (walletObj.request) {
          try {
            const accounts = await walletObj.request({ method: "wallet_requestAccounts" });
            address = accounts[0];
          } catch {
            const accounts = await walletObj.request({ method: "eth_requestAccounts" });
            address = accounts[0];
          }
        }
        if (walletObj.account?.getAddress) {
          address = await walletObj.account.getAddress();
        }
      }

      if (!address) throw new Error("Could not get address");

      setWallet({
        isConnected: true,
        isConnecting: false,
        address,
        chainId,
        walletName: name,
      });
      setShowModal(false);
    } catch (e) {
      console.error("Connection failed:", e);
      setWallet((prev) => ({ ...prev, isConnecting: false }));
    }
  }, []);

  const disconnect = useCallback(() => {
    setWallet({
      isConnected: false,
      isConnecting: false,
      address: null,
      chainId: null,
      walletName: null,
    });
  }, []);

  // Auto-reconnect on load
  useEffect(() => {
    const reconnect = async () => {
      if (typeof window === "undefined") return;

      // Check OKX
      if (window.okxwallet?.starknet) {
        try {
          const accounts = await window.okxwallet.starknet.request({ method: "starknet_requestAccounts" });
          if (accounts?.[0]) {
            setWallet({
              isConnected: true,
              isConnecting: false,
              address: accounts[0],
              chainId: "starknet-mainnet",
              walletName: "OKX Wallet",
            });
            return;
          }
        } catch {}
      }

      // Check generic starknet
      if (window.starknet) {
        const sn = Array.isArray(window.starknet) ? window.starknet[0] : window.starknet;
        try {
          if (sn.isConnected || sn.account?.address) {
            const addr = sn.account?.address || await sn.account?.getAddress();
            if (addr) {
              setWallet({
                isConnected: true,
                isConnecting: false,
                address: addr,
                chainId: sn.chainId || "starknet-mainnet",
                walletName: sn.name || "Starknet Wallet",
              });
            }
          }
        } catch {}
      }
    };
    reconnect();
  }, []);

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