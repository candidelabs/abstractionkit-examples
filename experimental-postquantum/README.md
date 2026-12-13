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
| `04-safe-leansphincs-one-signature-many-operations.ts` | Several user operations under one leanSPHINCS signature (a Merkle root) |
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
- **Every user operation is sponsored.** A paymaster (`Erc7677Paymaster`, Candide's endpoint by default) pays the bundler, so the accounts of the examples need no ETH, and the examples no funded key. **Set `SPONSORSHIP_POLICY_ID`** to a gas policy of yours ([dashboard](https://dashboard.candide.dev)): Candide's public policies do not cover these operations, which are large.
- **Each example shows the whole flow**: create, sponsor, sign, send, written out for every user operation with the calls of abstractionkit as an application writes them, and no helper around them. `utils/` has what is not abstractionkit: the environment, the check of the contracts, the wait for a lagging node, and the stand-ins for authenticators.
- **A user operation is sponsored before it is signed**: its signature covers the paymaster's fields. The paymaster call adds no percentage to the verification gas, which the account estimated already: for ML-DSA more would pass what a bundler accepts.
- **`POST_QUANTUM_SEED` is the seed of the keys**: 32 bytes of hex, given to the signers as it is. `.env.example` has a sample value, which everyone knows: replace it with your own to have accounts that only you hold the keys of. With the same value, `01`, `04`, `05`, `06` and `09` find their accounts again; `02`, `03`, `07`, `08` and `10` make a new account at every run.
- **`06` also needs `PRIVATE_KEY`**, an account with some ETH: the public key contract of an ML-DSA key is created by a transaction, which no paymaster sponsors.
- **The default chain is Ethereum Sepolia.** An example stops, and names what is missing, when its contracts are not on the chain.

### What is on Sepolia

Every contract that the examples need is on Ethereum Sepolia, at the addresses abstractionkit expects: the Safe leanSPHINCS, Safe Falcon and Safe WebAuthn ML-DSA signer contracts, the leanSPHINCS and Falcon simple account factories, and their verifiers. On another chain, the deployment script of each contract repository deploys them.

## What they cost

Gas of a sponsored operation of an existing account, as these examples report it on a fork of Ethereum:

| Account | Gas |
| --- | ---: |
| Simple account, leanSPHINCS | about 390,000 |
| Safe, leanSPHINCS | about 450,000 |
| Simple account, Falcon | about 1,500,000 |
| Safe, Falcon | about 1,560,000 |
| Safe, WebAuthn ML-DSA | about 8,300,000 |

The [post-quantum document of abstractionkit](https://github.com/candidelabs/abstractionkit/blob/post-quantum/docs/post-quantum.md) has the full comparison, with ECDSA and passkey accounts next to these.

## What to know

- **Where they were run.** Every example was run to the end against a fork of Ethereum mainnet, with the Voltaire bundler in a mode that does not check the validation rules of ERC-4337, and a paymaster of the fork that accepts everything behind a stand-in for its service. On Sepolia, `01` was run up to the paymaster: Candide's bundler estimated its gas, and the paymaster refused it for want of a gas policy.
- **ML-DSA is at the limit of a bundler.** Its verification takes about 8 million gas, and bundlers cap the verification gas of an operation (Voltaire at 10 million): a hosted bundler, or a paymaster, may refuse `06`.
- **Two of the signers are stand-ins**, so that the examples run in node: the ML-DSA authenticator (`utils/mldsa-authenticator.ts`) and the passkey with the PRF extension (`utils/passkey-simulator.ts`). In a browser, `navigator.credentials` takes their place. What a real ML-DSA authenticator signs is presumed, not tested.
- **`ExperimentalFalconSigner` is not constant time**, and both signers of the SDK keep their secret key in memory: they are for development.
- **A Safe found again by its address is told its key** when the key is a Falcon or an ML-DSA one (`expectedSigners`), as `05` does: the gas of their verification is not part of an estimation.
