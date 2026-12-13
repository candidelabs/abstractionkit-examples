/**
 * Replace the leanSPHINCS key of a Safe with another one.
 *
 * A leanSPHINCS key signs a limited number of messages (340,000), and
 * nothing counts them for you: a Safe has to move to a new key before its
 * key is used up. It is a swap of owners, in a user operation signed with
 * the key that is replaced.
 *
 * FOR THE EXAMPLE the new key is of a random seed, which is printed, and
 * the Safe is a new one at every run.
 *
 * ==========================================================================
 * EXPERIMENTAL AND UNDER DEVELOPMENT. NOT FOR PRODUCTION.
 * The account class, the signers, the on-chain verifier and signer contracts
 * that it uses, and this example itself are experimental: none is audited,
 * and all of them may change or be removed. Use test keys and test funds only.
 * ==========================================================================
 */

import { randomBytes } from 'node:crypto'

import {
    Erc7677Paymaster,
    ExperimentalLeanSphincsSigner,
    ExperimentalSafeLeanSphincsAccount as SafeAccount,
    ExperimentalSafeLeanSphincsVerifier as Verifier,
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

    // 1. The key that the Safe is created with (POST_QUANTUM_SEED), and a
    //    Safe of it. FOR THE EXAMPLE a new Safe at every run (the salt), as
    //    its key is replaced below: a key has a Safe for each salt.
    const current = ExperimentalLeanSphincsSigner.fromSeed(postQuantumSeed)
    const account = SafeAccount.initializeNewAccount([current.publicKey], { c2Nonce: BigInt(Date.now()) })
    console.log('Account:', account.accountAddress)

    // The paymaster that sponsors the user operations: the accounts need no ETH.
    const paymaster = new Erc7677Paymaster(paymasterUrl)
    const paymasterContext = sponsorshipPolicyId ? { sponsorshipPolicyId } : {}
    // No percentage on top of the verification gas: the account estimates it, with what the verification
    // of its signature takes, and for a costly verification more would pass what a bundler accepts.
    const paymasterOverrides = { verificationGasLimitPercentageMultiplier: 0 }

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
    userOperation.signature = account.signUserOperation(userOperation, [current], chainId)
    // Send, and wait for the inclusion.
    let response = await account.sendUserOperation(userOperation, bundlerUrl)
    let receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('Creating the Safe: the execution of the user operation failed')
    console.log('Creating the Safe: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
    // A public node can be a block behind: wait until it has seen this operation before the next.
    await waitForNonceAfter(nodeUrl, account, userOperation.nonce)

    // 2. The new key. FOR THE EXAMPLE of a random seed: an application keeps
    //    the seed of a key it moves an account to.
    const newSeed = `0x${randomBytes(32).toString('hex')}`
    console.log('Seed of the new key:', newSeed)
    const next = ExperimentalLeanSphincsSigner.fromSeed(newSeed)

    // 3. The swap: the transactions create the signer proxy of the new key,
    //    and put it in the place of the old key's among the owners. The key
    //    that is replaced signs.
    const swap = await account.createSwapOwnerMetaTransactions(nodeUrl, next.publicKey, current.publicKey)
    userOperation = await account.createUserOperation(swap, nodeUrl, bundlerUrl)
    sponsored = await paymaster.createPaymasterUserOperation(
        account,
        userOperation,
        bundlerUrl,
        paymasterContext,
        paymasterOverrides,
    )
    userOperation = sponsored.userOperation
    userOperation.signature = account.signUserOperation(userOperation, [current], chainId)
    response = await account.sendUserOperation(userOperation, bundlerUrl)
    receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('Replacing the key: the execution of the user operation failed')
    console.log('Replacing the key: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
    await waitForNonceAfter(nodeUrl, account, userOperation.nonce)

    const owners = await account.getOwners(nodeUrl)
    console.log('Owners :', owners, owners[0] === Verifier.createSignerAddress(next.publicKey) ? '(the signer of the new key)' : '')

    // 4. The new key signs; the old one no longer does.
    userOperation = await account.createUserOperation([call], nodeUrl, bundlerUrl)
    sponsored = await paymaster.createPaymasterUserOperation(
        account,
        userOperation,
        bundlerUrl,
        paymasterContext,
        paymasterOverrides,
    )
    userOperation = sponsored.userOperation
    userOperation.signature = account.signUserOperation(userOperation, [next], chainId)
    response = await account.sendUserOperation(userOperation, bundlerUrl)
    receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('An operation signed with the new key: the execution of the user operation failed')
    console.log('An operation signed with the new key: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
})
