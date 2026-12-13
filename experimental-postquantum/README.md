# Post-quantum accounts (experimental, under development)

Examples of the accounts of abstractionkit whose owners are post-quantum keys, for the EntryPoint v0.9.

> **Experimental and under development — not for production.** The account classes, the signers, the verifier and signer contracts on chain, and these examples are all experimental. The signature schemes are drafts or variants of drafts, none of the contracts is audited, they are deployed on few chains, and everything here may change or be removed. Use test keys and test funds only. Every example says so when it runs.

| Scheme | Kind | Signature | Signer |
| --- | --- | ---: | --- |
| [leanSPHINCS](https://github.com/ethereum/lean-sphincs) | Hash-based | 5,646 bytes | `ExperimentalLeanSphincsSigner` |
| Falcon-512, as [ETHFALCON](https://github.com/ZKNoxHQ/ETHFALCON) | Lattice-based | 2,088 bytes, with the key | `ExperimentalFalconSigner` |
| ML-DSA-44, in a WebAuthn assertion | Lattice-based | about 2,750 bytes | an authenticator |

## The examples

| Script | What it shows |
| --- | --- |
| `01-safe-leansphincs.ts` | A Safe owned with a leanSPHINCS key: create it, send operations, a batch |
| `02-safe-leansphincs-rotate-key.ts` | Replace the leanSPHINCS key of a Safe (a key signs at most 340,000 messages) |
| `03-safe-hybrid-leansphincs-ecdsa.ts` | A 2-of-2 Safe: a leanSPHINCS key and an ECDSA key both sign |
| `04-safe-leansphincs-multichain.ts` | Multi-chain: user operations on two chains under one leanSPHINCS signature (a Merkle root) |
| `05-safe-falcon.ts` | A Safe owned with a Falcon key |
| `06-safe-webauthn-mldsa.ts` | A Safe owned with a passkey of the ML-DSA algorithm, and its public key contract |
| `07-simple-leansphincs.ts` | A simple account owned with a leanSPHINCS key: create it, a batch, replace its key |
| `08-simple-falcon.ts` | A simple account owned with a Falcon key |
| `09-passkey-prf-leansphincs.ts` | A passkey as the source of a leanSPHINCS key, through the PRF extension of WebAuthn |
| `10-migrate-safe-to-post-quantum.ts` | Move a Safe that an ECDSA key owns to a leanSPHINCS key |

Two kinds of account:

- **A Safe** (`ExperimentalSafeLeanSphincsAccount`, Safe v1.5.0 with the multi-chain signature module) is owned through a signer contract, as with a passkey. It takes leanSPHINCS, Falcon and WebAuthn ML-DSA keys, with ECDSA co-owners.
- **A simple account** (`ExperimentalSimpleLeanSphincsAccount`, `ExperimentalSimpleFalconAccount`) is the `SimpleAccount` of the ERC-4337 reference with a post-quantum key in place of its ECDSA owner. It costs less, and has one key and no recovery.

## Running them

This folder is a project of its own: the post-quantum accounts are on a branch of abstractionkit, not in a release.

```bash
cd experimental-postquantum
npm install
cp .env.example .env
npx ts-node 01-safe-leansphincs.ts
```

- **abstractionkit is installed from its `post-quantum` branch.** To use a checkout of it instead: `npm install /path/to/abstractionkit` (after `yarn build` there).
- **Every user operation is sponsored, but those of `05`, `06` and `08`.** A paymaster (`Erc7677Paymaster`, Candide's endpoint by default) pays the bundler, so the accounts of the examples need no ETH, and the examples no funded key. **Set `SPONSORSHIP_POLICY_ID`** to a gas policy of yours ([dashboard](https://dashboard.candide.dev)): Candide's public policies do not cover these operations, which are large.
- **Each example shows the whole flow**: create, sponsor, sign, send, written out for every user operation with the calls of abstractionkit as an application writes them, and no helper around them. `utils/` has what is not abstractionkit: the environment, the check of the contracts, the wait for a lagging node, and the stand-ins for authenticators.
- **A user operation is sponsored before it is signed**: its signature covers the paymaster's fields. The paymaster call adds no percentage to the verification gas, which the account estimated already: for ML-DSA more would pass what a bundler accepts.
- **`POST_QUANTUM_SEED` is the seed of the keys**: 32 bytes of hex, given to the signers as it is. `.env.example` has a sample value, which everyone knows: replace it with your own to have accounts that only you hold the keys of. With the same value, `01`, `04`, `05`, `06` and `09` find their accounts again; `02`, `03`, `07`, `08` and `10` make a new account at every run.
- **`04` needs a second chain**: `CHAIN_ID2`, `NODE_URL2`, `BUNDLER_URL2` and `PAYMASTER_URL2`, Optimism Sepolia by default, and `SPONSORSHIP_POLICY_ID2` if its gas policy is another one. The Safe leanSPHINCS contracts have to be on both chains, and today they are on Ethereum Sepolia only: the example names the ones that are missing. The deployment script of [safe-leansphincs-signer](https://github.com/candidelabs/safe-leansphincs-signer) puts them at the same addresses on any chain.
- **`05`, `06` and `08` are not sponsored, and need `PRIVATE_KEY`**, an account with some ETH. A Falcon signature verifies for about 1.35 million gas and an ML-DSA one for about 8 million, more than a paymaster readily sponsors: the account of `PRIVATE_KEY` sends each account the ETH that its user operations can cost, and for `06` creates the public key contract of the key with a transaction.
- **The default chain is Ethereum Sepolia.** An example stops, and names what is missing, when its contracts are not on the chain.

### What is on Sepolia

Every contract that the examples need is on Ethereum Sepolia, at the addresses abstractionkit expects: the Safe leanSPHINCS, Safe Falcon and Safe WebAuthn ML-DSA signer contracts, the leanSPHINCS and Falcon simple account factories, and their verifiers. On another chain, the deployment script of each contract repository deploys them.

### User operations of the examples on Sepolia

Every example but `04` has run on Sepolia, with Candide's bundler (`04` needs the Safe leanSPHINCS contracts on a second chain, where they are not yet: it has run on local forks of two chains). These are the user operations of those runs; each hash is that of the user operation, and links to the transaction of the bundle that included it.

| Example | User operation | Hash |
| --- | --- | --- |
| `01-safe-leansphincs.ts` | First operation, which creates the Safe | [`0xe4fb5cf34c5fbd206392c31b26e3bbc8686c974c63a2736a23f13bbf18d2e83d`](https://sepolia.etherscan.io/tx/0xd9f47e90ccc079cf8635a25edb037961a90d2776b566614791ad3a5c0b52fb9b) |
|  | A batch of two calls | [`0xb97eeb6f81d6317c518ebf78cf020c91d89c257a7ae7352bae867298c840addc`](https://sepolia.etherscan.io/tx/0x19c3c4a817533c34880eb3ab297e558731afbb2f276bfec067ce68b667a47448) |
| `02-safe-leansphincs-rotate-key.ts` | Creating the Safe | [`0xc3b5fcca3f88c1baa080f9fc93a70ffbfb58396fc08d93d8824e1afe34a16b8d`](https://sepolia.etherscan.io/tx/0x25329ebeaa2ebbf46db971cb853e0128be9a03778aee1c52d18c15e23c11774f) |
|  | Replacing the key | [`0xb1103790b3424935322d8fcb6ee97d9dbb541cac3b3829e5a81caeaa2d422ce0`](https://sepolia.etherscan.io/tx/0x18f09ba1b9e75a13449cb69daff226856e64f916af78aaa7f8e20deb58934e98) |
|  | An operation signed with the new key | [`0xd7760100046a345af53e6c651eb8b37bcf568cbe62b84bbbdc6d8618123dcaa1`](https://sepolia.etherscan.io/tx/0xcb74efcdc141c53881bdac817985ea916542d2287f7e8c3f3f422542ac89667f) |
| `03-safe-hybrid-leansphincs-ecdsa.ts` | First operation, which creates the Safe | [`0xb3f14ea8b037d20efd67f643a23b247ca447446075c26b47effb3f0117a138c4`](https://sepolia.etherscan.io/tx/0xb5656beb838422524b06a4ea31bdf4ae9936c9558436ab4df62caa9d543b618c) |
|  | Second operation | [`0x32fecff41e1d040d8c683f8375d0762cff24038664ba2fe7a66740ee1d74d60c`](https://sepolia.etherscan.io/tx/0x44213bdec895aefd848445e9521af56225a6bb9ef7b07e8bcc729b3ea2bf1812) |
| `05-safe-falcon.ts` (not sponsored) | First operation | [`0x90ca59a7d918d86eed1542c70c49ad08ab847d80856295ee4ea5811103a90f6e`](https://sepolia.etherscan.io/tx/0x17cd655decbf2371fdefacfe8a91e245ee13afd72c56acb7f93feb3f06095704) |
|  | Second operation | [`0x601ed0daed813e1be7ffd19798ab7c4914c83a91b4489c17ec934e1579258a79`](https://sepolia.etherscan.io/tx/0xb0093db162b3a771d4231171e1cf15a9fc80cd70b426d8344e2652dc814a8f71) |
| `06-safe-webauthn-mldsa.ts` (not sponsored) | First operation, which creates the Safe | [`0x67b3fa8effbdc1b0e4449341a43f9c192c0e18bc67f811c3ce0b5dd1c712a6a5`](https://sepolia.etherscan.io/tx/0x91d9588b1ad93792111b57637dd5737d51ce2d82c0b76749c37817fff251b552) |
|  | An operation of the Safe | [`0x987ae1c67d8e49fbdd15135ccbc20584d2465ed383c85c6700b2547bfcc24108`](https://sepolia.etherscan.io/tx/0x24c992c89b40aadd089c14a2a5a79a879e07b13f2f773a053c1790457aa52c70) |
| `07-simple-leansphincs.ts` | First operation, which creates the account | [`0xe99f9ebdf5b1fd794bf320b4ab6384f3538b02e34befcb34eea2ef725b81f3e1`](https://sepolia.etherscan.io/tx/0xd2041f45007268aacb2591724a273e78e5da47dc8d2334aea6836444e77d9a0c) |
|  | A batch of two calls | [`0xa6409de396eef44fa4bb67a9baf6d943423fea53876e48b214baf89f3601e1d6`](https://sepolia.etherscan.io/tx/0xbdd1ae3353cf72738503dc7d52361021bc802eaee3eb43f439e3ac217d17671a) |
|  | Replacing the key | [`0xcedcde9501fe450af7515615cbca5fbb52f2cd2fe4527153172b7bca0908668c`](https://sepolia.etherscan.io/tx/0xe58f79ad6c5e50b408a6ed4850264a0928a2ebb91a016c97fe89c8db1ba25468) |
|  | An operation signed with the new key | [`0xd33b7ae02cddfa7b4d3a9d5c32efb2d07b0caf18370ddcde56ad2ca2123de6ed`](https://sepolia.etherscan.io/tx/0xb748ec66a1fb3f9c3719adcc14f9a0bc35c4b368ca5171dda851cf7d91254174) |
| `08-simple-falcon.ts` (not sponsored) | First operation, which creates the account | [`0xe9edbc7480f026b314aa8750361038a2cca0b4a33e4a6c1583992c0c7e75571c`](https://sepolia.etherscan.io/tx/0x7bc396a487c9cca77898ae7971303d4154e7f02d17f5809cd2b3c5ead0646aa5) |
|  | Replacing the key | [`0xa39c868cbd4f28d708bff3d40b54a118c7ae46e38c7666e8cc4c4c3b5ad6ec2f`](https://sepolia.etherscan.io/tx/0x1d5f1e28224d3c1ecbf271d751c5cc61011dc74d246571f31db6fe45a2a99ce7) |
|  | An operation signed with the new key | [`0x73188ace2285096c371b8ad6d4d4910e8c4551116f8bce969ed192a5f5fe5cfe`](https://sepolia.etherscan.io/tx/0x8459ed78827d29a2bc421d2b8f6180f224ded44c7fe9236f786601c38e0e1a1f) |
| `09-passkey-prf-leansphincs.ts` | An operation signed with the key of the passkey, which creates the Safe | [`0x14f6474a72a23e4f2a98c99b7e0289ae66e5e7a18ab8d9ad75cc179db02b7786`](https://sepolia.etherscan.io/tx/0xe81854b261d1bb736b536fe6b02399a7ece377df443125779f04a6645817b165) |
|  | Replacing the key with another key of the passkey | [`0xab0aaa2b35f230519101c6d57ba048853f3d0bd8fab86e0588a932f330b5a0fd`](https://sepolia.etherscan.io/tx/0x7536c13b3262fdf74057650b147f7dcb4b80da9890296e5223dbf0ef38f25732) |
| `10-migrate-safe-to-post-quantum.ts` | Creating the Safe, with its ECDSA owner | [`0x1beaefc35c6176722d5e29eb637181d9ba486a22239da851a4cf361971141ecb`](https://sepolia.etherscan.io/tx/0xca11d29c5c8c7b458aa0a52529c54e6da024a59633b0885a27383d2828276bcc) |
|  | Replacing the ECDSA owner with the leanSPHINCS key | [`0xbed49c05c5b31e481aac8027cfdb3cdaf2948c8f4e0b8e7760cbdeb3be8bf699`](https://sepolia.etherscan.io/tx/0xedef61a4d0db98163414395d6a11d52db169c19fafba43cba6c72b1d30e49fb8) |
|  | An operation signed with the leanSPHINCS key | [`0x9229819e48423b1539dcad94210cd427c3cd63dedf19e8111a8cf9b79ff5cd72`](https://sepolia.etherscan.io/tx/0xe5ae7b25cb1b7280fd4a0f50a1ba3718b26a036ed3a4caa764d49c5113988586) |

## What they cost

The gas of the user operations of these examples as they ran on Ethereum Sepolia, with Candide's bundler: the figures of the runs listed above, read from their receipts.

- **Gas of the bundle** is the gas that the bundler's transaction used, with that user operation alone in it (but where the table says otherwise).
- **Gas charged** is what the EntryPoint charged the account, or its paymaster: the gas of the operation as it counts it, and the `preVerificationGas` that the bundler asked for.
- **Paid by**: the leanSPHINCS operations are sponsored, and the Falcon and ML-DSA ones are not. A paymaster adds some gas to an operation, so the leanSPHINCS figures are a little higher than they would be unsponsored, and the gaps below a little narrower.

### An operation of an existing account

One call that moves nothing.

| Account | Operation of the example | Paid by | Gas of the bundle | Gas charged |
| --- | --- | --- | ---: | ---: |
| Simple account, leanSPHINCS | `07`, signed with the new key | paymaster | 431,000 | 622,179 |
| Safe, leanSPHINCS | `02`, signed with the new key | paymaster | 439,192 | 685,004 |
| Safe 2-of-2, leanSPHINCS and ECDSA | `03`, second operation | paymaster | 443,288 | 695,689 |
| Simple account, Falcon | `08`, signed with the new key | account | 1,473,160 | 1,597,771 |
| Safe, Falcon | `05`, second operation | account | 1,524,678 | 1,655,569 |
| Safe, WebAuthn ML-DSA | `06`, an operation of the Safe | account | 8,306,746 | 8,470,205 |

### The first operation, which creates the account

| Account | Operation of the example | Paid by | Gas of the bundle | Gas charged |
| --- | --- | --- | ---: | ---: |
| Safe, ECDSA owner | `10`, creating the Safe | paymaster | 1,613,953 | 1,729,671 |
| Simple account, leanSPHINCS | `07`, first operation | paymaster | 1,429,878 (two operations) | 1,570,683 |
| Simple account, Falcon | `08`, first operation | account | 2,298,769 | 2,330,632 |
| Safe, leanSPHINCS | `01`, first operation | paymaster | 2,746,066 | 3,125,161 |
| Safe, Falcon | `05`, first operation, of an earlier sponsored run | paymaster | 3,782,445 | 3,981,922 |
| Safe, WebAuthn ML-DSA | `06`, first operation | account | 10,458,459 | 10,566,326 |

- The Safe of `01` creates the signer proxy of its key as well. A later Safe of the same key does not: the first operation of `02` was charged 2,617,857.
- An ML-DSA key needs its public key contract before that: a transaction of 34,823,907 gas on Sepolia, once per key.
- The creation of the Falcon Safe was sponsored once; the paymaster refuses the later operations of a Falcon account, which is why `05` and `08` are not sponsored.

### Replacing the key

| Account | Operation of the example | Paid by | Gas of the bundle | Gas charged |
| --- | --- | --- | ---: | ---: |
| Simple account, leanSPHINCS | `07`, replacing the key | paymaster | 437,144 | 646,492 |
| Safe, leanSPHINCS | `02`, replacing the key | paymaster | 1,062,391 | 1,363,525 |
| Simple account, Falcon | `08`, replacing the key | account | 1,483,739 | 1,610,425 |

- The Safe creates the signer proxy of the new key in that operation; a simple account only writes its new key.
- Moving a Safe from an ECDSA owner to a leanSPHINCS key (`10`) was charged 430,578, signed with ECDSA, with the signer proxy of the key on chain already.

What stands out: leanSPHINCS is the cheapest to verify, and its operations are charged well over what their bundle used, as the bundler prices the calldata of its 5,646-byte signature; a Falcon operation costs about 2.5 times a leanSPHINCS one, nearly all of it the verification; an ML-DSA one about 13 times, at the limit of what a bundler accepts.

The [post-quantum document of abstractionkit](https://github.com/candidelabs/abstractionkit/blob/post-quantum/docs/post-quantum.md) has a comparison measured on a fork of Ethereum, with ECDSA and passkey accounts next to these.

## What to know

- **Where they were run.** On Ethereum Sepolia, with Candide's bundler and paymaster: every example but `04`, with the user operations listed above. `04` was run on local forks of two chains, with the Voltaire bundler in a mode that does not check the validation rules of ERC-4337, and a paymaster of the forks that accepts everything: the Safe leanSPHINCS contracts are on one public chain only. Candide's paymaster sponsored the leanSPHINCS operations under a gas policy, and refused the Falcon operations of an existing account, whose verification gas is over what it allows.
- **ML-DSA is at the limit of a bundler.** Its verification takes about 8 million gas, and bundlers cap the verification gas of an operation (Candide's at 10 million). The estimate of the operation that creates the Safe came to 11.2 million on Sepolia, over that maximum: `06` lowers it to 10 million, in which the operation fits.
- **Two of the signers are stand-ins**, so that the examples run in node: the ML-DSA authenticator (`utils/mldsa-authenticator.ts`) and the passkey with the PRF extension (`utils/passkey-simulator.ts`). In a browser, `navigator.credentials` takes their place. What a real ML-DSA authenticator signs is presumed, not tested.
- **`ExperimentalFalconSigner` is not constant time**, and both signers of the SDK keep their secret key in memory: they are for development.
- **A Safe found again by its address is told its key** when the key is a Falcon or an ML-DSA one (`expectedSigners`), as `05` does: the gas of their verification is not part of an estimation.

## Acknowledgements

- **[lean-sphincs](https://github.com/ethereum/lean-sphincs)**, of the Ethereum Foundation: the leanSPHINCS scheme and its Solidity verifier.
- **[ETHFALCON](https://github.com/ZKNoxHQ/ETHFALCON)**, of ZKNOX: the Falcon-512 verifier with a Keccak-based hash-to-point, and its reference signer.
- **[ETHDILITHIUM](https://github.com/ZKNoxHQ/ETHDILITHIUM)**, of ZKNOX: the ML-DSA-44 verifier, and the expanded form of the public key that it reads.
