/**
 * A simple account owned with a leanSPHINCS key: create it, send user
 * operations, and replace its key.
 *
 * Account class : ExperimentalSimpleLeanSphincsAccount (EntryPoint v0.9)
 * Signer        : ExperimentalLeanSphincsSigner
 * Signing method: signUserOperation(op, signer, chainId)
 * Paymaster     : Erc7677Paymaster (sponsored)
 *
 * The SimpleAccount of the ERC-4337 reference, with a leanSPHINCS public
 * key in place of its ECDSA owner. No Safe, no module, no signer contract:
 * it is the cheapest of the post-quantum accounts. And nothing else: one
 * key, no other owner, no recovery. Losing the key loses the account.
 *
 * ==========================================================================
 * EXPERIMENTAL AND UNDER DEVELOPMENT. NOT FOR PRODUCTION.
 * The account class, the signers, the on-chain verifier and signer contracts
 * that it uses, and this example itself are experimental: none is audited,
 * and all of them may change or be removed. Use test keys and test funds only.
 * ==========================================================================
 */

import { randomBytes } from 'node:crypto'

import { Erc7677Paymaster, ExperimentalLeanSphincsSigner, ExperimentalSimpleLeanSphincsAccount as SimpleAccount } from 'abstractionkit'

import { requireContracts } from './utils/contracts'
import { loadEnv } from './utils/env'
import { run } from './utils/run'
import { waitForNonceAfter } from './utils/wait'

run(async () => {
    const { chainId, nodeUrl, bundlerUrl, paymasterUrl, sponsorshipPolicyId, postQuantumSeed } = loadEnv()
    await requireContracts(nodeUrl, 'simpleLeanSphincs')

    // What the account does in this example: a call that changes nothing and moves no ETH, as a sponsored
    // account has none. Your transactions go here.
    const call = { to: '0x000000000000000000000000000000000000dEaD', value: 0n, data: '0x' }

    // 1. The key, from a secret seed of 32 bytes (POST_QUANTUM_SEED).
    const key = ExperimentalLeanSphincsSigner.fromSeed(postQuantumSeed)

    // 2. The account of the key: its address follows from the key and a
    //    salt. FOR THE EXAMPLE a new account at every run (the salt), as its
    //    key is replaced below.
    const account = SimpleAccount.initializeNewAccount(key.publicKey, { salt: BigInt(Date.now()) })
    console.log('Account:', account.accountAddress)

    // The paymaster that sponsors the user operations: the accounts need no ETH.
    const paymaster = new Erc7677Paymaster(paymasterUrl)
    const paymasterContext = sponsorshipPolicyId ? { sponsorshipPolicyId } : {}
    // No percentage on top of the verification gas: the account estimates it, with what the verification
    // of its signature takes, and for a costly verification more would pass what a bundler accepts.
    const paymasterOverrides = { verificationGasLimitPercentageMultiplier: 0 }

    // 3. A user operation, signed with the key. The first one creates the
    //    account.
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
    userOperation.signature = account.signUserOperation(userOperation, key, chainId)
    // Send, and wait for the inclusion.
    let response = await account.sendUserOperation(userOperation, bundlerUrl)
    let receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('First operation: the execution of the user operation failed')
    console.log('First operation: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
    // A public node can be a block behind: wait until it has seen this operation before the next.
    await waitForNonceAfter(nodeUrl, account, userOperation.nonce)

    // 4. From the account as an application finds it again: by its address.
    const existing = new SimpleAccount(account.accountAddress)

    // A batch of two calls.
    userOperation = await existing.createUserOperation([call, call], nodeUrl, bundlerUrl)
    sponsored = await paymaster.createPaymasterUserOperation(
        existing,
        userOperation,
        bundlerUrl,
        paymasterContext,
        paymasterOverrides,
    )
    userOperation = sponsored.userOperation
    userOperation.signature = existing.signUserOperation(userOperation, key, chainId)
    response = await existing.sendUserOperation(userOperation, bundlerUrl)
    receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('A batch of two calls: the execution of the user operation failed')
    console.log('A batch of two calls: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
    await waitForNonceAfter(nodeUrl, existing, userOperation.nonce)

    // 5. The key is replaced: a call of the account to itself, signed with
    //    the key that it replaces. A leanSPHINCS key signs at most
    //    340,000 messages. FOR THE EXAMPLE the new key is of a
    //    random seed: an application keeps the seed of a key it moves to.
    const newSeed = `0x${randomBytes(32).toString('hex')}`
    console.log('Seed of the new key:', newSeed)
    const newKey = ExperimentalLeanSphincsSigner.fromSeed(newSeed)
    userOperation = await existing.createUserOperation([existing.createSetPublicKeyMetaTransaction(newKey.publicKey)], nodeUrl, bundlerUrl)
    sponsored = await paymaster.createPaymasterUserOperation(
        existing,
        userOperation,
        bundlerUrl,
        paymasterContext,
        paymasterOverrides,
    )
    userOperation = sponsored.userOperation
    userOperation.signature = existing.signUserOperation(userOperation, key, chainId)
    response = await existing.sendUserOperation(userOperation, bundlerUrl)
    receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('Replacing the key: the execution of the user operation failed')
    console.log('Replacing the key: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
    await waitForNonceAfter(nodeUrl, existing, userOperation.nonce)

    // 6. The new key signs; the old one no longer does.
    userOperation = await existing.createUserOperation([call], nodeUrl, bundlerUrl)
    sponsored = await paymaster.createPaymasterUserOperation(
        existing,
        userOperation,
        bundlerUrl,
        paymasterContext,
        paymasterOverrides,
    )
    userOperation = sponsored.userOperation
    userOperation.signature = existing.signUserOperation(userOperation, newKey, chainId)
    response = await existing.sendUserOperation(userOperation, bundlerUrl)
    receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('An operation signed with the new key: the execution of the user operation failed')
    console.log('An operation signed with the new key: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
})
