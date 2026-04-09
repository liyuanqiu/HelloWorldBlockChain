/**
 * 🚀 Hello World Blockchain — Demo Entry Point
 *
 * This file demonstrates core blockchain concepts through a complete scenario:
 *
 *  1. Create a blockchain instance (with genesis block)
 *  2. Add transactions to the pending pool
 *  3. Miners mine blocks, bundling transactions
 *  4. Query balances
 *  5. Validate chain integrity
 *  6. Simulate a tampering attack, showing how the blockchain detects it
 */

import { Blockchain } from "./blockchain.js";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 1: Create the blockchain
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("📌 Step 1: Create blockchain (difficulty=2, mining reward=100 coins)\n");
const coin = new Blockchain(2, 100);
console.log("✅ Blockchain created. Genesis block mined.\n");

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 2: Create some transactions
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("📌 Step 2: Create transactions\n");

// First, let a miner mine to get initial funds
coin.minePendingTransactions("Alice");

// Now Alice has 100 coins (mining reward) and can make transfers
console.log("\n--- Adding new transactions ---");
coin.addTransaction("Alice", "Bob", 30);
coin.addTransaction("Alice", "Charlie", 20);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 3: Miners mine blocks, bundling transactions
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("\n📌 Step 3: Miner Bob mines and bundles pending transactions");
coin.minePendingTransactions("Bob");

// Add more transactions
console.log("\n--- Adding more transactions ---");
coin.addTransaction("Bob", "Charlie", 15);

console.log("\n📌 Miner Charlie mines");
coin.minePendingTransactions("Charlie");

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 4: Query balances
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("\n📌 Step 4: Query balances\n");

const addresses = ["Alice", "Bob", "Charlie"] as const;
for (const addr of addresses) {
  console.log(`  💰 ${addr}'s balance: ${coin.getBalanceOfAddress(addr)} coins`);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 5: Validate chain integrity
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("\n📌 Step 5: Validate blockchain integrity\n");

const isValid = coin.isChainValid();
console.log(`  Chain valid: ${isValid ? "✅ Valid" : "❌ Invalid"}`);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 6: Display the full blockchain
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("\n📌 Step 6: Display the full blockchain");
coin.displayChain();

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 7: Simulate a tampering attack
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("\n📌 Step 7: Simulate a tampering attack 🏴‍☠️\n");
console.log("  🏴‍☠️ Attacker attempts to modify block #1's transaction data...\n");

// Tamper with block #1's transaction data (simulate an attack)
const targetBlock = coin.chain[1]!;
// Use Object.assign to forcibly modify readonly properties (simulate low-level tampering)
Object.assign(targetBlock, {
  transactions: [
    {
      fromAddress: null,
      toAddress: "Hacker",
      amount: 999999,
      timestamp: Date.now(),
    },
  ],
});

console.log("  🔍 Re-validating blockchain after tampering...\n");
const isValidAfterTamper = coin.isChainValid();
console.log(
  `\n  Chain valid: ${isValidAfterTamper ? "✅ Valid" : "❌ Invalid — tampering detected!"}`,
);

console.log("\n🎓 Demo complete! This project demonstrates 2 of 4 layers from the Bitcoin whitepaper:");
console.log("   ✅ Hash chain: previousHash links blocks; tampering any data is detectable");
console.log("   ✅ Proof of Work: makes recomputing hashes prohibitively expensive");
console.log("");
console.log("   The other 2 layers require a multi-node network:");
console.log("   ❌ P2P + longest chain rule: miners compete, resolve forks, reach decentralized consensus");
console.log("   ❌ Digital signatures: prove transactions were initiated by the address owner");
console.log("");
console.log("   Full Bitcoin = digital signatures + hash chain + PoW + P2P network");
