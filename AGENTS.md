# AbstractionKit Examples

This file helps AI assistants (Claude Code, Cursor, Copilot, etc.) understand this repository.

## What This Repo Is

Working examples for building ERC-4337 smart wallets with AbstractionKit.
Each folder demonstrates a specific feature. All examples target **Arbitrum Sepolia**.

## Quick Start (No Signup Required)

Public endpoints for immediate development:

| Service | URL |
|---------|-----|
| Bundler | `https://api.candide.dev/public/v3/421614` |
| Paymaster | `https://api.candide.dev/public/v3/421614` |
| RPC | `https://sepolia-rollup.arbitrum.io/rpc` |
| Chain ID | `421614` |

Create `.env`:
```env
CHAIN_ID=421614
NODE_URL=https://sepolia-rollup.arbitrum.io/rpc
BUNDLER_URL=https://api.candide.dev/public/v3/421614
PAYMASTER_URL=https://api.candide.dev/public/v3/421614
PUBLIC_ADDRESS=<your-eoa-address>
PRIVATE_KEY=<your-eoa-private-key>
```

If using chain-abstraction examples
```env
BUNDLER_URL1=https://api.candide.dev/public/v3/11155111
BUNDLER_URL2=https://api.candide.dev/public/v3/11155420
NODE_URL1=https://ethereum-sepolia-rpc.publicnode.com
NODE_URL2=https://sepolia.optimism.io
CHAIN_ID1=11155111
CHAIN_ID2=11155420
SPONSORSHIP_POLICY_ID1=
SPONSORSHIP_POLICY_ID2=
```

Run any example:
```bash
npm install
npx ts-node <folder>/<script>.ts
```

## What Do You Want to Build?

| Goal | Folder | Key File |
|------|--------|----------|
| Gasless transactions | `sponsor-gas/` | `sponsor-gas.ts` |
| Passkey/biometric login | `passkeys/` | `index.ts` |
| Multi-owner wallet | `multisig/` | `multisig.ts` |
| Pay gas with ERC-20 | `pay-gas-in-erc20/` | `pay-gas-in-erc20.ts` |
| Batch multiple txs | `batch-transactions/` | `batch-transactions.ts` |
| Account recovery (add a guardian, Social Recovery Module v0.2.0) | `recovery/` | `recovery.ts` |
| Full recovery flow: guardian signs, relayer confirms, finalize after grace period (v0.2.0) | `recovery/` | `recovery-flow-v2.ts` |
| Upgrade a deployed Safe EntryPoint v0.7 → v0.9 (swap 4337 module + fallback handler, sponsored) | `migrate-safe-v07-to-v09/` | `migrate-safe-v07-to-v09.ts` |
| Post-quantum accounts: leanSPHINCS, Falcon, ML-DSA passkeys (EXPERIMENTAL and under development, not for production; a project of its own, see its README) | `experimental-postquantum/` | `01-safe-leansphincs.ts` |
| EIP-7702 delegation (EntryPoint v0.9) | `eip-7702/simple-account/` | `01-upgrade-eoa.ts` |
| EIP-7702 pay gas in ERC-20 | `eip-7702/simple-account/` | `02-upgrade-eoa-erc20-gas.ts` |
| EIP-7702 two-phase parallel signing (sponsor latency optimization) | `eip-7702/simple-account/` | `03-parallel-signing.ts` |
| EIP-7702 revoke delegation | `eip-7702/simple-account/` | `04-revoke-delegation.ts` |
| EIP-7702 typed-data builder (drive signTypedData yourself) | `eip-7702/simple-account/` | `06-typed-data-builder.ts` |
| EIP-7702 migrate v0.8 → v0.9 (sponsored, no revoke) | `eip-7702/simple-account/` | `07-migrate-v08-to-v09.ts` |
| Debug with Tenderly | `simulate-with-tenderly/` | `simulate-with-tenderly.ts` |
| Multichain-chain add owner | `chain-abstraction/` | `add-owner.ts` |
| Multichain add guardian | `chain-abstraction/` | `add-guardian.ts` |
| Multichain add owner (Eip-712 Wallet Signed) | `chain-abstraction/` | `add-owner-eip712-signed.ts` |
| Multichain add owner (Passkey) | `chain-abstraction/` | `add-owner-passkey.ts` |
| EIP-712 signed UserOp | `eip-712-signing/` | `eip-712-signing.ts` |
| Nested Safe accounts | `nested-safe-accounts/` | `nested-safe-accounts.ts` |
| Spending limits | `spend-permission/` | `spend-permission.ts` |
| Track active users / userOps on-chain | `onchain-identifier/` | `onchain-identifier.ts` |
| Classify UserOperation failures / decode revert reasons | `error-handling/` | `classifyUserOpFailure.ts` |
| Calibur 7702 upgrade EOA + gas sponsorship | `eip-7702/calibur-account/` | `01-upgrade-eoa.ts` |
| Calibur 7702 passkeys | `eip-7702/calibur-account/` | `02-passkeys.ts` |
| Calibur 7702 key management | `eip-7702/calibur-account/` | `03-manage-keys.ts` |

## Bring Your Own Signer

The `ExternalSigner` API lets you plug viem, ethers, hardware wallets, HSMs, MPC services, or any custom signer into AbstractionKit without passing raw private keys to the SDK. The `signer/` folder has one self-contained example per adapter so you only pull in the signing library you actually use.

| Goal | Folder | Key File |
|------|--------|----------|
| Overview + adapter matrix | `signer/` | `README.md` |
| viem LocalAccount | `signer/` | `fromViem.ts` |
| ethers Wallet | `signer/` | `fromEthersWallet.ts` |
| viem WalletClient (typed-data path) | `signer/` | `fromViemWalletClient.ts` |
| Custom (HSM / MPC / hardware) | `signer/` | `customSigner.ts` |
| Simple7702 external signer (EntryPoint v0.9) | `eip-7702/simple-account/` | `05-external-signer.ts` |
| Calibur external signer | `eip-7702/calibur-account/` | `04-external-signer.ts` |
| Multichain add owner (external signer) | `chain-abstraction/` | `add-owner-with-external-signer.ts` |

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `CHAIN_ID` | Yes | Target chain (421614 for Arbitrum Sepolia) |
| `NODE_URL` | Yes | Chain RPC endpoint |
| `BUNDLER_URL` | Yes | ERC-4337 bundler endpoint |
| `PAYMASTER_URL` | For sponsored | Candide paymaster endpoint |
| `PUBLIC_ADDRESS` | Yes | Your EOA public address |
| `PRIVATE_KEY` | Yes | Your EOA private key (becomes account owner) |
| `SPONSORSHIP_POLICY_ID` | Optional | For custom sponsorship policies |
| `TOKEN_ADDRESS` | For ERC-20 gas | Token to pay gas with |
| `SPONSORSHIP_POLICY_ID1` | For chain-abstraction | Sponsorship policy for chain 1 |
| `SPONSORSHIP_POLICY_ID2` | For chain-abstraction | Sponsorship policy for chain 2 |
| `BUNDLER_URL1` | For chain-abstraction | ERC-4337 bundler endpoint |
| `BUNDLER_URL2` | For chain-abstraction | ERC-4337 bundler endpoint |
| `NODE_URL1` | For chain-abstraction | Chain 1 RPC endpoint |
| `NODE_URL2` | For chain-abstraction | Chain 2 RPC endpoint |
| `CHAIN_ID1` | For chain-abstraction | Target chain 1 (11155111 for Sepolia) |
| `CHAIN_ID2` | For chain-abstraction | Target chain 2 (11155420 for OP Sepolia) |


For production endpoints: https://dashboard.candide.dev

## Common Errors & Solutions

To handle failures in code rather than by eye, see `error-handling/`. The SDK
does the parsing for you: a thrown
`AbstractionKitError` carries the EntryPoint code as `err.aaCode` (e.g. `"AA21"`;
`parseAaCode(message)` is exported for errors from other sources), and
`decodeUserOperationRevertReason(receipt)` decodes a mined-but-failed op's revert
reason from the receipt with no extra RPC call.

The paymaster clients name who failed: a paymaster
rejection during gas estimation (`AA3x`, `AA50`) throws `PAYMASTER_ERROR` with the
bundler's `aaCode` copied onto it; any other estimation failure (e.g. `AA23`) stays
`BUNDLER_ERROR`. Branch on `err.aaCode` for the specific cause. The decoder also
reports `postOpReverted` (paymaster `postOp` revert; with `outOfGas` also set, the
postOp ran out of gas) and `prefundTooLow` (gas limits reserved too little), and
`response.included()` keeps polling through a transient failure (it becomes the
`cause` of the eventual `TIMEOUT`).

### "AA21 didn't pay prefund"
Account has insufficient ETH and no paymaster is sponsoring.
**Fix:** Use the `sponsor-gas/` example with the public paymaster, or fund the smart account address.

### "AA25 invalid account nonce"
Nonce mismatch - previous transaction not yet confirmed.
**Fix:** Wait for previous transaction to be included, or fetch fresh nonce.

### Gas estimation fails / "execution reverted"
The transaction would fail on-chain.
**Fix:**
- Verify the `to` address exists and is correct
- Check calldata encoding matches the target function
- Use `simulate-with-tenderly/` to debug

### "invalid signature"
Signature doesn't match expected signer(s).
**Fix:**
- For multisig: signatures must be sorted by signer address (ascending)
- Verify you're signing the correct UserOperation hash
- Check the signer is an owner of the account

### Paymaster rejects operation
**Fix:**
- Verify `PAYMASTER_URL` is correct
- Check the paymaster supports the target chain
- For token paymaster: ensure account has enough tokens

## External Signer

Use `signUserOperationWithSigners` (Safe, multi-signer array) or `signUserOperationWithSigner` (Simple7702 / Calibur, single signer) with an `ExternalSigner` to avoid passing raw private keys into the SDK.

Three built-in adapters cover the common cases:

| Adapter | For |
|---|---|
| `fromViem(localAccount)` | Any `viem` `LocalAccount` (most projects) |
| `fromEthersWallet(wallet)` | Any `ethers.Wallet` / `HDNodeWallet` |
| `fromViemWalletClient(client)` | `viem` `WalletClient` (typed-data only; no multi-op) |

For HSM / MPC / hardware wallets, pass an inline object matching `ExternalSigner`: `{ address, signHash?(hash), signTypedData?(data) }`, where each function returns the hex signature or a Promise of it (sync returns are allowed). At least one of `signHash` or `signTypedData` is required (compile-time check).

If all you have is a raw 0x-hex private key, the shortest path is the legacy sync API: `safe.signUserOperation(userOp, [privateKey], chainId)`. A `fromPrivateKey(pk)` adapter is also exported for multi-owner setups where pk and HSM owners need to flow through the same async interface.

The `signUserOperationWithSigner(s)` entry points are async (signer functions themselves may return synchronously). Capability mismatches (e.g. a typed-data-only signer against a hash-only account) throw offline with an actionable message, so no HSM / hardware prompt fires on a trip that would fail anyway.

Canonical per-adapter examples: `signer/`. Account-specific starters for the flows that differ from the standard Safe-sponsored flow: `eip-7702/*/0X-external-signer*.ts`, `chain-abstraction/add-owner-with-external-signer.ts`.

## Code Pattern

All examples follow this structure:

```typescript
import { SafeMultiChainSigAccountV1 as SafeAccount, MetaTransaction, CandidePaymaster } from "abstractionkit";

// 1. Initialize account
let smartAccount = SafeAccount.initializeNewAccount([ownerPublicAddress]);
// Or for existing: new SafeAccount(accountAddress)

// 2. Create transaction(s)
const tx: MetaTransaction = {
  to: targetAddress,
  value: 0n,
  data: callData,
};

// 3. Create UserOperation
let userOp = await smartAccount.createUserOperation(
  [tx],
  nodeUrl,
  bundlerUrl,
);

// 4. (Optional) Add paymaster for sponsorship
const paymaster = new CandidePaymaster(paymasterUrl);
[userOp] = await paymaster.createSponsorPaymasterUserOperation(smartAccount, userOp, bundlerUrl);

// 5. Sign
userOp.signature = smartAccount.signUserOperation(userOp, [privateKey], chainId);

// 6. Send and wait
const response = await smartAccount.sendUserOperation(userOp, bundlerUrl);
const receipt = await response.included();
```

`receipt.logs` (and `receipt.receipt.logs`) are structured `Log[]` arrays — do
not `JSON.parse` them.

## Account Types

| Class | Use Case | EntryPoint | External Signer method |
|-------|----------|------------|------------------------|
| `SafeMultiChainSigAccountV1` | Most examples (recommended) — single-chain + Safe Unified Account multichain | v0.9 | `signUserOperationWithSigners(op, signers[], chainId)` (single), `signUserOperationsWithSigners(ops[], signers[])` (multichain) |
| `SafeMultiChainSigAccountV2` | Same module and signing as V1, but new accounts deploy the Safe L2 **v1.5.0** singleton (V1 deploys v1.4.1). Different counterfactual address; a deployed account can be attached with either class | v0.9 | Same as `SafeMultiChainSigAccountV1` |
| `SafeAccountV0_3_0` | Legacy v0.7 compatibility | v0.7 | `signUserOperationWithSigners(op, signers[], chainId)` |
| `SafeAccountV0_2_0` | Legacy/v0.6 compatibility | v0.6 | `signUserOperationWithSigners(op, signers[], chainId)` |
| `Simple7702AccountV09` | EIP-7702 delegation (recommended) | v0.9 | `signUserOperationWithSigner(op, signer, chainId)` |
| `Simple7702Account` | EIP-7702 legacy v0.8 (used in the v0.8→v0.9 migration example) | v0.8 | `signUserOperationWithSigner(op, signer, chainId)` |
| `Calibur7702Account` | EIP-7702 Calibur (passkeys, key mgmt) | v0.8 (default) | `signUserOperationWithSigner(op, signer, chainId)` |

> **Module version ≠ EntryPoint version.** The Safe class names refer to the Safe
> *4337 module* version, not the EntryPoint. `SafeAccountV0_3_0` is the "0.3.0
> module" Safe and runs on **EntryPoint v0.7** (not v0.8); `SafeAccountV0_2_0` is
> the "0.2.0 module" on **EntryPoint v0.6**. There is no Safe class for EntryPoint
> v0.8 — the SDK jumps from the v0.7 Safe straight to `SafeMultiChainSigAccountV1`
> / `SafeMultiChainSigAccountV2` on **v0.9** (V1 and V2 share the module and differ
> only in the Safe singleton they deploy: v1.4.1 vs v1.5.0). See the `EntryPoint` column above for the authoritative mapping.

## Paymaster Patterns

**Recommended: `Erc7677Paymaster`** — it speaks the ERC-7677 standard, so it works
with any compliant provider (Candide, Pimlico, Alchemy) and is portable. Sponsor in
a single call: `createPaymasterUserOperation(account, op, bundlerUrl, context)`. Used
by `sponsor-gas/`.

`CandidePaymaster` is the Candide-specific client (sponsorship + ERC-20 gas). It also
sponsors in a **single** call — `createSponsorPaymasterUserOperation(...)` — on every
EntryPoint, including v0.9. The two-phase `commit` → sign → `finalize` flow seen in
some examples is an **optional latency optimization** (sign in parallel with the
paymaster's final-data fetch; see `eip-7702/simple-account/03-parallel-signing.ts`),
**not** a requirement for v0.9.

**ERC-20 gas approval.** Both token flows (`Erc7677Paymaster.createPaymasterUserOperation`
with `{ token }`, `CandidePaymaster.createTokenPaymasterUserOperation`) prepend an
`approve(paymaster, amount)` to the callData and return the amount as
`tokenQuote.approveAmount`. The default is twice the quoted token cost. To change it,
pass one of two overrides (not both): `approveAmount` (an exact `bigint`, no lower than
the quoted cost) or `approveAmountPercentageMultiplier` (a percent added on top of the
cost: `20` approves cost plus 20%, `0` exactly the cost). If the paymaster's final
response raises the cost above the approval, the call throws `PAYMASTER_ERROR` with
`approveAmount`, `tokenCost` and `quotedTokenCost` in `err.context`, so keep a buffer.

The v0.9 `commit`/`finalize` split lets you sign in parallel with the paymaster's
final-data fetch to cut latency; it is the established pattern for `CandidePaymaster`
on EntryPoint v0.9. The single-call `Erc7677Paymaster` path also works on v0.9 when
you don't need that optimization.

## Common Commands

```bash
# Install dependencies
npm install

# Run an example
npx ts-node sponsor-gas/sponsor-gas.ts

# Type-check every example against the installed abstractionkit (no emit)
npm run check

# Build TypeScript
npm run build

# Clean build artifacts
npm run clean
```

## Source of Truth

This examples repo is the source of truth for working code.
Documentation at docs.candide.dev may occasionally lag behind.
If docs and examples differ, trust the examples.

## Links

- Library: https://github.com/candidelabs/abstractionkit
- Docs: https://docs.candide.dev
- Dashboard: https://dashboard.candide.dev
- Discord: https://discord.gg/KJSzy2Rqtg
