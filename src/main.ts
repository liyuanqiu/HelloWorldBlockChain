/**
 * 🚀 Hello World Blockchain — Demo Entry Point
 *
 * This file demonstrates core blockchain concepts through a complete scenario:
 *
 *  1. Create wallets (ECDSA key pairs)
 *  2. Create a blockchain instance (with genesis block)
 *  3. Mine to earn initial funds
 *  4. Sign and submit transactions
 *  5. Mine to bundle transactions into blocks
 *  6. Query balances
 *  7. Validate chain integrity
 *  8. Display the full chain
 *  9. Demonstrate signature rejection (forgery attempt)
 * 10. Simulate a tampering attack
 */

import { Blockchain } from "./blockchain.js";
import { createTransaction } from "./transaction.js";
import { Wallet } from "./wallet.js";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 1: Create wallets
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("📌 Step 1: Create wallets (ECDSA secp256k1 key pairs)\n");

const aliceWallet = new Wallet();
const bobWallet = new Wallet();
const charlieWallet = new Wallet();

console.log(`  👛 Alice:   ${aliceWallet.shortAddress}`);
console.log(`  👛 Bob:     ${bobWallet.shortAddress}`);
console.log(`  👛 Charlie: ${charlieWallet.shortAddress}`);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 2: Create the blockchain
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("\n📌 Step 2: Create blockchain (difficulty=2, mining reward=100 coins)\n");
const coin = new Blockchain(2, 100);
console.log("✅ Blockchain created. Genesis block mined.\n");

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 3: Mine to earn initial funds
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("📌 Step 3: Alice mines to earn initial funds");
coin.minePendingTransactions(aliceWallet.publicKey);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 4: Sign and submit transactions
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("\n📌 Step 4: Alice signs and sends transactions\n");

// Alice signs tx with her private key — only she can authorize spending from her address
const tx1 = createTransaction(aliceWallet.publicKey, bobWallet.publicKey, 30, aliceWallet);
const tx2 = createTransaction(aliceWallet.publicKey, charlieWallet.publicKey, 20, aliceWallet);
coin.addTransaction(tx1);
coin.addTransaction(tx2);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 5: Bob mines and bundles transactions
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("\n📌 Step 5: Bob mines and bundles pending transactions");
coin.minePendingTransactions(bobWallet.publicKey);

// Bob sends to Charlie
console.log("\n--- Bob signs a transaction ---");
const tx3 = createTransaction(bobWallet.publicKey, charlieWallet.publicKey, 15, bobWallet);
coin.addTransaction(tx3);

console.log("\n📌 Charlie mines");
coin.minePendingTransactions(charlieWallet.publicKey);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 6: Query balances
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("\n📌 Step 6: Query balances\n");

const wallets = [
  { name: "Alice", wallet: aliceWallet },
  { name: "Bob", wallet: bobWallet },
  { name: "Charlie", wallet: charlieWallet },
];
for (const { name, wallet } of wallets) {
  console.log(`  💰 ${name}'s balance: ${coin.getBalanceOfAddress(wallet.publicKey)} coins`);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 7: Validate chain integrity
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("\n📌 Step 7: Validate blockchain integrity\n");

const isValid = coin.isChainValid();
console.log(`  Chain valid: ${isValid ? "✅ Valid" : "❌ Invalid"}`);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 8: Display the full blockchain
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("\n📌 Step 8: Display the full blockchain");
coin.displayChain();

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 9: Signature rejection demo (forgery attempt)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("\n📌 Step 9: Demonstrate signature rejection 🔒\n");
console.log("  🏴‍☠️ Attacker tries to spend Alice's coins using Bob's wallet...\n");

try {
  // Bob tries to forge a transaction FROM Alice's address — signed with Bob's key
  const forgedTx = createTransaction(aliceWallet.publicKey, bobWallet.publicKey, 10, bobWallet);
  coin.addTransaction(forgedTx);
  console.log("  ⚠️ This should not happen!");
} catch (e) {
  console.log(`  ✅ Rejected: ${(e as Error).message}`);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📌 Step 10: Simulate a tampering attack
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
console.log("\n📌 Step 10: Simulate a tampering attack 🏴‍☠️\n");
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
      signature: null,
    },
  ],
});

console.log("  🔍 Re-validating blockchain after tampering...\n");
const isValidAfterTamper = coin.isChainValid();
console.log(
  `\n  Chain valid: ${isValidAfterTamper ? "✅ Valid" : "❌ Invalid — tampering detected!"}`,
);

console.log("\n🎓 Demo complete! This project demonstrates 3 of 4 layers from the Bitcoin whitepaper:");
console.log("   ✅ Digital signatures: only private key holders can authorize spending");
console.log("   ✅ Hash chain: previousHash links blocks; tampering any data is detectable");
console.log("   ✅ Proof of Work: makes recomputing hashes prohibitively expensive");
console.log("");
console.log("   The remaining layer requires a multi-node network:");
console.log("   ❌ P2P + longest chain rule: miners compete, resolve forks, reach decentralized consensus");
console.log("");
console.log("   Full Bitcoin = digital signatures + hash chain + PoW + P2P network");
