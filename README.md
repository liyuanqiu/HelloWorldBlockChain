# 🔗 Hello World Blockchain

A minimal blockchain built from scratch in TypeScript for learning blockchain fundamentals.

This project demonstrates **3 of the 4 layers** from the [Bitcoin whitepaper](docs/bitcoin-whitepaper.pdf):

| Layer | What It Solves | Status |
|-------|---------------|--------|
| **Digital Signatures (§2)** | **Who can spend this money?** | **✅ Implemented** |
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
👛 Alice:   30563010...cdd5     ← ECDSA secp256k1 key pairs
👛 Bob:     30563010...61ff

📝 Tx added to pending pool: 30563010... → 30563010..., 30 coins
     30563010... → 30563010...: 30 coins 🔏 sig:30450221...   ← signed!

🏴‍☠️ Attacker tries to spend Alice's coins using Bob's wallet...
✅ Rejected: Cannot sign transaction for a different wallet!   ← forgery blocked!

❌ Block #1 hash mismatch — tampering detected!
```

## Tutorials

- 🇬🇧 **[English Tutorial](TUTORIAL.en.md)** — Full walkthrough with diagrams
- 🇨🇳 **[中文教程](TUTORIAL.zh.md)** — 完整教程，含图表

## Deep Dive

- 🇬🇧 **[Deconstructing Crypto Economics](docs/blockchain-deep-dive-chat.en.md)** — A Socratic dialogue from basics to token economics
- 🇨🇳 **[解构加密经济学](docs/blockchain-deep-dive-chat.md)** — 从基础到代币经济学的苏格拉底式追问

## Project Structure

```
src/
├── wallet.ts        — ECDSA key pair (secp256k1): sign & verify
├── transaction.ts   — Transaction data structure + signing
├── block.ts         — Block: hash chain node + batch container + PoW
├── blockchain.ts    — Single-node chain: signature verification + block linking + validation
└── main.ts          — Demo entry point (10-step scenario)
```

## Key Concepts Demonstrated

- **Digital signatures** — ECDSA (secp256k1) signs transactions; only private key holders can spend
- **Signature verification** — Blockchain rejects forged transactions (wrong key = rejected)
- **Hash chain** — `previousHash` links blocks; modifying any block breaks the chain
- **Proof of Work** — Finding a hash with N leading zeros requires brute-force search
- **Coinbase transactions** — Mining rewards are self-issued by miners, not by a central authority
- **Balance computation** — No account balances stored; computed by iterating all transactions

## What's NOT Included

This is a single-node simulation. It does **not** demonstrate:

- **Decentralization** — no P2P network, no multiple nodes
- **Consensus** — no longest chain rule, no fork resolution
- **Double-spend protection** — relies on centralized balance check, not network consensus

See [Chapter 8](TUTORIAL.en.md#chapter-8-what-this-project-does-not-implement) of the tutorial for details.

## Tech Stack

- TypeScript (ES2024, NodeNext modules, strict mode)
- Node.js `crypto` — SHA-256 hashing + ECDSA (secp256k1) key generation, signing, verification
- [tsx](https://github.com/privatenumber/tsx) for running TypeScript directly

## License

ISC
