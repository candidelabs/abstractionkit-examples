/**
 * A Safe owned with a Falcon key: create it, and send user operations.
 *
 * Account class : ExperimentalSafeLeanSphincsAccount (it takes Falcon keys as well)
 * Signer        : ExperimentalFalconSigner (lattice-based, post-quantum)
 * Signing method: signUserOperation(op, [signer], chainId)
 * Paymaster     : Erc7677Paymaster (sponsored)
 *
 * Falcon here is ETHFALCON, the variant of ZKNOX with a Keccak-based
 * hash-to-point: not the Falcon of NIST. Its signature is small (2088 bytes
 * with the public key, which a signature carries), and its verification is
 * costly: about 1.35 million gas, until there is a precompile. The signer is
 * not constant time.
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
    ExperimentalFalconSigner,
    ExperimentalSafeFalconVerifier as Falcon,
    ExperimentalSafeLeanSphincsAccount as SafeAccount,
} from 'abstractionkit'

import { requireContracts } from './utils/contracts'
import { loadEnv } from './utils/env'
import { run } from './utils/run'
import { waitForNonceAfter } from './utils/wait'

run(async () => {
    const { chainId, nodeUrl, bundlerUrl, paymasterUrl, sponsorshipPolicyId, postQuantumSeed } = loadEnv()
    await requireContracts(nodeUrl, 'safeFalcon')

    // What the account does in this example: a call that changes nothing and moves no ETH, as a sponsored
    // account has none. Your transactions go here.
    const call = { to: '0x000000000000000000000000000000000000dEaD', value: 0n, data: '0x' }

    // 1. The key, from a secret seed (POST_QUANTUM_SEED). A Falcon key has no
    //    limit of signatures.
    const key = ExperimentalFalconSigner.fromSeed(postQuantumSeed)

    // 2. The Safe of the key. It knows that its key is a Falcon key, and
    //    makes room for the verification in the gas of its operations.
    const account = SafeAccount.initializeNewAccount([key.publicKey])
    console.log('Account     :', account.accountAddress)
    console.log('Signer proxy:', Falcon.createSignerAddress(key.publicKey))

    // The paymaster that sponsors the user operations: the accounts need no ETH.
    const paymaster = new Erc7677Paymaster(paymasterUrl)
    const paymasterContext = sponsorshipPolicyId ? { sponsorshipPolicyId } : {}
    // No percentage on top of the verification gas: the account estimates it, with what the verification
    // of its signature takes, and for a costly verification more would pass what a bundler accepts.
    const paymasterOverrides = { verificationGasLimitPercentageMultiplier: 0 }

    // 3. A user operation, signed with the key. The first one creates the
    //    Safe.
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

    // 4. An account found again by its address does not know its key: it is
    //    told the key that signs (expectedSigners), or it estimates for a
    //    leanSPHINCS signature, which is not enough gas for a Falcon one.
    const existing = new SafeAccount(account.accountAddress)
    userOperation = await existing.createUserOperation([call], nodeUrl, bundlerUrl, { expectedSigners: [key.publicKey] })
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
    if (receipt == null || !receipt.success) throw new Error('Second operation: the execution of the user operation failed')
    console.log('Second operation: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
})
