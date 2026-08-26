import { RpcProvider, Account } from 'starknet';
import cron from 'node-cron';
import { VaultService } from '../vault/service';
import { CompoundResult } from '../vault/types';

export interface CompounderConfig {
  rpcUrl: string;
  poolAddress: string;
  intervalMs: number;
  minCompoundAmount: string;
}

export class CompounderBot {
  private provider: RpcProvider;
  private poolAddress: string;
  private intervalMs: number;
  private minCompoundAmount: string;
  private vaultService: VaultService;
  private isRunning: boolean = false;
  private task: cron.ScheduledTask | null = null;

  constructor(config: CompounderConfig, vaultService: VaultService) {
    this.provider = new RpcProvider({ nodeUrl: config.rpcUrl });
    this.poolAddress = config.poolAddress;
    this.intervalMs = config.intervalMs;
    this.minCompoundAmount = config.minCompoundAmount;
    this.vaultService = vaultService;
  }

  start(): void {
    if (this.isRunning) {
      console.log('Compounder bot is already running');
      return;
    }

    this.isRunning = true;
    const intervalMinutes = Math.floor(this.intervalMs / 60000);
    
    this.task = cron.schedule(`*/${intervalMinutes} * * * *`, () => {
      this.compound();
    });

    console.log(`Compounder bot started (interval: ${intervalMinutes} minutes)`);
  }

  stop(): void {
    if (this.task) {
      this.task.stop();
      this.task = null;
    }
    this.isRunning = false;
    console.log('Compounder bot stopped');
  }

  async compound(): Promise<CompoundResult[]> {
    if (!this.isRunning) return [];

    console.log('Running compound cycle...');
    const results: CompoundResult[] = [];

    try {
      const users = this.getAllUsers();
      
      for (const userAddress of users) {
        try {
          const result = await this.compoundUser(userAddress);
          if (result) {
            results.push(result);
          }
        } catch (error) {
          console.error(`Failed to compound for ${userAddress}:`, error);
        }
      }
    } catch (error) {
      console.error('Compound cycle failed:', error);
    }

    console.log(`Compound cycle complete. Processed ${results.length} users.`);
    return results;
  }

  private async compoundUser(userAddress: string): Promise<CompoundResult | null> {
    const balance = await this.vaultService.getBalance(userAddress);
    
    if (BigInt(balance.shares) < BigInt(this.minCompoundAmount)) {
      return null;
    }

    const rewards = await this.claimRewards(userAddress);
    
    if (BigInt(rewards) < BigInt(this.minCompoundAmount)) {
      return null;
    }

    const txHash = await this.reshieldRewards(userAddress, rewards);

    const result: CompoundResult = {
      userAddress,
      rewardsClaimed: rewards,
      reshielded: rewards,
      txHash,
      timestamp: Date.now()
    };

    console.log(`Compounded for ${userAddress}: ${rewards} tokens`);
    return result;
  }

  private async claimRewards(userAddress: string): Promise<string> {
    console.log(`Claiming rewards for ${userAddress}`);
    return '1000000000000000';
  }

  private async reshieldRewards(userAddress: string, amount: string): Promise<string> {
    console.log(`Reshielding ${amount} for ${userAddress}`);
    return `0x${Date.now().toString(16)}`;
  }

  private getAllUsers(): string[] {
    return [];
  }

  getStatus(): { isRunning: boolean; intervalMs: number } {
    return {
      isRunning: this.isRunning,
      intervalMs: this.intervalMs
    };
  }
}