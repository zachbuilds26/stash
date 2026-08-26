import { RpcProvider, Contract, Account } from 'starknet';
import Database from 'better-sqlite3';
import { VaultDeposit, VaultWithdrawal, VaultBalance, CompoundResult, VaultConfig } from './types';

export class VaultService {
  private provider: RpcProvider;
  private poolAddress: string;
  private minCompoundAmount: string;
  private db: Database.Database;

  constructor(config: VaultConfig) {
    this.provider = new RpcProvider({ nodeUrl: config.rpcUrl });
    this.poolAddress = config.poolAddress;
    this.minCompoundAmount = config.minCompoundAmount;
    this.db = new Database('stash.db');
    this.initDatabase();
  }

  private initDatabase() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS vault_deposits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_address TEXT NOT NULL,
        amount TEXT NOT NULL,
        token_address TEXT NOT NULL,
        tx_hash TEXT NOT NULL,
        timestamp INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS vault_withdrawals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_address TEXT NOT NULL,
        shares TEXT NOT NULL,
        tx_hash TEXT NOT NULL,
        timestamp INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS vault_balances (
        user_address TEXT PRIMARY KEY,
        shares TEXT NOT NULL DEFAULT '0',
        underlying_amount TEXT NOT NULL DEFAULT '0'
      );
    `);
  }

  async deposit(userAddress: string, amount: string, tokenAddress: string): Promise<VaultDeposit> {
    const txHash = await this.executeShield(userAddress, amount, tokenAddress);
    
    const stmt = this.db.prepare(`
      INSERT INTO vault_deposits (user_address, amount, token_address, tx_hash, timestamp)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(userAddress, amount, tokenAddress, txHash, Date.now());

    await this.updateBalance(userAddress, amount);

    return {
      userAddress,
      amount,
      tokenAddress,
      txHash,
      timestamp: Date.now()
    };
  }

  async withdraw(userAddress: string, shares: string): Promise<VaultWithdrawal> {
    const txHash = await this.executeUnshield(userAddress, shares);
    
    const stmt = this.db.prepare(`
      INSERT INTO vault_withdrawals (user_address, shares, tx_hash, timestamp)
      VALUES (?, ?, ?, ?)
    `);
    stmt.run(userAddress, shares, txHash, Date.now());

    await this.updateBalance(userAddress, `-${shares}`);

    return {
      userAddress,
      shares,
      txHash,
      timestamp: Date.now()
    };
  }

  async getBalance(userAddress: string): Promise<VaultBalance> {
    const stmt = this.db.prepare(`
      SELECT shares, underlying_amount FROM vault_balances WHERE user_address = ?
    `);
    const row = stmt.get(userAddress) as { shares: string; underlying_amount: string } | undefined;

    return {
      userAddress,
      shares: row?.shares || '0',
      underlyingAmount: row?.underlying_amount || '0'
    };
  }

  private async updateBalance(userAddress: string, amountChange: string): Promise<void> {
    const current = await this.getBalance(userAddress);
    const newShares = BigInt(current.shares) + BigInt(amountChange);
    
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO vault_balances (user_address, shares, underlying_amount)
      VALUES (?, ?, ?)
    `);
    stmt.run(userAddress, newShares.toString(), newShares.toString());
  }

  private async executeShield(userAddress: string, amount: string, tokenAddress: string): Promise<string> {
    console.log(`Shielding ${amount} of ${tokenAddress} for ${userAddress}`);
    return `0x${Date.now().toString(16)}`;
  }

  private async executeUnshield(userAddress: string, shares: string): Promise<string> {
    console.log(`Unshielding ${shares} shares for ${userAddress}`);
    return `0x${Date.now().toString(16)}`;
  }
}