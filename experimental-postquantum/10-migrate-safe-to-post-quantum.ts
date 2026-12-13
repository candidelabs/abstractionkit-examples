/**
 * Move a Safe that an ECDSA key owns to a leanSPHINCS key.
 *
 * What an existing account does to become post-quantum: its ECDSA owner
 * signs one user operation, which puts the signer of a leanSPHINCS key in
 * its place. From then on the ECDSA key signs for nothing.
 *
 * A Safe keeps its address, its assets and its modules through it.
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
    ExperimentalSafeLeanSphincsVerifier as Verifier,
} from 'abstractionkit'
import { Wallet } from 'ethers'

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

    // 1. A Safe as there are many: one ECDSA owner. (The same class, with an
    //    address for an owner, is the Safe account class that it extends.)
    //    FOR THE EXAMPLE a new Safe at every run, owned with a new ECDSA key.
    const ecdsaOwner = Wallet.createRandom()
    const account = SafeAccount.initializeNewAccount([ecdsaOwner.address])
    console.log('Account:', account.accountAddress)

    // The paymaster that sponsors the user operations: the accounts need no ETH.
    const paymaster = new Erc7677Paymaster(paymasterUrl)
    const paymasterContext = sponsorshipPolicyId ? { sponsorshipPolicyId } : {}
    // No percentage on top of the verification gas: the account estimates it, with what the verification
    // of its signature takes, and for a costly verification more would pass what a bundler accepts.
    const paymasterOverrides = { verificationGasLimitPercentageMultiplier: 0 }

    // The gas of an operation that the ECDSA owner signs is estimated for an
    // ECDSA signature (expectedSigners).
    // Create: the nonce, the gas prices and the gas limits. The gas is estimated with a dummy signature,
    // and the account adds what the verification of a real one takes.
    let userOperation = await account.createUserOperation([call], nodeUrl, bundlerUrl, { expectedSigners: [ecdsaOwner.address] })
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
    userOperation.signature = account.signUserOperation(userOperation, [ecdsaOwner.privateKey], chainId)
    // Send, and wait for the inclusion.
    let response = await account.sendUserOperation(userOperation, bundlerUrl)
    let receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('Creating the Safe, with its ECDSA owner: the execution of the user operation failed')
    console.log('Creating the Safe, with its ECDSA owner: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
    // A public node can be a block behind: wait until it has seen this operation before the next.
    await waitForNonceAfter(nodeUrl, account, userOperation.nonce)
    console.log('Owners :', await account.getOwners(nodeUrl))

    // 2. The migration: the transactions create the signer proxy of the
    //    leanSPHINCS key (POST_QUANTUM_SEED), and swap it for the ECDSA
    //    owner. The ECDSA key signs, for the last time.
    const key = ExperimentalLeanSphincsSigner.fromSeed(postQuantumSeed)
    const swap = await account.createSwapOwnerMetaTransactions(nodeUrl, key.publicKey, ecdsaOwner.address)
    userOperation = await account.createUserOperation(swap, nodeUrl, bundlerUrl, { expectedSigners: [ecdsaOwner.address] })
    sponsored = await paymaster.createPaymasterUserOperation(
        account,
        userOperation,
        bundlerUrl,
        paymasterContext,
        paymasterOverrides,
    )
    userOperation = sponsored.userOperation
    userOperation.signature = account.signUserOperation(userOperation, [ecdsaOwner.privateKey], chainId)
    response = await account.sendUserOperation(userOperation, bundlerUrl)
    receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('Replacing the ECDSA owner with the leanSPHINCS key: the execution of the user operation failed')
    console.log('Replacing the ECDSA owner with the leanSPHINCS key: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
    await waitForNonceAfter(nodeUrl, account, userOperation.nonce)

    const owners = await account.getOwners(nodeUrl)
    console.log('Owners :', owners, owners[0] === Verifier.createSignerAddress(key.publicKey) ? '(the signer of the key)' : '')

    // 3. The leanSPHINCS key signs from now on.
    userOperation = await account.createUserOperation([call], nodeUrl, bundlerUrl)
    sponsored = await paymaster.createPaymasterUserOperation(
        account,
        userOperation,
        bundlerUrl,
        paymasterContext,
        paymasterOverrides,
    )
    userOperation = sponsored.userOperation
    userOperation.signature = account.signUserOperation(userOperation, [key], chainId)
    response = await account.sendUserOperation(userOperation, bundlerUrl)
    receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('An operation signed with the leanSPHINCS key: the execution of the user operation failed')
    console.log('An operation signed with the leanSPHINCS key: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
})
