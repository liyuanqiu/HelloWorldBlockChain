/**
 * 🧱 Block
 *
 * A block serves two roles:
 *
 * 1. A node in the hash chain (whitepaper §3 — timestamp server)
 *    - previousHash links blocks into an ordered chain; tampering breaks all subsequent hashes
 *    - nonce + PoW makes recomputing hashes prohibitively expensive (whitepaper §4)
 *    → Together these provide tamper resistance
 *
 * 2. A batch container for transactions
 *    - Bundles multiple transactions to share a single PoW, improving efficiency
 *    - This concept originates from Haber & Stornetta's 1991 timestamp paper
 *    → Security does not depend on batching, but the system is impractical without it
 *
 * Fields:
 * - index:        Position in the chain
 * - timestamp:    Block creation time
 * - transactions: Batched transactions
 * - previousHash: Hash of the previous block (forms the chain)
 * - hash:         This block's hash (computed from all contents)
 * - nonce:        PoW counter
 */

import { hash } from "node:crypto";
import type { Transaction } from "./transaction.js";

export class Block {
  readonly index: number;
  readonly timestamp: number;
  readonly transactions: readonly Transaction[];
  readonly previousHash: string;

  hash: string;
  nonce: number;

  constructor(
    index: number,
    transactions: readonly Transaction[],
    previousHash: string,
  ) {
    this.index = index;
    this.timestamp = Date.now();
    this.transactions = transactions;
    this.previousHash = previousHash;
    this.nonce = 0;
    // Compute initial hash
    this.hash = this.calculateHash();
  }

  /**
   * 🔐 Compute the SHA-256 hash of this block.
   *
   * Concatenates all key fields and produces a digest via SHA-256.
   * Uses the built-in Node.js crypto module.
   *
   * SHA-256 properties:
   *   1. Deterministic — same input always yields the same output
   *   2. Avalanche effect — a tiny input change completely alters the output
   *   3. Irreversible — cannot reverse-engineer the original data from the hash
   */
  calculateHash(): string {
    const data = [
      this.index,
      this.previousHash,
      this.timestamp,
      JSON.stringify(this.transactions),
      this.nonce,
    ].join("|");

    // Node.js built-in crypto.hash() (added in v21.7+)
    // More concise than the traditional createHash().update().digest() chain
    return hash("sha256", data, "hex");
  }

  /**
   * ⛏️ Mining (Proof of Work)
   *
   * PoW serves two roles in Bitcoin (whitepaper §4):
   *
   * 1. Makes tampering with history prohibitively expensive
   *    After modifying a block, all subsequent blocks' PoW must be redone.
   *
   * 2. Enables decentralized "voting"
   *    In a P2P network, miners compete for block-creation rights via hashpower
   *    (one-CPU-one-vote); the longest chain = the majority vote.
   *    ⚠️ This project is single-node and cannot demonstrate this.
   *
   * Mechanism: increment nonce, recompute hash, until the first N chars are "0".
   * Higher difficulty → more leading zeros → exponential computation → slower mining.
   */
  mineBlock(difficulty: number): void {
    const target = "0".repeat(difficulty);

    console.log(`  ⛏️  Mining... (difficulty: ${difficulty}, target prefix: "${target}")`);
    const startTime = performance.now();

    while (!this.hash.startsWith(target)) {
      this.nonce++;
      this.hash = this.calculateHash();
    }

    const elapsed = (performance.now() - startTime).toFixed(2);
    console.log(`  ✅ Block mined! ${elapsed}ms, nonce=${this.nonce}`);
    console.log(`     Hash: ${this.hash}`);
  }

  /**
   * Display block information in a human-readable format.
   */
  display(): void {
    console.log(`\n${"═".repeat(60)}`);
    console.log(`  📦 Block #${this.index}`);
    console.log(`${"─".repeat(60)}`);
    console.log(`  🕐 Time:      ${new Date(this.timestamp).toLocaleString()}`);
    console.log(`  🔗 Prev Hash: ${this.previousHash.slice(0, 20)}...`);
    console.log(`  🔑 Hash:      ${this.hash.slice(0, 20)}...`);
    console.log(`  🎲 Nonce:     ${this.nonce}`);
    console.log(`  📝 Tx Count:  ${this.transactions.length}`);

    for (const tx of this.transactions) {
      const from = tx.fromAddress
        ? `${tx.fromAddress.slice(0, 8)}...`
        : "⛏️  coinbase (mining reward)";
      const to = `${tx.toAddress.slice(0, 8)}...`;
      const sig = tx.signature ? ` 🔏 sig:${tx.signature.slice(0, 8)}...` : "";
      console.log(`     ${from} → ${to}: ${tx.amount} coins${sig}`);
    }

    console.log(`${"═".repeat(60)}`);
  }
}
