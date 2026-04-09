/**
 * 🔗 Transaction
 *
 * The most basic data unit in a blockchain. Each transaction records:
 * - Sender address (fromAddress)
 * - Recipient address (toAddress)
 * - Transfer amount (amount)
 * - Timestamp (timestamp)
 *
 * 💡 Simplification:
 *    In real Bitcoin, transactions form a chain of digital signatures (whitepaper §2).
 *    Coin ownership is transferred via signature chains.
 *    Here we simplify to address strings + amounts.
 */
export interface Transaction {
  readonly fromAddress: string | null; // null = coinbase tx (mining reward, constructed by the miner)
  readonly toAddress: string;
  readonly amount: number;
  readonly timestamp: number;
}

/**
 * Create a new transaction.
 */
export function createTransaction(
  fromAddress: string | null,
  toAddress: string,
  amount: number,
): Transaction {
  return Object.freeze({
    fromAddress,
    toAddress,
    amount,
    timestamp: Date.now(),
  });
}
