/**
 * 👛 Wallet (whitepaper §2 — Digital Signatures)
 *
 * Each wallet holds an ECDSA key pair (secp256k1 curve — same as Bitcoin):
 *   - Private key: used to SIGN transactions (proves you authorized the spend)
 *   - Public key:  serves as your "address" and is used by others to VERIFY your signature
 *
 * In real Bitcoin, the address is a hash of the public key (Base58Check encoded).
 * Here we use the raw hex-encoded public key as the address for simplicity.
 */

import {
  generateKeyPairSync,
  createSign,
  createVerify,
  type KeyObject,
} from "node:crypto";

export class Wallet {
  readonly publicKey: string;
  readonly #privateKey: KeyObject;

  constructor() {
    const { publicKey, privateKey } = generateKeyPairSync("ec", {
      namedCurve: "secp256k1",
    });

    this.#privateKey = privateKey;

    // Export public key as hex string — this is the wallet's "address"
    this.publicKey = publicKey
      .export({ type: "spki", format: "der" })
      .toString("hex");
  }

  /**
   * Sign arbitrary data with this wallet's private key.
   * Returns the signature as a hex string.
   */
  sign(data: string): string {
    const signer = createSign("SHA256");
    signer.update(data);
    signer.end();
    return signer.sign(this.#privateKey, "hex");
  }

  /**
   * Verify a signature against data and a public key (hex string).
   * This is a static method — anyone can verify without the private key.
   */
  static verify(data: string, signature: string, publicKeyHex: string): boolean {
    const publicKeyDer = Buffer.from(publicKeyHex, "hex");
    const verifier = createVerify("SHA256");
    verifier.update(data);
    verifier.end();
    return verifier.verify(
      { key: publicKeyDer, format: "der", type: "spki" },
      signature,
      "hex",
    );
  }

  /**
   * Short display address (first 8 + last 4 hex chars).
   */
  get shortAddress(): string {
    return `${this.publicKey.slice(0, 8)}...${this.publicKey.slice(-4)}`;
  }
}
