# 🔗 Hello World Blockchain — Understanding Blockchain Fundamentals from Scratch

> Build a mini blockchain in TypeScript by hand. This project demonstrates 2 of the 4 layers from the Bitcoin whitepaper (hash chain + PoW), and clearly marks what we have **not** implemented.

## The 4-Layer Architecture of the Bitcoin Whitepaper

Before diving into the code, let's establish the big picture. Satoshi Nakamoto's Bitcoin system consists of 4 layers, each solving a specific problem:

```mermaid
block-beta
  columns 1
  L4["❌ Layer 4: P2P Network + Longest Chain Rule (whitepaper §5)<br>Each node holds its own chain; longest chain = consensus; resolves forks and double-spending"]
  L3["✅ Layer 3: Proof of Work / PoW (whitepaper §4)<br>Makes creating and tampering with records extremely costly; hashpower 'votes' for block creation"]
  L2["✅ Layer 2: Timestamp Chain / Hash Chain (whitepaper §3)<br>previousHash links records into an ordered chain; tampering one record breaks everything after it"]
  L1["❌ Layer 1: Digital Signatures (whitepaper §2)<br>Private key signatures prove 'this transaction was initiated by me', preventing forgery"]

  style L4 fill:#fee,stroke:#c00
  style L3 fill:#efe,stroke:#0a0
  style L2 fill:#efe,stroke:#0a0
  style L1 fill:#fee,stroke:#c00
```

**This project implements layers 2 and 3** — you can see how hashing detects tampering and how PoW makes tampering prohibitively expensive. Decentralization (layer 4) and transaction ownership verification (layer 1) require a P2P network and cryptographic signatures, which are outside this project's scope.

Understanding this boundary is important: **don't assume you understand the full blockchain just because you've run this project.**

---

## Table of Contents

- [Prerequisites](#prerequisites)
- [Project Structure](#project-structure)
- [Chapter 1: Transactions — A Record in the Ledger](#chapter-1-transactions--a-record-in-the-ledger)
- [Chapter 2: Hashing — The Digital Fingerprint of Data](#chapter-2-hashing--the-digital-fingerprint-of-data)
- [Chapter 3: Hash Chain — Detecting Tampering](#chapter-3-hash-chain--detecting-tampering)
- [Chapter 4: Proof of Work — Making Tampering Extremely Costly](#chapter-4-proof-of-work--making-tampering-extremely-costly)
- [Chapter 5: Blocks — Why Batch Transactions Together](#chapter-5-blocks--why-batch-transactions-together)
- [Chapter 6: Full Workflow — From Transaction to On-Chain](#chapter-6-full-workflow--from-transaction-to-on-chain)
- [Chapter 7: Running the Demo](#chapter-7-running-the-demo)
- [Chapter 8: What This Project Does NOT Implement](#chapter-8-what-this-project-does-not-implement)
- [Comparison: This Project vs Real Blockchain](#comparison-this-project-vs-real-blockchain)
- [Next Steps](#next-steps)

---

## Prerequisites

You only need to know:
- TypeScript / JavaScript basics
- What classes and interfaces are
- Basic terminal usage

**No prior knowledge** of cryptography or blockchain is required.

---

## Project Structure

```
blockchain/
├── src/
│   ├── transaction.ts   ← Transaction data structure
│   ├── block.ts         ← Block: hash chain node + transaction batch container + PoW
│   ├── blockchain.ts    ← Single-node blockchain: chain blocks + validate + balances
│   └── main.ts          ← Demo entry point
├── package.json
└── tsconfig.json
```

---

## Chapter 1: Transactions — A Record in the Ledger

> 📄 Source: `src/transaction.ts`

A blockchain is fundamentally a **ledger**. Each record in the ledger is a **transaction**.

```ts
export interface Transaction {
  readonly fromAddress: string | null;  // Sender (null = coinbase, see below)
  readonly toAddress: string;           // Recipient
  readonly amount: number;              // Amount
  readonly timestamp: number;           // Timestamp
}
```

### Coinbase Transactions

A transaction with `fromAddress` set to `null` is called a **coinbase transaction** — this is the mining reward that miners issue to themselves.

Key point: **There is no "system" issuing rewards.** Miners construct this transaction themselves, writing the reward to their own address. In a real network, other nodes validate whether the reward amount complies with protocol rules (e.g., currently 3.125 BTC). If a miner writes 999999 BTC, every other node on the network will reject that block.

### Simplification Note

In real Bitcoin, transactions form a **chain of digital signatures** (whitepaper §2). Each coin is a chain of signatures proving how ownership was transferred from A to B to C. Here we simplify to address strings + amounts.

---

## Chapter 2: Hashing — The Digital Fingerprint of Data

A hash function converts **arbitrary-length** data into a **fixed-length** string. This project uses **SHA-256**, outputting 64 hexadecimal characters.

```ts
calculateHash(): string {
  const data = [
    this.index, this.previousHash, this.timestamp,
    JSON.stringify(this.transactions), this.nonce,
  ].join("|");

  return hash("sha256", data, "hex");
}
```

### Three Key Properties of SHA-256

| Property | Meaning |
|----------|---------|
| **Deterministic** | Same input → always the same output |
| **Avalanche effect** | Change one byte of input → completely different output |
| **Irreversible** | Cannot reverse-engineer input from output |

### Try It Yourself

```bash
node -e "console.log(require('crypto').createHash('sha256').update('hello').digest('hex'))"
# 2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824

node -e "console.log(require('crypto').createHash('sha256').update('hellp').digest('hex'))"
# Completely different output
```

Just one letter changed, and the hash is completely different. That's the **avalanche effect**.

---

## Chapter 3: Hash Chain — Detecting Tampering

> Corresponds to whitepaper §3: Timestamp Server

This is the foundation of blockchain security.

### How It Works

Each record contains a `previousHash` field storing the hash of the previous record:

```mermaid
flowchart RL
  R2["Record #2<br>prev: B<br>hash: C"] --> R1["Record #1<br>prev: A<br>hash: B"] --> R0["Record #0<br>hash: A"]
```

### What If Someone Modifies Record #1?

```mermaid
flowchart TB
  subgraph before["Before Tampering ✅"]
    direction RL
    B2["Record #2<br>prev: BBB<br>hash: CCC"] -->|prev matches| B1["Record #1<br>data: Alice→Bob: 30<br>hash: BBB"]
  end
  subgraph after["After Tampering ❌"]
    direction RL
    A2["Record #2<br>prev: BBB<br>hash: CCC"] -.-x|"BBB ≠ XXX!"| A1["Record #1<br>data: Alice→Hacker: 999999<br>hash: XXX"]
  end

  style before fill:#efe,stroke:#0a0
  style after fill:#fee,stroke:#c00
```

**A hash chain can only "detect" tampering, not "prevent" it.** If recomputing hashes has zero cost, an attacker could modify the data and recalculate all subsequent hashes — the chain would look intact again.

That's why we need Chapter 4: Proof of Work.

---

## Chapter 4: Proof of Work — Making Tampering Extremely Costly

> Corresponds to whitepaper §4: Proof-of-Work

### The Problem

Hash chains can detect tampering, but recomputing hashes is too fast (microseconds). An attacker could modify data and instantly recalculate all hashes, making the chain look valid again.

### The Solution

PoW artificially increases the difficulty of computing a "qualifying" hash:

> **Keep trying different nonce values until the hash starts with N leading "0"s.**

```ts
mineBlock(difficulty: number): void {
  const target = "0".repeat(difficulty);
  while (!this.hash.startsWith(target)) {
    this.nonce++;
    this.hash = this.calculateHash();
  }
}
```

### Difficulty vs. Attempts

| Difficulty | Prefix | Average Attempts |
|------------|--------|-----------------|
| 2 | `00` | ~256 |
| 4 | `0000` | ~65,536 |
| 6 | `000000` | ~16,777,216 |
| 8 | `00000000` | ~4 billion |

Bitcoin's difficulty requires roughly **trillions** of attempts, and the global mining network averages 10 minutes per block.

### Why This Works

After tampering with a record, the attacker must redo the PoW for **that record and every subsequent one**. If the chain has 100 records and you modify #50, that's 50 PoW operations. At 10 minutes each (Bitcoin's case), that's 500 minutes — and honest miners keep extending the chain during that time.

### What Is a Nonce?

`nonce` = "number used once". It's purely a counter, incremented by 1 each time just to change the hash input so the output (might) be different. It has no business meaning.

```
nonce=0   → hash="8f3a2b..."  ✗
nonce=1   → hash="c4e91d..."  ✗
...
nonce=124 → hash="0061df..."  ✓ Starts with "00"!
```

### PoW's Dual Role

In this project, PoW only demonstrates the first role:

1. **✅ Makes tampering prohibitively expensive** — we can see this
2. **❌ Decentralized voting** — only meaningful with a multi-node network. In a P2P network, miners compete for block-creation rights via hashpower, and the longest chain represents the majority vote (whitepaper: one-CPU-one-vote)

---

## Chapter 5: Blocks — Why Batch Transactions Together

> 📄 Source: `src/block.ts`

So far, all mechanisms (hash chain, PoW) could work on individual transactions — each transaction with its own previousHash, nonce, and independent PoW. **Security would be exactly the same.**

So why have "blocks" — batching multiple transactions together?

### Answer: Efficiency

| Dimension | 1 tx/record | ~4000 tx/block |
|-----------|-------------|---------------|
| PoW | Once per tx | 4000 txs share one |
| Network broadcast | One round per tx | One round for 4000 |
| Header overhead | 80 bytes per tx | 4000 txs share 80 bytes |

**Batching is an efficiency optimization, not a security mechanism.** Hash chain + PoW handle security; blocks make the system practical.

### Origin of the Concept

In whitepaper §3, Satoshi cited Haber & Stornetta's 1991 timestamp paper. That paper's timestamp server hashed **"a block of items"** — the concept of blocks was batch-oriented from the very beginning, not an afterthought.

### Block Structure

```ts
class Block {
  readonly index: number;                        // Position
  readonly timestamp: number;                    // Time
  readonly transactions: readonly Transaction[]; // Batched transactions
  readonly previousHash: string;                 // Link to previous block
  hash: string;                                  // This block's hash
  nonce: number;                                 // PoW counter
}
```

```mermaid
block-beta
  columns 1
  Header["Block #2"]
  Meta["previousHash: 007a7d... ← links to previous block<br>timestamp / nonce"]
  block:Txs
    columns 1
    Tx1["Tx 1: Alice → Bob, 30 coins"]
    Tx2["Tx 2: Alice → Charlie, 20 coins"]
    Tx3["Tx 3: coinbase → Bob, 100 coins"]
  end
  Hash["hash: 00e3f1... ← hash of all contents above"]

  style Header fill:#36f,color:#fff
  style Txs fill:#ffd,stroke:#aa0
  style Hash fill:#dfd,stroke:#0a0
```

---

## Chapter 6: Full Workflow — From Transaction to On-Chain

> 📄 Source: `src/blockchain.ts`

### Genesis Block

The first block in the chain, with no predecessor: `previousHash = "0"`.

```ts
#createGenesisBlock(): Block {
  const genesisBlock = new Block(0, [], "0");
  genesisBlock.mineBlock(this.difficulty);
  return genesisBlock;
}
```

### Transaction Lifecycle

```mermaid
flowchart LR
  A["addTransaction()<br>User initiates tx"] --> B["Transaction pool<br>mempool"]
  B --> C["New block<br>PoW complete"]
  C --> D(("On-chain ✓"))

  style D fill:#0a0,color:#fff
```

1. `addTransaction()` — transaction enters the pending pool
2. `minePendingTransactions()` — miner constructs a coinbase transaction (reward to themselves), bundles all pending transactions into a block, performs PoW
3. Mining succeeds → new block appended to chain → pending pool cleared

### Balance Calculation

There's no "account balance" field in a blockchain — balances are **computed** by iterating through all transactions:

```ts
getBalanceOfAddress(address: string): number {
  let balance = 0;
  for (const block of this.chain) {
    for (const tx of block.transactions) {
      if (tx.fromAddress === address) balance -= tx.amount;
      if (tx.toAddress === address)   balance += tx.amount;
    }
  }
  return balance;
}
```

Alice's balance = total received − total sent.

### Chain Validation

```ts
isChainValid(): boolean {
  for (let i = 1; i < this.chain.length; i++) {
    const current = this.chain[i]!;
    const previous = this.chain[i - 1]!;

    // Check 1: Has the data been modified?
    if (current.hash !== current.calculateHash()) return false;

    // Check 2: Is the chain link intact?
    if (current.previousHash !== previous.hash) return false;
  }
  return true;
}
```

⚠️ On a single node, validation can only detect "has local data been modified?". In a real network, each node validates independently, then the **longest chain rule** selects the chain with the most cumulative PoW.

---

## Chapter 7: Running the Demo

```bash
npm install
npm start
```

### Demo Flow

| Step | Action | What You See |
|------|--------|-------------|
| 1 | Create blockchain | Genesis block PoW process |
| 2 | Alice mines for initial funds | Coinbase transaction, miner constructs own reward |
| 3 | Alice transfers to Bob and Charlie | Transactions enter mempool |
| 4 | Bob mines and bundles transactions | Multiple transactions batched into one block |
| 5 | Query balances | Balances computed by iterating transactions |
| 6 | Validate chain | Hash chain integrity check |
| 7 | Simulate tampering | **Modify data → hash mismatch → validation fails** |

### Understanding the Output

```
⛏️  Mining... (difficulty: 2, target prefix: "00")
✅ Block mined! 0.18ms, nonce=124
   Hash: 0061df4ed289418ce0977a...
```

- Hash must start with `00` → took 124 attempts to find one

```
💰 Alice's balance: 50 coins   (100 mining - 30 to Bob - 20 to Charlie)
💰 Bob's balance: 115 coins    (30 received + 100 mining - 15 to Charlie)
💰 Charlie's balance: 135 coins (20 + 15 received + 100 mining)
```

```
❌ Block #1 hash mismatch! Data may have been tampered with.
   Chain valid: ❌ Invalid — tampering detected!
```

---

## Chapter 8: What This Project Does NOT Implement

This is the most important chapter. Without understanding the boundaries, you'll form incorrect mental models.

### ❌ Decentralization

This project is **single-node**. All operations happen within one process. There's no second node to verify, no network broadcast, no forks.

Decentralization requires:
- Multiple nodes each maintaining independent chains
- New blocks broadcast over a P2P network
- Each node independently verifying before accepting
- **Longest chain rule** for fork resolution (chain with most cumulative PoW wins)

### ❌ Double-Spend Protection

Alice has 50 coins and tries to send 50 to both Bob and Charlie simultaneously. In our single-node setup, a balance check blocks this — but that's fundamentally centralized validation (one node decides).

Real double-spend protection requires: broadcast transaction to network → miner selects one to include → PoW competition → longest chain determines which is valid. This depends on the P2P network and longest chain rule.

### ❌ Digital Signatures

Our transactions are `addTransaction("Alice", "Bob", 30)` — anyone can write this. There's no mechanism proving the transaction was actually initiated by Alice.

In real Bitcoin:
- Each user has a key pair (private key + public key)
- Transfers are signed with the private key
- The network verifies signatures with the public key
- Without the private key, you can't spend someone else's coins

### ❌ Longest Chain Rule

When two miners find a block simultaneously, the chain forks:

```mermaid
flowchart LR
  N["... → Block N"] --> A["Block A (mined by X)"]
  N --> B["Block B (mined by Y)"]
```

Subsequent miners continue building on one branch. Whichever branch grows longer first wins; the other is discarded. This is Bitcoin's core conflict resolution mechanism, not demonstrated in this project.

### What This Project DOES Correctly Show

| Mechanism | What It Demonstrates |
|-----------|---------------------|
| Hash chain (previousHash) | Tampering can be **detected** |
| PoW (nonce search) | Tampering has an extremely high **computational cost** |
| Coinbase transaction | Source of mining rewards (no central issuer) |
| Balance iteration | No accounts on-chain; balances are computed |

---

## Comparison: This Project vs Real Blockchain

| Concept | This Project | Bitcoin |
|---------|-------------|--------|
| Nodes | 1 (single machine) | Thousands of P2P nodes |
| Consensus | None (single node needs none) | PoW + longest chain rule |
| Tx verification | Balance check (centralized) | Digital signatures (decentralized) |
| Double-spend | Single-node balance check | Network broadcast + longest chain |
| Balance model | Iterate and sum | UTXO (Unspent Transaction Output) |
| Block size | Unlimited | ~1-4 MB |
| Block time | Instant | ~10 minutes |
| Coinbase | Miner-created, unverified | Miner-created, network-verified amount |
| Data structure | Array | Merkle Tree |
| Smart contracts | None | Ethereum supports (EVM/Solidity) |

---

## Next Steps

### 🔐 1. Add Digital Signatures (Complete Layer 1)

Use ECDSA to sign transactions so no one can forge someone else's transaction:

```ts
import { generateKeyPairSync, createSign, createVerify } from "node:crypto";

const { publicKey, privateKey } = generateKeyPairSync("ec", {
  namedCurve: "secp256k1",
});
```

### 🌐 2. Add P2P Networking (Complete Layer 4)

Use WebSocket to simulate multiple nodes with broadcast, independent verification, and longest chain rule:

```mermaid
flowchart LR
  A["Node A"] <--> B["Node B"]
  A <--> C["Node C"]
  B <--> C
```

This is the key to demonstrating decentralization and double-spend protection.

### 🌳 3. Implement Merkle Tree

Organize transactions into a tree structure so you only need the root hash to verify any transaction's inclusion in a block.

### ⚡ 4. Implement PoS (Proof of Stake)

Ethereum has already switched from PoW to PoS, replacing hashpower competition with staking.

---

## Summary

The Bitcoin whitepaper's system has 4 layers, each solving a specific problem:

| Layer | Problem It Solves | This Project |
|-------|-------------------|-------------|
| Digital signatures | Who is authorized to spend this money? | ❌ |
| Hash chain | Has the data been modified? | ✅ |
| PoW | How costly is it to modify data? | ✅ |
| P2P + longest chain | How does the network agree on history? | ❌ |

This project demonstrates the middle two layers. Understanding them is the foundation for learning about decentralized consensus and digital signatures.

But remember: **without a P2P network and digital signatures, what you see is just a tamper-resistant single-machine database — not a real blockchain yet.**

Happy Hacking! 🚀
