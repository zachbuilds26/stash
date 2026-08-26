import { RpcProvider } from 'starknet';

export interface Note {
  noteId: string;
  owner: string;
  amount: string;
  tokenAddress: string;
  isSpent: boolean;
  blockNumber: number;
}

export interface IndexerConfig {
  rpcUrl: string;
  poolAddress: string;
}

export class NoteIndexer {
  private provider: RpcProvider;
  private poolAddress: string;
  private notes: Map<string, Note> = new Map();
  private lastSyncedBlock: number = 0;

  constructor(config: IndexerConfig) {
    this.provider = new RpcProvider({ nodeUrl: config.rpcUrl });
    this.poolAddress = config.poolAddress;
  }

  async start(): Promise<void> {
    console.log('Note indexer started');
    await this.sync();
  }

  async sync(): Promise<void> {
    try {
      const currentBlock = await this.provider.getBlockNumber();
      
      if (this.lastSyncedBlock === 0) {
        this.lastSyncedBlock = currentBlock - 1000;
      }

      const events = await this.getEvents(this.lastSyncedBlock, currentBlock);
      
      for (const event of events) {
        this.processEvent(event);
      }

      this.lastSyncedBlock = currentBlock;
      console.log(`Synced to block ${currentBlock}. Found ${this.notes.size} notes.`);
    } catch (error) {
      console.error('Sync failed:', error);
    }
  }

  private async getEvents(fromBlock: number, toBlock: number): Promise<any[]> {
    console.log(`Fetching events from ${fromBlock} to ${toBlock}`);
    return [];
  }

  private processEvent(event: any): void {
    console.log('Processing event:', event);
  }

  getNotesForOwner(owner: string): Note[] {
    return Array.from(this.notes.values()).filter(note => note.owner === owner);
  }

  getUnspentNotesForOwner(owner: string): Note[] {
    return this.getNotesForOwner(owner).filter(note => !note.isSpent);
  }

  getTotalBalance(owner: string): string {
    const unspent = this.getUnspentNotesForOwner(owner);
    return unspent.reduce((sum, note) => sum + BigInt(note.amount), BigInt(0)).toString();
  }

  getStatus(): { lastSyncedBlock: number; totalNotes: number } {
    return {
      lastSyncedBlock: this.lastSyncedBlock,
      totalNotes: this.notes.size
    };
  }
}