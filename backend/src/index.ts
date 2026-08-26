import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { VaultService } from './vault/service';
import { CompounderBot } from './bot/compounder';
import { NoteIndexer } from './indexer/notes';
import { createRoutes } from './api/routes';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const vaultService = new VaultService({
  rpcUrl: process.env.STARKNET_RPC_URL || 'https://starknet-mainnet.public.blastapi.io',
  poolAddress: process.env.STRK20_POOL_ADDRESS || '0x040337b1af3c663e86e333bab5a4b28da8d4652a15a69beee2b677776ffe812a',
  minCompoundAmount: process.env.MIN_COMPOUND_AMOUNT || '1000000000000000'
});

const compounderBot = new CompounderBot({
  rpcUrl: process.env.STARKNET_RPC_URL || 'https://starknet-mainnet.public.blastapi.io',
  poolAddress: process.env.STRK20_POOL_ADDRESS || '0x040337b1af3c663e86e333bab5a4b28da8d4652a15a69beee2b677776ffe812a',
  intervalMs: parseInt(process.env.COMPOUND_INTERVAL_MS || '3600000'),
  minCompoundAmount: process.env.MIN_COMPOUND_AMOUNT || '1000000000000000'
}, vaultService);

const noteIndexer = new NoteIndexer({
  rpcUrl: process.env.STARKNET_RPC_URL || 'https://starknet-mainnet.public.blastapi.io',
  poolAddress: process.env.STRK20_POOL_ADDRESS || '0x040337b1af3c663e86e333bab5a4b28da8d4652a15a69beee2b677776ffe812a'
});

const router = createRoutes(vaultService, compounderBot, noteIndexer);
app.use('/api', router);

app.get('/', (req, res) => {
  res.json({
    name: 'Stash Backend',
    version: '1.0.0',
    description: 'Private DeFi Auto-Compounder',
    endpoints: {
      deposit: 'POST /api/vault/deposit',
      withdraw: 'POST /api/vault/withdraw',
      balance: 'GET /api/vault/balance/:userAddress',
      compoundStart: 'POST /api/compound/start',
      compoundStop: 'POST /api/compound/stop',
      compoundStatus: 'GET /api/compound/status',
      indexerStatus: 'GET /api/indexer/status',
      status: 'GET /api/status'
    }
  });
});

app.listen(port, () => {
  console.log(`Stash backend running on port ${port}`);
  noteIndexer.start();
  console.log('Ready to accept deposits');
});

export { app, vaultService, compounderBot, noteIndexer };