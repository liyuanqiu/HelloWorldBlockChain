# 🔗 Hello World 区块链 —— 从零理解区块链底层原理

> 用 TypeScript 手写一条迷你区块链。本项目演示比特币白皮书 4 层架构中的 3 层（数字签名 + 哈希链 + PoW），并明确标注哪些部分我们**没有**实现。

## 比特币白皮书的 4 层架构

在进入代码之前，先建立全局视角。中本聪的比特币系统由 4 层构成，每层解决一个问题：

```mermaid
block-beta
  columns 1
  L4["❌ 第 4 层：P2P 网络 + 最长链规则（白皮书第 5 节）<br>多节点各持一份链，最长链 = 共识，解决分叉和双花"]
  L3["✅ 第 3 层：工作量证明 / PoW（白皮书第 4 节）<br>让创建和篡改记录的成本极高；用算力'投票'竞争出块权"]
  L2["✅ 第 2 层：时间戳链 / 哈希链（白皮书第 3 节）<br>previousHash 把记录串成有序链，篡改一条记录则后面全断"]
  L1["✅ 第 1 层：数字签名（白皮书第 2 节）<br>用私钥签名证明'这笔交易是我发起的'，防止伪造交易"]

  style L4 fill:#fee,stroke:#c00
  style L3 fill:#efe,stroke:#0a0
  style L2 fill:#efe,stroke:#0a0
  style L1 fill:#efe,stroke:#0a0
```

**本项目实现了第 1、2、3 层**——你能看到数字签名如何阻止伪造交易、哈希如何检测篡改、PoW 如何让篡改代价极高。去中心化（第 4 层）需要 P2P 网络，不在本项目范围内。

理解这个边界很重要：**不要以为跑通了这个项目就理解了完整的区块链。**

---

## 目录

- [前置知识](#前置知识)
- [项目结构](#项目结构)
- [第一章：钱包与数字签名 —— 证明"这笔钱是我花的"](#第一章钱包与数字签名--证明这笔钱是我花的)
- [第二章：交易 —— 签名过的账本记录](#第二章交易--签名过的账本记录)
- [第三章：哈希 —— 数据的数字指纹](#第三章哈希--数据的数字指纹)
- [第四章：哈希链 —— 检测篡改的机制](#第四章哈希链--检测篡改的机制)
- [第五章：工作量证明 —— 让篡改代价极高](#第五章工作量证明--让篡改代价极高)
- [第六章：区块 —— 为什么要批量打包交易](#第六章区块--为什么要批量打包交易)
- [第七章：完整流程 —— 从交易到上链](#第七章完整流程--从交易到上链)
- [第八章：运行演示](#第八章运行演示)
- [第九章：本项目没有实现什么](#第九章本项目没有实现什么)
- [概念对照表：本项目 vs 真实区块链](#概念对照表本项目-vs-真实区块链)
- [进阶方向](#进阶方向)

---

## 前置知识

你只需要了解：
- TypeScript / JavaScript 基础语法
- 什么是类（class）和接口（interface）
- 终端的基本使用

**不需要**提前了解密码学或区块链。

---

## 项目结构

```
blockchain/
├── src/
│   ├── wallet.ts        ← 钱包：ECDSA 密钥对生成、签名、验签
│   ├── transaction.ts   ← 交易数据结构 + 签名
│   ├── block.ts         ← 区块：哈希链节点 + 交易批量容器 + PoW
│   ├── blockchain.ts    ← 单节点区块链：签名验证 + 串联区块 + 验证 + 余额
│   └── main.ts          ← 演示入口
├── package.json
└── tsconfig.json
```

---

## 第一章：钱包与数字签名 —— 证明"这笔钱是我花的"

> 📄 源码：`src/wallet.ts`
> 对应白皮书第 2 节：Transactions（数字签名链）

这是比特币安全性的**第一层**。在没有数字签名的世界里，任何人都可以写一笔"Alice 给我转 100 币"的交易——因为没有机制证明 Alice 本人同意了这笔转账。

### 公钥密码学：一对密钥

每个用户生成一对密钥：

```mermaid
flowchart LR
  KG["密钥生成<br>ECDSA secp256k1"] --> PRI["🔒 私钥<br>只有自己知道"]
  KG --> PUB["🔓 公钥<br>公开 = 你的地址"]
```

| 密钥 | 谁持有 | 用途 |
|------|--------|------|
| **私钥** | 只有自己 | 签名交易（"这笔转账是我授权的"） |
| **公钥** | 所有人 | 验证签名（"这个签名确实是那个地址的主人签的"） |

### 代码

```ts
import { generateKeyPairSync, createSign, createVerify } from "node:crypto";

export class Wallet {
  readonly publicKey: string;   // 公钥 hex = 你的"地址"
  readonly #privateKey: KeyObject; // 私钥，永远不暴露

  constructor() {
    const { publicKey, privateKey } = generateKeyPairSync("ec", {
      namedCurve: "secp256k1",  // 比特币使用的椭圆曲线
    });
    this.#privateKey = privateKey;
    this.publicKey = publicKey.export({ type: "spki", format: "der" }).toString("hex");
  }

  sign(data: string): string { /* 用私钥签名 */ }
  static verify(data: string, signature: string, publicKeyHex: string): boolean { /* 用公钥验签 */ }
}
```

### 为什么用 secp256k1？

这是比特币选择的椭圆曲线。它的安全性基于椭圆曲线离散对数问题——从私钥推导公钥是容易的，但从公钥反推私钥在计算上不可行。

### 签名的工作流程

```mermaid
flowchart LR
  subgraph 发送方
    DATA["交易内容"] --> SIGN["私钥签名"]
    SIGN --> SIG["签名 (hex)"]
  end
  subgraph 接收方/全网
    SIG --> VERIFY["公钥验证"]
    DATA2["交易内容"] --> VERIFY
    VERIFY --> RESULT{"✅ 有效<br>❌ 无效"}
  end
```

---

## 第二章：交易 —— 签名过的账本记录

> 📄 源码：`src/transaction.ts`

区块链本质是一个**账本**。每条记录是一笔**经过签名的交易**。

```ts
export interface Transaction {
  readonly fromAddress: string | null;  // 发送方公钥（null = coinbase）
  readonly toAddress: string;           // 接收方公钥
  readonly amount: number;              // 金额
  readonly timestamp: number;           // 时间戳
  readonly signature: string | null;    // ECDSA 签名（coinbase 无签名）
}
```

### 创建并签名一笔交易

```ts
const tx = createTransaction(
  aliceWallet.publicKey,    // from: Alice 的公钥
  bobWallet.publicKey,      // to: Bob 的公钥
  30,                       // amount: 30 coins
  aliceWallet,              // 用 Alice 的钱包签名
);
```

流程：
1. 拼接交易内容：`fromAddress|toAddress|amount|timestamp`
2. 用发送方的**私钥**对内容进行 ECDSA 签名
3. 签名存入交易的 `signature` 字段

### 关键安全点

- 如果签名钱包和 `fromAddress` 不匹配，`createTransaction()` 立即抛错
- 区块链在 `addTransaction()` 时用公钥验签——签名无效则拒绝
- **没有私钥就无法花别人的币**——这就是白皮书第 2 节的核心

### Coinbase 交易

`fromAddress` 为 `null`、`signature` 为 `null` 的交易是 **coinbase 交易**——矿工自己构造的挖矿奖励。无需签名（因为没有"花别人的币"）。

---

## 第三章：哈希 —— 数据的数字指纹

哈希函数把**任意长度**的数据转换成**固定长度**的字符串。本项目用 **SHA-256**，输出 64 位十六进制字符。

```ts
calculateHash(): string {
  const data = [
    this.index, this.previousHash, this.timestamp,
    JSON.stringify(this.transactions), this.nonce,
  ].join("|");

  return hash("sha256", data, "hex");
}
```

### SHA-256 的三个关键特性

| 特性 | 含义 |
|------|------|
| **确定性** | 相同输入 → 永远相同输出 |
| **雪崩效应** | 输入改一个字节 → 输出完全不同 |
| **不可逆** | 无法从输出反推输入 |

### 动手感受

```bash
node -e "console.log(require('crypto').createHash('sha256').update('hello').digest('hex'))"
# 2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824

node -e "console.log(require('crypto').createHash('sha256').update('hellp').digest('hex'))"
# 完全不同的输出
```

只改了一个字母，哈希就完全不同。这就是**雪崩效应**。

---

## 第四章：哈希链 —— 检测篡改的机制

> 对应白皮书第 3 节：Timestamp Server

每条记录包含一个 `previousHash` 字段，存储上一条记录的哈希：

```mermaid
flowchart RL
  R2["记录 #2<br>prev: B<br>hash: C"] --> R1["记录 #1<br>prev: A<br>hash: B"] --> R0["记录 #0<br>hash: A"]
```

### 如果有人改了记录 #1

```mermaid
flowchart TB
  subgraph before["篡改前 ✅"]
    direction RL
    B2["记录 #2<br>prev: BBB<br>hash: CCC"] -->|prev 匹配| B1["记录 #1<br>数据: Alice→Bob: 30<br>hash: BBB"]
  end
  subgraph after["篡改后 ❌"]
    direction RL
    A2["记录 #2<br>prev: BBB<br>hash: CCC"] -.-x|"BBB ≠ XXX!"| A1["记录 #1<br>数据: Alice→Hacker: 999999<br>hash: XXX"]
  end

  style before fill:#efe,stroke:#0a0
  style after fill:#fee,stroke:#c00
```

**哈希链只能「检测」篡改，不能「阻止」篡改。** 如果重新计算哈希没有任何成本，攻击者可以改完数据后把后面所有哈希都重算一遍——链照样是完整的。

所以需要第五章：工作量证明。

---

## 第五章：工作量证明 —— 让篡改代价极高

> 对应白皮书第 4 节：Proof-of-Work

### 问题

哈希链能检测篡改，但重新计算哈希太快了（微秒级）。

### 解决

PoW 人为增加计算一个「合格」哈希的难度：

> **不断尝试不同的 nonce 值，直到哈希以 N 个 "0" 开头。**

```ts
mineBlock(difficulty: number): void {
  const target = "0".repeat(difficulty);
  while (!this.hash.startsWith(target)) {
    this.nonce++;
    this.hash = this.calculateHash();
  }
}
```

### 难度 vs 尝试次数

| 难度 | 前缀 | 平均尝试次数 |
|------|------|-------------|
| 2 | `00` | ~256 次 |
| 4 | `0000` | ~65,536 次 |
| 6 | `000000` | ~16,777,216 次 |
| 8 | `00000000` | ~40 亿次 |

### nonce 是什么

`nonce` = "number used once"。纯粹是个计数器，每次 +1 改变哈希输入。

### PoW 的双重角色

在本项目中，PoW 只体现了第一个角色：

1. **✅ 让篡改代价极高** —— 我们能看到
2. **❌ 去中心化投票** —— 需要多节点网络才有意义（one-CPU-one-vote）

---

## 第六章：区块 —— 为什么要批量打包交易

> 📄 源码：`src/block.ts`

哈希链和 PoW 可以逐笔交易运作，安全性完全不变。那为什么要"区块"？

### 答案：效率

| 维度 | 1 笔/记录 | ~4000 笔/区块 |
|------|-----------|--------------|
| PoW | 每笔一次 | 4000 笔共享一次 |
| 网络广播 | 每笔一轮 | 一轮搞定 4000 笔 |
| 头部开销 | 每笔 80 字节 | 4000 笔共享 80 字节 |

**批量打包是效率优化，不是安全机制。**

### 区块的结构

```mermaid
block-beta
  columns 1
  Header["区块 #2"]
  Meta["previousHash: 007a7d... ← 链接上一个区块<br>timestamp / nonce"]
  block:Txs
    columns 1
    Tx1["交易 1: Alice → Bob, 30 coins 🔏 sig:3045..."]
    Tx2["交易 2: Alice → Charlie, 20 coins 🔏 sig:3044..."]
    Tx3["交易 3: coinbase → Bob, 100 coins"]
  end
  Hash["hash: 00e3f1... ← 以上所有内容的哈希"]

  style Header fill:#36f,color:#fff
  style Txs fill:#ffd,stroke:#aa0
  style Hash fill:#dfd,stroke:#0a0
```

---

## 第七章：完整流程 —— 从交易到上链

> 📄 源码：`src/blockchain.ts`

### 交易的生命周期

```mermaid
flowchart LR
  W["钱包签名<br>createTransaction()"] --> V["验签 + 余额检查<br>addTransaction()"]
  V --> M["交易池<br>mempool"]
  M --> B["新区块<br>PoW 完成"]
  B --> D(("上链 ✓"))

  style D fill:#0a0,color:#fff
```

1. **签名**：发送方用私钥签名交易
2. **验签**：区块链用发送方公钥验证签名，检查余额
3. **入池**：交易进入待处理池
4. **打包**：矿工构造 coinbase 交易 + 待处理交易 → 新区块 → PoW
5. **上链**：新区块挂到链上，交易池清空

### 签名验证代码

```ts
addTransaction(tx: Transaction): void {
  // 非 coinbase 交易必须验签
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
  // ... 余额检查 ...
}
```

### 余额计算

余额是遍历所有交易**算出来**的，链上没有"账户余额"字段。

### 链验证

检查两件事：(1) 区块哈希是否正确 (2) previousHash 是否匹配上一个区块。

---

## 第八章：运行演示

```bash
npm install
npm start
```

### 演示流程

| 步骤 | 做了什么 | 能看到什么 |
|------|---------|-----------|
| 1 | 创建钱包 | ECDSA secp256k1 密钥对 |
| 2 | 创建区块链 | 创世区块的 PoW 过程 |
| 3 | Alice 挖矿获得初始资金 | coinbase 交易 |
| 4 | Alice 签名并发送交易 | 🔏 签名附在交易上 |
| 5 | Bob 挖矿打包交易 | 多笔签名交易被批量打包 |
| 6 | 查询余额 | 余额是遍历交易算出来的 |
| 7 | 验证链 | 哈希链完整性检查 |
| 8 | 展示完整链 | 每笔交易都带签名 |
| 9 | **伪造签名** | **用 Bob 的钱包花 Alice 的币 → 被拒绝** |
| 10 | 模拟篡改 | 改数据 → 哈希不匹配 → 验证失败 |

### 预期输出解读

```
👛 Alice:   30563010...cdd5     ← 公钥 = 地址
👛 Bob:     30563010...61ff

📝 Tx added to pending pool: 30563010... → 30563010..., 30 coins
     30563010... → 30563010...: 30 coins 🔏 sig:30450221...   ← 已签名！
```

签名伪造被拒绝：
```
🏴‍☠️ Attacker tries to spend Alice's coins using Bob's wallet...
✅ Rejected: Cannot sign transaction for a different wallet!
```

篡改检测：
```
❌ Block #1 hash mismatch! Data may have been tampered with.
   Chain valid: ❌ Invalid — tampering detected!
```

---

## 第九章：本项目没有实现什么

### ❌ 去中心化

本项目是**单节点**。没有第二个节点来验证、没有网络广播、没有分叉。

去中心化需要：
- 多个节点各自维护独立的链
- 新区块通过 P2P 网络广播
- 每个节点独立验证后决定是否接受
- 分叉时用**最长链规则**

### ❌ 双花防护（网络级别）

单节点余额检查本质是中心化验证。真正的双花防护依赖 P2P 网络和最长链规则。

### ❌ 最长链规则

当两个矿工同时挖到区块，链出现分叉：

```mermaid
flowchart LR
  N["... → 区块 N"] --> A["区块 A（矿工 X 挖的）"]
  N --> B["区块 B（矿工 Y 挖的）"]
```

哪个分支先变长，另一个就废弃。本项目没有体现。

### 哪些是本项目「正确展示」的

| 机制 | 体现了什么 |
|------|-----------|
| 数字签名 (ECDSA) | 只有私钥持有者才能授权转账；**伪造被拒绝** |
| 哈希链 (previousHash) | 篡改可以被**检测到** |
| PoW (nonce 搜索) | 篡改的**算力成本**极高 |
| Coinbase 交易 | 矿工奖励的来源（无中央发放者） |
| 余额遍历 | 链上没有账户，余额是算出来的 |

---

## 概念对照表：本项目 vs 真实区块链

| 概念 | 本项目 | 比特币 |
|------|--------|--------|
| 节点数 | 1 个（单机） | 数千个 P2P 节点 |
| 共识 | 无（单节点无需共识） | PoW + 最长链规则 |
| 交易签名 | ECDSA secp256k1 ✅ | ECDSA secp256k1 |
| 交易验证 | 签名验证 + 余额检查 | 签名验证 + UTXO 检查 |
| 双花防护 | 单节点余额检查 | 网络广播 + 最长链共识 |
| 余额模型 | 遍历求和 | UTXO（未花费交易输出） |
| 区块大小 | 无限制 | ~1-4 MB |
| 出块时间 | 即时 | ~10 分钟 |
| Coinbase | 矿工自造，无人验证 | 矿工自造，全网验证金额 |
| 数据结构 | 数组 | Merkle Tree |

---

## 进阶方向

### 🌐 1. 添加 P2P 网络（补全第 4 层）

用 WebSocket 模拟多节点，实现广播、独立验证、最长链规则：

```mermaid
flowchart LR
  A["节点 A"] <--> B["节点 B"]
  A <--> C["节点 C"]
  B <--> C
```

这是体现「去中心化」和「双花防护」的关键。

### 🌳 2. 实现 Merkle Tree

将交易组织成树结构，只需要 root hash 就能验证任意交易是否在区块中。

### ⚡ 3. 实现 PoS（权益证明）

以太坊已经从 PoW 切换到 PoS，用质押代替算力竞争。

---

## 总结

比特币白皮书的系统分 4 层，每层解决一个问题：

| 层 | 解决的问题 | 本项目 |
|----|-----------|--------|
| 数字签名 | 谁有权花这笔钱？ | ✅ |
| 哈希链 | 数据有没有被改过？ | ✅ |
| PoW | 改数据的代价有多高？ | ✅ |
| P2P + 最长链 | 全网怎么对历史达成一致？ | ❌ |

本项目展示了前三层。只剩下 P2P 网络——去中心化共识。

但请记住：**没有 P2P 网络，你看到的只是一个带签名验证和防篡改功能的单机数据库——还不是真正的区块链。**

Happy Hacking! 🚀
