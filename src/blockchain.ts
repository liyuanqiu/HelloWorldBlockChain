/**
 * ⛓️ Blockchain
 *
 * This project simulates a single-node blockchain, demonstrating:
 *
 * ✅ What this project can show:
 *   - Hash chain (previousHash linkage) — tamper detection
 *   - Proof of Work (PoW) — makes tampering prohibitively expensive
 *   - Digital signatures (ECDSA/secp256k1) — transaction ownership verification
 *   - Transaction batching & balance queries — basic ledger functionality
 *
 * ❌ What this project cannot show (requires multi-node P2P network):
 *   - Decentralization — multiple nodes each maintaining their own chain
 *   - Consensus — longest chain rule, fork resolution, multi-miner competition
 *   - Double-spend protection — requires network broadcast + consensus
 *
 * 💡 Full Bitcoin = digital signatures + timestamp chain + PoW + P2P network.
 *    This project implements the first three layers.
 */

import { Block } from "./block.js";
import { createTransaction, getTransactionPayload, type Transaction } from "./transaction.js";
import { Wallet } from "./wallet.js";

export class Blockchain {
  readonly chain: Block[];
  readonly difficulty: number;
  readonly miningReward: number;

  // Pending transaction pool (mempool) — transactions not yet included in a block
  #pendingTransactions: Transaction[] = [];

  constructor(difficulty = 2, miningReward = 100) {
    this.difficulty = difficulty;
    this.miningReward = miningReward;
    // First block in the chain: the genesis block
    this.chain = [this.#createGenesisBlock()];
  }

  /**
   * 🌍 Create the genesis block.
   *
   * The genesis block is the first block in the chain. It has no predecessor,
   * so previousHash is set to "0".
   * Bitcoin's genesis block was created by Satoshi Nakamoto on January 3, 2009.
   */
  #createGenesisBlock(): Block {
    const genesisBlock = new Block(0, [], "0");
    genesisBlock.mineBlock(this.difficulty);
    return genesisBlock;
  }

  /**
   * Get the latest block in the chain.
   */
  get latestBlock(): Block {
    return this.chain.at(-1)!;
  }

  /**
   * Get the current pending transactions (read-only copy).
   */
  get pendingTransactions(): readonly Transaction[] {
    return [...this.#pendingTransactions];
  }

  /**
   * 📝 Add a signed transaction to the pending pool.
   *
   * Validates:
   *  1. Basic parameters (recipient, amount > 0)
   *  2. Sender has sufficient balance
   *  3. Transaction is signed by the sender's private key (ECDSA verification)
   *     → This is Layer 1 of the whitepaper: only the private key holder can spend
   */
  addTransaction(tx: Transaction): void {
    if (!tx.toAddress) {
      throw new Error("Transaction must include a recipient address");
    }
    if (tx.amount <= 0) {
      throw new Error("Transaction amount must be greater than 0");
    }

    // Non-coinbase transactions require signature verification
    if (tx.fromAddress !== null) {
      if (!tx.signature) {
        throw new Error("Transaction must be signed!");
      }

      const payload = getTransactionPayload(tx);
      const isValidSig = Wallet.verify(payload, tx.signature, tx.fromAddress);
      if (!isValidSig) {
        throw new Error("Invalid transaction signature!");
      }

      // Balance check
      const balance = this.getBalanceOfAddress(tx.fromAddress);
      if (balance < tx.amount) {
        throw new Error(
          `Insufficient balance! ${tx.fromAddress.slice(0, 8)}... has ${balance}, but attempted to send ${tx.amount}`,
        );
      }
    }

    this.#pendingTransactions.push(tx);
    const from = tx.fromAddress ? `${tx.fromAddress.slice(0, 8)}...` : "coinbase";
    console.log(`  📝 Tx added to pending pool: ${from} → ${tx.toAddress.slice(0, 8)}..., ${tx.amount} coins`);
  }

  /**
   * ⛏️ Mine — bundle pending transactions into a new block.
   *
   * Process:
   *  1. Miner constructs a coinbase tx, awarding the reward to themselves (whitepaper §6).
   *     There is no central "system" issuing rewards — miners create them, and the
   *     network validates the amount per protocol rules.
   *  2. Bundle pending transactions + coinbase tx into a new block
   *  3. Perform Proof of Work (PoW) on the new block
   *  4. Append the new block to the chain
   *  5. Clear the pending transaction pool
   *
   * ⚠️ In real Bitcoin, multiple miners compete simultaneously. The first to finish
   *    PoW broadcasts the block to the network, and other nodes verify before accepting.
   *    This project is single-node with no competition.
   */
  minePendingTransactions(minerAddress: string): Block {
    console.log(`\n🔨 Miner [${minerAddress.slice(0, 8)}...] starts mining...`);

    // Create mining reward (coinbase transaction)
    const rewardTx = createTransaction(null, minerAddress, this.miningReward);

    // Bundle pending transactions + reward tx into a new block
    const allTransactions = [...this.#pendingTransactions, rewardTx];
    const newBlock = new Block(
      this.chain.length,
      allTransactions,
      this.latestBlock.hash,
    );

    // Perform Proof of Work
    newBlock.mineBlock(this.difficulty);

    // Append the new block to the chain
    this.chain.push(newBlock);
    console.log(`  🎉 Block #${newBlock.index} successfully added to the chain!`);

    // Clear the pending pool
    this.#pendingTransactions = [];

    return newBlock;
  }

  /**
   * 💰 Query the balance of a given address.
   *
   * Iterates through all transactions in every block:
   *  - If the address is the sender → balance decreases
   *  - If the address is the recipient → balance increases
   *
   * 💡 Bitcoin actually uses the UTXO (Unspent Transaction Output) model, which is
   *    more complex. Ethereum uses an account balance model, closer to our simplified
   *    version.
   */
  getBalanceOfAddress(address: string): number {
    let balance = 0;

    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.fromAddress === address) {
          balance -= tx.amount;
        }
        if (tx.toAddress === address) {
          balance += tx.amount;
        }
      }
    }

    return balance;
  }

  /**
   * ✅ Validate the integrity of the entire chain.
   *
   * Checks two things (skipping the genesis block):
   *  1. Hash verification: recompute the block hash and compare with the stored value
   *     → mismatch = data has been tampered with
   *  2. Link verification: does previousHash equal the previous block's hash?
   *     → mismatch = chain is broken
   *
   * ⚠️ On a single node, this can only detect "has the local data been modified?".
   *    In a real network, each node validates independently, then the longest chain
   *    rule selects the chain with the most cumulative PoW — that is full consensus.
   */
  isChainValid(): boolean {
    for (let i = 1; i < this.chain.length; i++) {
      const current = this.chain[i]!;
      const previous = this.chain[i - 1]!;

      // Check 1: Is the block hash correct?
      if (current.hash !== current.calculateHash()) {
        console.error(`❌ Block #${current.index} hash mismatch! Data may have been tampered with.`);
        return false;
      }

      // Check 2: Is the chain link intact?
      if (current.previousHash !== previous.hash) {
        console.error(`❌ Block #${current.index} previousHash does not match the previous block! Chain is broken.`);
        return false;
      }
    }

    return true;
  }

  /**
   * Print an overview of the entire chain.
   */
  displayChain(): void {
    console.log("\n" + "🔗".repeat(30));
    console.log("          ⛓️  Blockchain Overview");
    console.log("🔗".repeat(30));
    console.log(`  Total blocks: ${this.chain.length}`);
    console.log(`  Difficulty:   ${this.difficulty}`);
    console.log(`  Mining reward: ${this.miningReward} coins`);

    for (const block of this.chain) {
      block.display();
    }
  }
}
