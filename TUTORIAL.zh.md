# 🔗 Hello World 区块链 —— 从零理解区块链底层原理

> 用 TypeScript 手写一条迷你区块链。本项目演示比特币白皮书 4 层架构中的 2 层（哈希链 + PoW），并明确标注哪些部分我们**没有**实现。

## 比特币白皮书的 4 层架构

在进入代码之前，先建立全局视角。中本聪的比特币系统由 4 层构成，每层解决一个问题：

```mermaid
block-beta
  columns 1
  L4["❌ 第 4 层：P2P 网络 + 最长链规则（白皮书第 5 节）<br>多节点各持一份链，最长链 = 共识，解决分叉和双花"]
  L3["✅ 第 3 层：工作量证明 / PoW（白皮书第 4 节）<br>让创建和篡改记录的成本极高；用算力'投票'竞争出块权"]
  L2["✅ 第 2 层：时间戳链 / 哈希链（白皮书第 3 节）<br>previousHash 把记录串成有序链，篡改一条记录则后面全断"]
  L1["❌ 第 1 层：数字签名（白皮书第 2 节）<br>用私钥签名证明'这笔交易是我发起的'，防止伪造交易"]

  style L4 fill:#fee,stroke:#c00
  style L3 fill:#efe,stroke:#0a0
  style L2 fill:#efe,stroke:#0a0
  style L1 fill:#fee,stroke:#c00
```

**本项目实现了第 2、3 层**——你能看到哈希如何检测篡改、PoW 如何让篡改代价极高。但去中心化（第 4 层）和交易所有权验证（第 1 层）需要 P2P 网络和密码学签名，不在本项目范围内。

理解这个边界很重要：**不要以为跑通了这个项目就理解了完整的区块链。**

---

## 目录

- [前置知识](#前置知识)
- [项目结构](#项目结构)
- [第一章：交易 —— 账本里的一条记录](#第一章交易--账本里的一条记录)
- [第二章：哈希 —— 数据的数字指纹](#第二章哈希--数据的数字指纹)
- [第三章：哈希链 —— 检测篡改的机制](#第三章哈希链--检测篡改的机制)
- [第四章：工作量证明 —— 让篡改代价极高](#第四章工作量证明--让篡改代价极高)
- [第五章：区块 —— 为什么要批量打包交易](#第五章区块--为什么要批量打包交易)
- [第六章：完整流程 —— 从交易到上链](#第六章完整流程--从交易到上链)
- [第七章：运行演示](#第七章运行演示)
- [第八章：本项目没有实现什么](#第八章本项目没有实现什么)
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
│   ├── transaction.ts   ← 交易数据结构
│   ├── block.ts         ← 区块：哈希链节点 + 交易批量容器 + PoW
│   ├── blockchain.ts    ← 单节点区块链：串联区块 + 验证 + 余额
│   └── main.ts          ← 演示入口
├── package.json
└── tsconfig.json
```

---

## 第一章：交易 —— 账本里的一条记录

> 📄 源码：`src/transaction.ts`

区块链本质是一个**账本**。账本里的每条记录就是一笔**交易**。

```ts
export interface Transaction {
  readonly fromAddress: string | null;  // 发送方（null = coinbase，见下文）
  readonly toAddress: string;           // 接收方
  readonly amount: number;              // 金额
  readonly timestamp: number;           // 时间戳
}
```

### Coinbase 交易

`fromAddress` 为 `null` 的交易叫 **coinbase 交易**——这是矿工给自己发放的挖矿奖励。

关键：**没有一个"系统"在发放奖励。** 矿工自己构造这笔交易，把奖励写给自己。在真实网络中，其他节点会按协议规则验证奖励金额是否合规（比如当前是 3.125 BTC）。如果矿工写了 999999 BTC，全网其他节点会拒绝这个区块。

### 简化说明

真实比特币中，交易由**数字签名链**构成（白皮书第 2 节）。每枚币是一串签名，证明所有权如何从 A 传递到 B 再到 C。我们这里简化为地址字符串 + 金额。

---

## 第二章：哈希 —— 数据的数字指纹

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

## 第三章：哈希链 —— 检测篡改的机制

> 对应白皮书第 3 节：Timestamp Server

这是整个区块链安全性的基础。

### 原理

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

所以需要第四章：工作量证明。

---

## 第四章：工作量证明 —— 让篡改代价极高

> 对应白皮书第 4 节：Proof-of-Work

### 问题

哈希链能检测篡改，但重新计算哈希太快了（微秒级）。攻击者改完数据，瞬间重算所有哈希，链又完整了。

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

比特币的难度需要约**数万亿次**尝试，全网矿机平均 10 分钟才算出一个。

### 为什么有效

篡改一条记录后，攻击者必须重做**它和后面所有记录**的 PoW。假设链上有 100 条记录，改第 50 条就要重做 50 次 PoW。如果每次 PoW 需要 10 分钟（比特币的情况），那就是 500 分钟——而这期间诚实矿工还在继续延长链。

### nonce 是什么

`nonce` = "number used once"。纯粹是个计数器，每次 +1 只是为了改变哈希输入，让输出（可能）不同。本身没有业务含义。

```
nonce=0   → hash="8f3a2b..."  ✗
nonce=1   → hash="c4e91d..."  ✗
...
nonce=124 → hash="0061df..."  ✓ 以 "00" 开头！
```

### PoW 的双重角色

在本项目中，PoW 只体现了第一个角色：

1. **✅ 让篡改代价极高** —— 我们能看到
2. **❌ 去中心化投票** —— 需要多节点网络才有意义。在 P2P 网络中，矿工用算力竞争出块权，最长链代表多数算力的共识（白皮书原文：one-CPU-one-vote）

---

## 第五章：区块 —— 为什么要批量打包交易

> 📄 源码：`src/block.ts`

到目前为止，所有机制（哈希链、PoW）都可以逐笔交易运作——每笔交易各自有 previousHash、nonce、独立做 PoW。**安全性完全不变。**

那为什么还要"区块"——把多笔交易打包在一起？

### 答案：效率

| 维度 | 1 笔/记录 | ~4000 笔/区块 |
|------|-----------|--------------|
| PoW | 每笔一次 | 4000 笔共享一次 |
| 网络广播 | 每笔一轮 | 一轮搞定 4000 笔 |
| 头部开销 | 每笔 80 字节 | 4000 笔共享 80 字节 |

**批量打包是效率优化，不是安全机制。** 哈希链 + PoW 负责安全，区块负责让系统在实际中可用。

### 这个概念的来源

中本聪在白皮书第 3 节引用了 1991 年 Haber & Stornetta 的时间戳论文。那篇论文的时间戳服务器就是对 **"a block of items"** 做哈希——区块的概念从一开始就是批量的，不是事后加的优化。

### 区块的结构

```ts
class Block {
  readonly index: number;                        // 位置
  readonly timestamp: number;                    // 时间
  readonly transactions: readonly Transaction[]; // 批量交易
  readonly previousHash: string;                 // 链接到上一个区块
  hash: string;                                  // 本区块哈希
  nonce: number;                                 // PoW 计数器
}
```

```mermaid
block-beta
  columns 1
  Header["区块 #2"]
  Meta["previousHash: 007a7d... ← 链接上一个区块<br>timestamp / nonce"]
  block:Txs
    columns 1
    Tx1["交易 1: Alice → Bob, 30 币"]
    Tx2["交易 2: Alice → Charlie, 20 币"]
    Tx3["交易 3: coinbase → Bob, 100 币"]
  end
  Hash["hash: 00e3f1... ← 以上所有内容的哈希"]

  style Header fill:#36f,color:#fff
  style Txs fill:#ffd,stroke:#aa0
  style Hash fill:#dfd,stroke:#0a0
```

---

## 第六章：完整流程 —— 从交易到上链

> 📄 源码：`src/blockchain.ts`

### 创世区块

链的第一个区块，没有前置区块，`previousHash = "0"`。

```ts
#createGenesisBlock(): Block {
  const genesisBlock = new Block(0, [], "0");
  genesisBlock.mineBlock(this.difficulty);
  return genesisBlock;
}
```

### 交易的生命周期

```mermaid
flowchart LR
  A["addTransaction()<br>用户发起交易"] --> B["交易池<br>mempool"]
  B --> C["新区块<br>PoW 完成"]
  C --> D(("上链 ✓"))

  style D fill:#0a0,color:#fff
```

1. `addTransaction()` —— 交易进入待处理池
2. `minePendingTransactions()` —— 矿工构造 coinbase 交易（奖励写给自己），把所有待处理交易打包成区块，执行 PoW
3. 挖矿成功 → 新区块挂到链上 → 交易池清空

### 余额计算

区块链中没有"账户余额"字段——余额是遍历所有交易**算出来**的：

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

Alice 的余额 = 收到的总额 − 转出的总额。

### 链验证

```ts
isChainValid(): boolean {
  for (let i = 1; i < this.chain.length; i++) {
    const current = this.chain[i]!;
    const previous = this.chain[i - 1]!;

    // 检查 1：数据有没有被改过
    if (current.hash !== current.calculateHash()) return false;

    // 检查 2：链有没有断
    if (current.previousHash !== previous.hash) return false;
  }
  return true;
}
```

⚠️ 在单节点下，验证只能检测「本地数据有没有被改过」。在真实网络中，每个节点独立验证，再通过**最长链规则**选择累计 PoW 最多的链。

---

## 第七章：运行演示

```bash
npm install
npm start
```

### 演示流程

| 步骤 | 做了什么 | 能看到什么 |
|------|---------|-----------|
| 1 | 创建区块链 | 创世区块的 PoW 过程 |
| 2 | Alice 挖矿获得初始资金 | coinbase 交易、矿工自己构造奖励 |
| 3 | Alice 转账给 Bob 和 Charlie | 交易进入 mempool |
| 4 | Bob 挖矿打包交易 | 多笔交易被批量打包进区块 |
| 5 | 查询余额 | 余额是遍历交易算出来的 |
| 6 | 验证链 | 哈希链完整性检查 |
| 7 | 模拟篡改 | **改数据 → 哈希不匹配 → 验证失败** |

### 预期输出解读

```
⛏️  Mining... (difficulty: 2, target prefix: "00")
✅ Block mined! 0.18ms, nonce=124
   Hash: 0061df4ed289418ce0977a...
```

- 哈希必须以 `00` 开头 → 尝试了 124 次才找到

```
💰 Alice's balance: 50 coins   (100 挖矿 - 30 转 Bob - 20 转 Charlie)
💰 Bob's balance: 115 coins    (30 收到 + 100 挖矿 - 15 转 Charlie)
💰 Charlie's balance: 135 coins (20 + 15 收到 + 100 挖矿)
```

```
❌ Block #1 hash mismatch! Data may have been tampered with.
   Chain valid: ❌ Invalid — tampering detected!
```

---

## 第八章：本项目没有实现什么

这是最重要的一章。不理解边界就会形成错误认知。

### ❌ 去中心化

本项目是**单节点**。所有操作发生在一个进程里。没有第二个节点来验证、没有网络广播、没有分叉。

去中心化需要：
- 多个节点各自维护独立的链
- 新区块通过 P2P 网络广播
- 每个节点独立验证后决定是否接受
- 分叉时用**最长链规则**（累计 PoW 最多的链胜出）

### ❌ 双花防护

Alice 有 50 币，同时给 Bob 和 Charlie 各转 50。在单节点里我们用余额检查就挡住了——但这本质上是中心化验证（一个节点说了算）。

真正的双花防护需要：全网广播交易 → 矿工选择其中一笔打包 → 通过 PoW 竞争出块 → 最长链确定哪笔有效。这依赖 P2P 网络和最长链规则。

### ❌ 数字签名

我们的交易是 `addTransaction("Alice", "Bob", 30)`——任何人都可以写。没有机制证明这笔交易真的是 Alice 发起的。

真实比特币中：
- 每个用户有一对密钥（私钥 + 公钥）
- 转账时用私钥签名交易
- 全网用公钥验证签名
- 没有私钥就不能花别人的币

### ❌ 最长链规则

当两个矿工同时挖到区块，链出现分叉：

```mermaid
flowchart LR
  N["... → 区块 N"] --> A["区块 A（矿工 X 挖的）"]
  N --> B["区块 B（矿工 Y 挖的）"]
```

后续矿工在其中一个分支上继续挖，哪个分支先变长，另一个就废弃。这是比特币解决冲突的核心机制，本项目没有体现。

### 哪些是本项目「正确展示」的

| 机制 | 体现了什么 |
|------|-----------|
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
| 交易验证 | 余额检查（中心化） | 数字签名（去中心化） |
| 双花防护 | 单节点余额检查 | 网络广播 + 最长链共识 |
| 余额模型 | 遍历求和 | UTXO（未花费交易输出） |
| 区块大小 | 无限制 | ~1-4 MB |
| 出块时间 | 即时 | ~10 分钟 |
| Coinbase | 矿工自造，无人验证 | 矿工自造，全网验证金额 |
| 数据结构 | 数组 | Merkle Tree |
| 智能合约 | 无 | 以太坊支持 (EVM/Solidity) |

---

## 进阶方向

### 🔐 1. 添加数字签名（补全第 1 层）

用 ECDSA 为交易签名，让任何人都无法伪造别人的交易：

```ts
import { generateKeyPairSync, createSign, createVerify } from "node:crypto";

const { publicKey, privateKey } = generateKeyPairSync("ec", {
  namedCurve: "secp256k1",
});
```

### 🌐 2. 添加 P2P 网络（补全第 4 层）

用 WebSocket 模拟多节点，实现广播、独立验证、最长链规则：

```mermaid
flowchart LR
  A["节点 A"] <--> B["节点 B"]
  A <--> C["节点 C"]
  B <--> C
```

这是体现「去中心化」和「双花防护」的关键。

### 🌳 3. 实现 Merkle Tree

将交易组织成树结构，只需要 root hash 就能验证任意交易是否在区块中。

### ⚡ 4. 实现 PoS（权益证明）

以太坊已经从 PoW 切换到 PoS，用质押代替算力竞争。

---

## 总结

比特币白皮书的系统分 4 层，每层解决一个问题：

| 层 | 解决的问题 | 本项目 |
|----|-----------|--------|
| 数字签名 | 谁有权花这笔钱？ | ❌ |
| 哈希链 | 数据有没有被改过？ | ✅ |
| PoW | 改数据的代价有多高？ | ✅ |
| P2P + 最长链 | 全网怎么对历史达成一致？ | ❌ |

本项目展示了中间两层。理解它们是后续学习去中心化共识和数字签名的基础。

但请记住：**没有 P2P 网络和数字签名，你看到的只是一个带防篡改功能的单机数据库——还不是真正的区块链。**

Happy Hacking! 🚀
