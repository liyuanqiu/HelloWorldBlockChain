# 🔗 Hello World Blockchain

A minimal blockchain built from scratch in TypeScript for learning blockchain fundamentals.

This project demonstrates **2 of the 4 layers** from the [Bitcoin whitepaper](docs/bitcoin-whitepaper.pdf):

| Layer | What It Solves | Status |
|-------|---------------|--------|
| Digital Signatures (§2) | Who can spend this money? | ❌ Not implemented |
| **Hash Chain (§3)** | **Has the data been tampered with?** | **✅ Implemented** |
| **Proof of Work (§4)** | **How costly is tampering?** | **✅ Implemented** |
| P2P Network + Longest Chain (§5) | How does the network agree on history? | ❌ Not implemented |

## Quick Start

```bash
npm install
npm start
```

Requires **Node.js ≥ 22** and **npm**.

## What You'll See

```
⛏️  Mining... (difficulty: 2, target prefix: "00")
✅ Block mined! nonce=124, Hash: 0061df4e...

💰 Alice: 50 coins   (100 mined - 30 to Bob - 20 to Charlie)
💰 Bob:   115 coins   (30 received + 100 mined - 15 to Charlie)
💰 Charlie: 135 coins (20 + 15 received + 100 mined)

❌ Block #1 hash mismatch — tampering detected!
```

## Tutorials

- 🇬🇧 **[English Tutorial](TUTORIAL.en.md)** — Full walkthrough with diagrams
- 🇨🇳 **[中文教程](TUTORIAL.zh.md)** — 完整教程，含图表

## Project Structure

```
src/
├── transaction.ts   — Transaction data structure
├── block.ts         — Block: hash chain node + batch container + PoW
├── blockchain.ts    — Single-node chain: block linking + validation + balances
└── main.ts          — Demo entry point (7-step scenario)
```

## Key Concepts Demonstrated

- **Hash chain** — `previousHash` links blocks; modifying any block breaks the chain
- **Proof of Work** — Finding a hash with N leading zeros requires brute-force search
- **Coinbase transactions** — Mining rewards are self-issued by miners, not by a central authority
- **Balance computation** — No account balances stored; computed by iterating all transactions

## What's NOT Included

This is a single-node simulation. It does **not** demonstrate:

- **Decentralization** — no P2P network, no multiple nodes
- **Consensus** — no longest chain rule, no fork resolution
- **Digital signatures** — no private/public key transaction signing
- **Double-spend protection** — relies on centralized balance check, not network consensus

See [Chapter 8](TUTORIAL.en.md#chapter-8-what-this-project-does-not-implement) of the tutorial for details.

## Tech Stack

- TypeScript (ES2024, NodeNext modules, strict mode)
- Node.js `crypto.hash()` for SHA-256
- [tsx](https://github.com/privatenumber/tsx) for running TypeScript directly

## License

ISC
