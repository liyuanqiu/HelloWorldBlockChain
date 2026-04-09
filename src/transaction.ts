/**
 * 🔗 Transaction (whitepaper §2 — Digital Signatures)
 *
 * Each transaction records a transfer and is cryptographically signed by the sender.
 *
 * Fields:
 * - fromAddress: Sender's public key (hex). null = coinbase (mining reward).
 * - toAddress:   Recipient's public key (hex).
 * - amount:      Transfer amount.
 * - timestamp:   Creation time.
 * - signature:   ECDSA signature over the transaction payload, proving the sender
 *                authorized this spend. Verified by anyone using fromAddress (public key).
 *
 * Coinbase transactions (fromAddress = null) have no signature — they are constructed
 * by the miner and validated by protocol rules (correct reward amount).
 */
export interface Transaction {
  readonly fromAddress: string | null;
  readonly toAddress: string;
  readonly amount: number;
  readonly timestamp: number;
  readonly signature: string | null; // null for coinbase transactions
}

/**
 * Compute the payload string used for signing and verification.
 */
export function getTransactionPayload(tx: Pick<Transaction, "fromAddress" | "toAddress" | "amount" | "timestamp">): string {
  return [tx.fromAddress, tx.toAddress, tx.amount, tx.timestamp].join("|");
}

import { Wallet } from "./wallet.js";

/**
 * Create and sign a new transaction.
 *
 * The sender's wallet signs the transaction payload, proving ownership.
 * For coinbase transactions (no sender), pass null for senderWallet.
 */
export function createTransaction(
  fromAddress: string | null,
  toAddress: string,
  amount: number,
  senderWallet: Wallet | null = null,
): Transaction {
  const timestamp = Date.now();
  const partial = { fromAddress, toAddress, amount, timestamp };

  let signature: string | null = null;
  if (senderWallet) {
    // Verify the wallet matches the fromAddress
    if (senderWallet.publicKey !== fromAddress) {
      throw new Error("Cannot sign transaction for a different wallet!");
    }
    signature = senderWallet.sign(getTransactionPayload(partial));
  }

  return Object.freeze({ ...partial, signature });
}
