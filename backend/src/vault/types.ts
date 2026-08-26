export interface VaultDeposit {
  userAddress: string;
  amount: string;
  tokenAddress: string;
  txHash: string;
  timestamp: number;
}

export interface VaultWithdrawal {
  userAddress: string;
  shares: string;
  txHash: string;
  timestamp: number;
}

export interface VaultBalance {
  userAddress: string;
  shares: string;
  underlyingAmount: string;
}

export interface CompoundResult {
  userAddress: string;
  rewardsClaimed: string;
  reshielded: string;
  txHash: string;
  timestamp: number;
}

export interface VaultConfig {
  rpcUrl: string;
  poolAddress: string;
  minCompoundAmount: string;
}