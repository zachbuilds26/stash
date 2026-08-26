# Stash

Private autonomous DeFi on Starknet. Shielded yield automation — your vault, your strategy, nobody sees.

## What is Stash?

Stash is a privacy-first auto-compounder built on STRK20. Users shield their tokens into a vault, and a bot automatically compounds yield rewards back into the shielded pool. The strategy, positions, and earnings stay completely hidden from the public.

## Features

- **Shielded Vault** — Deposit tokens into a private vault using STRK20
- **Auto-Compounding** — Bot automatically reinvests yield rewards
- **Complete Privacy** — Strategy, positions, and earnings are hidden
- **Non-Custodial** — You control your keys, your funds

## Quick start

```bash
npm install
cp .env.example .env.local     # add your Alchemy key
npm run dev                    # http://localhost:3000
```

Needs a free [Alchemy](https://alchemy.com) Starknet RPC key and a privacy-enabled wallet (Ready) on Sepolia or Mainnet.

## What's inside

- **Connect** — `get-starknet` v6 discovery + wallet picker
- **Actions** — shield / unshield / private transfer / balances via `strk20InvokeTransaction`
- **Config** — token, RPC providers, helper addresses
- **Anonymizer** — a minimal `privacy_invoke` contract you can deploy from the UI

Stack: Next.js 16 · React 19 · TypeScript · starknet.js 10 · zustand.

## Deploy

Standard Next.js on [Vercel](https://vercel.com/new) — set `NEXT_PUBLIC_PROVIDER_URL`.

## Links

[STRK20 by example](https://strk20-by-example.org/) · [Privacy SDK](https://github.com/starkware-libs/starknet-privacy) · [Hackathon](https://strk20.starknet.io/hackathon)

## License

MIT