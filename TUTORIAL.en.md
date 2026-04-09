# 🔗 Hello World Blockchain — Understanding Blockchain Fundamentals from Scratch

> Build a mini blockchain in TypeScript by hand. This project demonstrates 3 of the 4 layers from the Bitcoin whitepaper (digital signatures + hash chain + PoW), and clearly marks what we have **not** implemented.

## The 4-Layer Architecture of the Bitcoin Whitepaper

Before diving into the code, let's establish the big picture. Satoshi Nakamoto's Bitcoin system consists of 4 layers, each solving a specific problem:

```mermaid
block-beta
  columns 1
  L4["❌ Layer 4: P2P Network + Longest Chain Rule (whitepaper §5)<br>Each node holds its own chain; longest chain = consensus; resolves forks and double-spending"]
  L3["✅ Layer 3: Proof of Work / PoW (whitepaper §4)<br>Makes creating and tampering with records extremely costly; hashpower 'votes' for block creation"]
  L2["✅ Layer 2: Timestamp Chain / Hash Chain (whitepaper §3)<br>previousHash links records into an ordered chain; tampering one record breaks everything after it"]
  L1["✅ Layer 1: Digital Signatures (whitepaper §2)<br>Private key signatures prove 'this transaction was initiated by me', preventing forgery"]

  style L4 fill:#fee,stroke:#c00
  style L3 fill:#efe,stroke:#0a0
  style L2 fill:#efe,stroke:#0a0
  style L1 fill:#efe,stroke:#0a0
```

**This project implements layers 1, 2, and 3** — you can see how digital signatures prevent forgery, how hashing detects tampering, and how PoW makes tampering prohibitively expensive. Decentralization (layer 4) requires a P2P network, which is outside this project's scope.

Understanding this boundary is important: **don't assume you understand the full blockchain just because you've run this project.**

---

## Table of Contents

- [Prerequisites](#prerequisites)
- [Project Structure](#project-structure)
- [Chapter 1: Wallets & Digital Signatures — Proving "I Authorized This"](#chapter-1-wallets--digital-signatures--proving-i-authorized-this)
- [Chapter 2: Transactions — Signed Ledger Records](#chapter-2-transactions--signed-ledger-records)
- [Chapter 3: Hashing — The Digital Fingerprint of Data](#chapter-3-hashing--the-digital-fingerprint-of-data)
- [Chapter 4: Hash Chain — Detecting Tampering](#chapter-4-hash-chain--detecting-tampering)
- [Chapter 5: Proof of Work — Making Tampering Extremely Costly](#chapter-5-proof-of-work--making-tampering-extremely-costly)
- [Chapter 6: Blocks — Why Batch Transactions Together](#chapter-6-blocks--why-batch-transactions-together)
- [Chapter 7: Full Workflow — From Transaction to On-Chain](#chapter-7-full-workflow--from-transaction-to-on-chain)
- [Chapter 8: Running the Demo](#chapter-8-running-the-demo)
- [Chapter 9: What This Project Does NOT Implement](#chapter-9-what-this-project-does-not-implement)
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
│   ├── wallet.ts        ← Wallet: ECDSA key pair generation, sign & verify
│   ├── transaction.ts   ← Transaction data structure + signing
│   ├── block.ts         ← Block: hash chain node + transaction batch container + PoW
│   ├── blockchain.ts    ← Single-node blockchain: signature verification + chain + validation
│   └── main.ts          ← Demo entry point
├── package.json
└── tsconfig.json
```

---

## Chapter 1: Wallets & Digital Signatures — Proving "I Authorized This"

> 📄 Source: `src/wallet.ts`
> Corresponds to whitepaper §2: Transactions (chain of digital signatures)

This is the **first layer** of Bitcoin's security. Without digital signatures, anyone could write a transaction saying "Alice sends me 100 coins" — with no way to prove Alice actually agreed.

### Public Key Cryptography: A Key Pair

Each user generates a key pair:

```mermaid
flowchart LR
  KG["Key Generation<br>ECDSA secp256k1"] --> PRI["🔒 Private Key<br>Only you know this"]
  KG --> PUB["🔓 Public Key<br>Public = your address"]
```

| Key | Who Has It | Purpose |
|-----|-----------|---------|
| **Private key** | Only you | Sign transactions ("I authorize this spend") |
| **Public key** | Everyone | Verify signatures ("This was really signed by that address's owner") |

### Code

```ts
import { generateKeyPairSync, createSign, createVerify } from "node:crypto";

export class Wallet {
  readonly publicKey: string;      // Public key hex = your "address"
  readonly #privateKey: KeyObject; // Private key, never exposed

  constructor() {
    const { publicKey, privateKey } = generateKeyPairSync("ec", {
      namedCurve: "secp256k1",  // The elliptic curve Bitcoin uses
    });
    this.#privateKey = privateKey;
    this.publicKey = publicKey.export({ type: "spki", format: "der" }).toString("hex");
  }

  sign(data: string): string { /* Sign with private key */ }
  static verify(data: string, signature: string, publicKeyHex: string): boolean { /* Verify with public key */ }
}
```

### Why secp256k1?

This is the elliptic curve chosen by Bitcoin. Its security is based on the Elliptic Curve Discrete Logarithm Problem — deriving the public key from the private key is easy, but reversing (public → private) is computationally infeasible.

### Signing Workflow

```mermaid
flowchart LR
  subgraph Sender
    DATA["Transaction data"] --> SIGN["Private key signs"]
    SIGN --> SIG["Signature (hex)"]
  end
  subgraph Receiver/Network
    SIG --> VERIFY["Public key verifies"]
    DATA2["Transaction data"] --> VERIFY
    VERIFY --> RESULT{"✅ Valid<br>❌ Invalid"}
  end
```

---

## Chapter 2: Transactions — Signed Ledger Records

> 📄 Source: `src/transaction.ts`

A blockchain is fundamentally a **ledger**. Each record is a **cryptographically signed transaction**.

```ts
export interface Transaction {
  readonly fromAddress: string | null;  // Sender's public key (null = coinbase)
  readonly toAddress: string;           // Recipient's public key
  readonly amount: number;              // Amount
  readonly timestamp: number;           // Timestamp
  readonly signature: string | null;    // ECDSA signature (null for coinbase)
}
```

### Creating and Signing a Transaction

```ts
const tx = createTransaction(
  aliceWallet.publicKey,    // from: Alice's public key
  bobWallet.publicKey,      // to: Bob's public key
  30,                       // amount: 30 coins
  aliceWallet,              // sign with Alice's wallet
);
```

Process:
1. Concatenate transaction contents: `fromAddress|toAddress|amount|timestamp`
2. Sign the contents with the sender's **private key** using ECDSA
3. Store the signature in the transaction's `signature` field

### Key Security Points

- If the signing wallet doesn't match `fromAddress`, `createTransaction()` throws immediately
- The blockchain verifies the signature in `addTransaction()` using the public key — invalid signatures are rejected
- **Without the private key, you cannot spend someone else's coins** — this is the core of whitepaper §2

### Coinbase Transactions

Transactions with `fromAddress = null` and `signature = null` are **coinbase transactions** — mining rewards constructed by the miner. No signature needed (no one's coins are being spent).

---

## Chapter 3: Hashing — The Digital Fingerprint of Data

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
| **Avalanche effect** | Change one byte → completely different output |
| **Irreversible** | Cannot reverse-engineer input from output |

### Try It Yourself

```bash
node -e "console.log(require('crypto').createHash('sha256').update('hello').digest('hex'))"
# 2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824

node -e "console.log(require('crypto').createHash('sha256').update('hellp').digest('hex'))"
# Completely different output
```

---

## Chapter 4: Hash Chain — Detecting Tampering

> Corresponds to whitepaper §3: Timestamp Server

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

**A hash chain can only "detect" tampering, not "prevent" it.** If recomputing hashes has zero cost, an attacker could modify data and recalculate all subsequent hashes.

That's why we need Chapter 5: Proof of Work.

---

## Chapter 5: Proof of Work — Making Tampering Extremely Costly

> Corresponds to whitepaper §4: Proof-of-Work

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

### PoW's Dual Role

In this project, PoW only demonstrates the first role:

1. **✅ Makes tampering prohibitively expensive** — we can see this
2. **❌ Decentralized voting** — only meaningful with a multi-node network (one-CPU-one-vote)

---

## Chapter 6: Blocks — Why Batch Transactions Together

> 📄 Source: `src/block.ts`

Hash chain and PoW could work on individual transactions with no security loss. Blocks exist for **efficiency**.

| Dimension | 1 tx/record | ~4000 tx/block |
|-----------|-------------|---------------|
| PoW | Once per tx | 4000 txs share one |
| Network broadcast | One round per tx | One round for 4000 |
| Header overhead | 80 bytes per tx | 4000 txs share 80 bytes |

### Block Structure

```mermaid
block-beta
  columns 1
  Header["Block #2"]
  Meta["previousHash: 007a7d... ← links to previous block<br>timestamp / nonce"]
  block:Txs
    columns 1
    Tx1["Tx 1: Alice → Bob, 30 coins 🔏 sig:3045..."]
    Tx2["Tx 2: Alice → Charlie, 20 coins 🔏 sig:3044..."]
    Tx3["Tx 3: coinbase → Bob, 100 coins"]
  end
  Hash["hash: 00e3f1... ← hash of all contents above"]

  style Header fill:#36f,color:#fff
  style Txs fill:#ffd,stroke:#aa0
  style Hash fill:#dfd,stroke:#0a0
```

---

## Chapter 7: Full Workflow — From Transaction to On-Chain

> 📄 Source: `src/blockchain.ts`

### Transaction Lifecycle

```mermaid
flowchart LR
  W["Wallet signs<br>createTransaction()"] --> V["Verify sig + balance<br>addTransaction()"]
  V --> M["Transaction pool<br>mempool"]
  M --> B["New block<br>PoW complete"]
  B --> D(("On-chain ✓"))

  style D fill:#0a0,color:#fff
```

1. **Sign**: Sender signs the transaction with their private key
2. **Verify**: Blockchain verifies ECDSA signature using sender's public key, checks balance
3. **Pool**: Transaction enters the pending pool
4. **Bundle**: Miner constructs coinbase tx + pending txs → new block → PoW
5. **Chain**: New block appended, pending pool cleared

### Signature Verification Code

```ts
addTransaction(tx: Transaction): void {
  // Non-coinbase transactions must have valid signatures
  if (tx.fromAddress !== null) {
    if (!tx.signature) {
      throw new Error("Transaction must be signed!");
    }
    const payload = getTransactionPayload(tx);
    const isValidSig = Wallet.verify(payload, tx.signature, tx.fromAddress);
    if (!isValidSig) {
      throw new Error("Invalid transaction signature!");
    }
  }
  // ... balance check ...
}
```

### Balance Calculation

Balances are **computed** by iterating all transactions — no "account balance" field exists on chain.

### Chain Validation

Checks two things: (1) block hash correctness (2) previousHash matches the previous block.

---

## Chapter 8: Running the Demo

```bash
npm install
npm start
```

### Demo Flow

| Step | Action | What You See |
|------|--------|-------------|
| 1 | Create wallets | ECDSA secp256k1 key pairs |
| 2 | Create blockchain | Genesis block PoW process |
| 3 | Alice mines for initial funds | Coinbase transaction |
| 4 | Alice signs and sends transactions | 🔏 Signature attached to each tx |
| 5 | Bob mines and bundles transactions | Multiple signed txs batched into one block |
| 6 | Query balances | Balances computed by iterating transactions |
| 7 | Validate chain | Hash chain integrity check |
| 8 | Display full chain | Every tx shows its signature |
| 9 | **Forgery attempt** | **Bob's wallet tries to spend Alice's coins → rejected** |
| 10 | Simulate tampering | Modify data → hash mismatch → validation fails |

### Understanding the Output

```
👛 Alice:   30563010...cdd5     ← public key = address
👛 Bob:     30563010...61ff

📝 Tx added to pending pool: 30563010... → 30563010..., 30 coins
     30563010... → 30563010...: 30 coins 🔏 sig:30450221...   ← signed!
```

Signature forgery rejected:
```
🏴‍☠️ Attacker tries to spend Alice's coins using Bob's wallet...
✅ Rejected: Cannot sign transaction for a different wallet!
```

Tampering detected:
```
❌ Block #1 hash mismatch! Data may have been tampered with.
   Chain valid: ❌ Invalid — tampering detected!
```

---

## Chapter 9: What This Project Does NOT Implement

### ❌ Decentralization

This project is **single-node**. No second node to verify, no network broadcast, no forks.

Decentralization requires:
- Multiple nodes each maintaining independent chains
- New blocks broadcast over a P2P network
- Each node independently verifying before accepting
- **Longest chain rule** for fork resolution

### ❌ Double-Spend Protection (Network Level)

Single-node balance checks are fundamentally centralized. Real double-spend protection depends on P2P network + longest chain rule.

### ❌ Longest Chain Rule

When two miners find a block simultaneously, the chain forks:

```mermaid
flowchart LR
  N["... → Block N"] --> A["Block A (mined by X)"]
  N --> B["Block B (mined by Y)"]
```

Whichever branch grows longer first wins; the other is discarded. Not demonstrated here.

### What This Project DOES Correctly Show

| Mechanism | What It Demonstrates |
|-----------|---------------------|
| Digital signatures (ECDSA) | Only private key holders can authorize spending; **forgery is rejected** |
| Hash chain (previousHash) | Tampering can be **detected** |
| PoW (nonce search) | Tampering has extremely high **computational cost** |
| Coinbase transaction | Source of mining rewards (no central issuer) |
| Balance iteration | No accounts on-chain; balances are computed |

---

## Comparison: This Project vs Real Blockchain

| Concept | This Project | Bitcoin |
|---------|-------------|--------|
| Nodes | 1 (single machine) | Thousands of P2P nodes |
| Consensus | None (single node needs none) | PoW + longest chain rule |
| Tx signing | ECDSA secp256k1 ✅ | ECDSA secp256k1 |
| Tx verification | Signature verification + balance check | Signature verification + UTXO check |
| Double-spend | Single-node balance check | Network broadcast + longest chain |
| Balance model | Iterate and sum | UTXO (Unspent Transaction Output) |
| Block size | Unlimited | ~1-4 MB |
| Block time | Instant | ~10 minutes |
| Coinbase | Miner-created, unverified | Miner-created, network-verified amount |
| Data structure | Array | Merkle Tree |

---

## Next Steps

### 🌐 1. Add P2P Networking (Complete Layer 4)

Use WebSocket to simulate multiple nodes with broadcast, independent verification, and longest chain rule:

```mermaid
flowchart LR
  A["Node A"] <--> B["Node B"]
  A <--> C["Node C"]
  B <--> C
```

This is the key to demonstrating decentralization and double-spend protection.

### 🌳 2. Implement Merkle Tree

Organize transactions into a tree structure so you only need the root hash to verify any transaction's inclusion in a block.

### ⚡ 3. Implement PoS (Proof of Stake)

Ethereum has already switched from PoW to PoS, replacing hashpower competition with staking.

---

## Summary

The Bitcoin whitepaper's system has 4 layers, each solving a specific problem:

| Layer | Problem It Solves | This Project |
|-------|-------------------|-------------|
| Digital signatures | Who is authorized to spend this money? | ✅ |
| Hash chain | Has the data been modified? | ✅ |
| PoW | How costly is it to modify data? | ✅ |
| P2P + longest chain | How does the network agree on history? | ❌ |

This project demonstrates the first three layers. Only the P2P network layer — decentralized consensus — remains.

But remember: **without a P2P network, what you see is a single-machine database with signature verification and tamper resistance — not a real blockchain yet.**

Happy Hacking! 🚀
