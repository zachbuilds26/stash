import { Router, Request, Response } from 'express';
import { VaultService } from '../vault/service';
import { CompounderBot } from '../bot/compounder';
import { NoteIndexer } from '../indexer/notes';

export function createRoutes(
  vaultService: VaultService,
  compounderBot: CompounderBot,
  noteIndexer: NoteIndexer
): Router {
  const router = Router();

  router.post('/vault/deposit', async (req: Request, res: Response) => {
    try {
      const { userAddress, amount, tokenAddress } = req.body;
      
      if (!userAddress || !amount || !tokenAddress) {
        res.status(400).json({ error: 'Missing required fields' });
        return;
      }

      const result = await vaultService.deposit(userAddress, amount, tokenAddress);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Deposit failed' });
    }
  });

  router.post('/vault/withdraw', async (req: Request, res: Response) => {
    try {
      const { userAddress, shares } = req.body;
      
      if (!userAddress || !shares) {
        res.status(400).json({ error: 'Missing required fields' });
        return;
      }

      const result = await vaultService.withdraw(userAddress, shares);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Withdrawal failed' });
    }
  });

  router.get('/vault/balance/:userAddress', async (req: Request, res: Response) => {
    try {
      const { userAddress } = req.params;
      const balance = await vaultService.getBalance(userAddress);
      res.json(balance);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get balance' });
    }
  });

  router.post('/compound/start', (req: Request, res: Response) => {
    try {
      compounderBot.start();
      res.json({ status: 'started' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to start compounder' });
    }
  });

  router.post('/compound/stop', (req: Request, res: Response) => {
    try {
      compounderBot.stop();
      res.json({ status: 'stopped' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to stop compounder' });
    }
  });

  router.get('/compound/status', (req: Request, res: Response) => {
    const status = compounderBot.getStatus();
    res.json(status);
  });

  router.get('/indexer/status', (req: Request, res: Response) => {
    const status = noteIndexer.getStatus();
    res.json(status);
  });

  router.get('/status', (req: Request, res: Response) => {
    res.json({
      status: 'running',
      compounder: compounderBot.getStatus(),
      indexer: noteIndexer.getStatus()
    });
  });

  return router;
}