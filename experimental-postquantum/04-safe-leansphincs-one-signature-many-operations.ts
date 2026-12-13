/**
 * Several user operations under one leanSPHINCS signature.
 *
 * The Safe's module verifies a signature of the Merkle root of a list of
 * operations: the key signs once, and each operation carries the signature
 * and its Merkle proof. That is one use of a key of limited uses, and it is
 * how one signature covers operations on several chains; here the two
 * operations are of this chain, under two nonce keys so that they do not
 * wait for each other.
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
    fetchAccountNonce,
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

    // 1. The key (POST_QUANTUM_SEED) and its Safe.
    const key = ExperimentalLeanSphincsSigner.fromSeed(postQuantumSeed)
    const account = SafeAccount.initializeNewAccount([key.publicKey])
    console.log('Account:', account.accountAddress)

    // The paymaster that sponsors the user operations: the accounts need no ETH.
    const paymaster = new Erc7677Paymaster(paymasterUrl)
    const paymasterContext = sponsorshipPolicyId ? { sponsorshipPolicyId } : {}
    // No percentage on top of the verification gas: the account estimates it, with what the verification
    // of its signature takes, and for a costly verification more would pass what a bundler accepts.
    const paymasterOverrides = { verificationGasLimitPercentageMultiplier: 0 }

    // 2. The Safe has to exist: operations under several nonce keys cannot
    //    all be its first. An ordinary user operation creates it.
    if (!(await SafeAccount.isDeployed(account.accountAddress, nodeUrl))) {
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
        if (receipt == null || !receipt.success) throw new Error('Creating the Safe: the execution of the user operation failed')
        console.log('Creating the Safe: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
        // A public node can be a block behind: wait until it has seen this operation before the next.
        await waitForNonceAfter(nodeUrl, account, userOperation.nonce)
    }

    // 3. Two operations, each with the next nonce of its key, and each
    //    sponsored: the signature comes after, as it covers the paymaster's
    //    fields of every operation.
    const operations = []
    for (const nonceKey of [1n, 2n]) {
        const nonce = await fetchAccountNonce(nodeUrl, account.entrypointAddress, account.accountAddress, nonceKey)
        const userOperation = await account.createUserOperation([call], nodeUrl, bundlerUrl, { nonce })
        const sponsored = await paymaster.createPaymasterUserOperation(
            account,
            userOperation,
            bundlerUrl,
            paymasterContext,
            paymasterOverrides,
        )
        operations.push({ userOperation: sponsored.userOperation, chainId })
    }

    // 4. One signature, of the Merkle root; each operation gets it with its
    //    proof.
    const signatures = account.signUserOperations(operations, [key])

    // 5. Each operation is sent on its own.
    for (const [index, { userOperation }] of operations.entries()) {
        userOperation.signature = signatures[index]
        const response = await account.sendUserOperation(userOperation, bundlerUrl)
        const receipt = await response.included()
        if (receipt == null || !receipt.success) throw new Error(`Operation ${index + 1}: the execution of the user operation failed`)
        console.log(`Operation ${index + 1} of 2: user operation`, response.userOperationHash, 'included in', receipt.receipt.transactionHash)
    }
})
