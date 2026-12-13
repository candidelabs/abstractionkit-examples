/**
 * A Safe owned with a leanSPHINCS key: create it, and send user operations.
 *
 * Account class : ExperimentalSafeLeanSphincsAccount (Safe v1.5.0, EntryPoint v0.9)
 * Signer        : ExperimentalLeanSphincsSigner (hash-based, post-quantum)
 * Signing method: signUserOperation(op, [signer], chainId)
 * Paymaster     : Erc7677Paymaster (sponsored)
 *
 * The key owns the Safe through a signer contract, as a passkey does:
 *  - the first user operation creates the Safe, whose owner is the shared
 *    signer, configured with the key; and it replaces the shared signer by
 *    the signer proxy of the key;
 *  - from then on the signer proxy is the owner.
 * The account class knows which one a signature is for.
 *
 * ==========================================================================
 * EXPERIMENTAL AND UNDER DEVELOPMENT. NOT FOR PRODUCTION.
 * The account class, the signers, the on-chain verifier and signer contracts
 * that it uses, and this example itself are experimental: none is audited,
 * and all of them may change or be removed. Use test keys and test funds only.
 * ==========================================================================
 */

import {
    Erc7677Paymaster,
    ExperimentalLeanSphincsSigner,
    ExperimentalSafeLeanSphincsAccount as SafeAccount,
} from 'abstractionkit'

import { requireContracts } from './utils/contracts'
import { loadEnv } from './utils/env'
import { run } from './utils/run'
import { waitForNonceAfter } from './utils/wait'

run(async () => {
    const { chainId, nodeUrl, bundlerUrl, paymasterUrl, sponsorshipPolicyId, postQuantumSeed } = loadEnv()
    await requireContracts(nodeUrl, 'safeLeanSphincs')

    // What the account does in this example: a call that changes nothing and moves no ETH, as a sponsored
    // account has none. Your transactions go here.
    const call = { to: '0x000000000000000000000000000000000000dEaD', value: 0n, data: '0x' }

    // 1. The key, from a secret seed of 32 bytes (POST_QUANTUM_SEED). This
    //    takes a couple of seconds. A key signs at most 340,000 messages: see
    //    02-safe-leansphincs-rotate-key.ts.
    const key = ExperimentalLeanSphincsSigner.fromSeed(postQuantumSeed)
    console.log('Public key:', key.publicKey)

    // 2. The Safe of the key. Its address follows from the key: nothing is
    //    on chain yet.
    const account = SafeAccount.initializeNewAccount([key.publicKey])
    console.log('Account   :', account.accountAddress)

    // The paymaster that sponsors the user operations: the accounts need no ETH.
    const paymaster = new Erc7677Paymaster(paymasterUrl)
    const paymasterContext = sponsorshipPolicyId ? { sponsorshipPolicyId } : {}
    // No percentage on top of the verification gas: the account estimates it, with what the verification
    // of its signature takes, and for a costly verification more would pass what a bundler accepts.
    const paymasterOverrides = { verificationGasLimitPercentageMultiplier: 0 }

    // 3. A user operation, signed with the key: it signs the hash that the
    //    Safe verifies. The first one creates the Safe.
    // Create: the nonce, the gas prices and the gas limits. The gas is estimated with a dummy signature,
    // and the account adds what the verification of a real one takes.
    let userOperation = await account.createUserOperation([call], nodeUrl, bundlerUrl)
    // Sponsor: the paymaster pays the bundler. Before signing, as the signature covers its fields.
    let sponsored = await paymaster.createPaymasterUserOperation(
        account,
        userOperation,
        bundlerUrl,
        paymasterContext,
        paymasterOverrides,
    )
    userOperation = sponsored.userOperation
    // Sign.
    userOperation.signature = account.signUserOperation(userOperation, [key], chainId)
    // Send, and wait for the inclusion.
    let response = await account.sendUserOperation(userOperation, bundlerUrl)
    let receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('First operation: the execution of the user operation failed')
    console.log('First operation: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
    // A public node can be a block behind: wait until it has seen this operation before the next.
    await waitForNonceAfter(nodeUrl, account, userOperation.nonce)

    // 4. And a batch, from the account as an application finds it again: by
    //    its address.
    const existing = new SafeAccount(account.accountAddress)
    userOperation = await existing.createUserOperation([call, call], nodeUrl, bundlerUrl)
    sponsored = await paymaster.createPaymasterUserOperation(
        existing,
        userOperation,
        bundlerUrl,
        paymasterContext,
        paymasterOverrides,
    )
    userOperation = sponsored.userOperation
    userOperation.signature = existing.signUserOperation(userOperation, [key], chainId)
    response = await existing.sendUserOperation(userOperation, bundlerUrl)
    receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('A batch of two calls: the execution of the user operation failed')
    console.log('A batch of two calls: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)

    console.log('Owners    :', await existing.getOwners(nodeUrl))
})
