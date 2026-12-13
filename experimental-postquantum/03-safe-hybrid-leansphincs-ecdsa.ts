/**
 * A 2-of-2 Safe: a leanSPHINCS key and an ECDSA key, both of which sign.
 *
 * A hybrid: whoever takes the Safe has to break both schemes. It protects
 * against a flaw in the new one (leanSPHINCS is a draft) as well as against
 * a quantum computer, at the cost of the two signatures on every operation.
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

    // 1. The two owners: the leanSPHINCS key (POST_QUANTUM_SEED), and an
    //    ECDSA key. FOR THE EXAMPLE the ECDSA key is a new one at every run,
    //    and so the Safe a new one.
    const key = ExperimentalLeanSphincsSigner.fromSeed(postQuantumSeed)
    const ecdsaOwner = Wallet.createRandom()

    // 2. The Safe: the leanSPHINCS key is the first owner, its co-owners are
    //    addresses, and both have to sign.
    const owners = [key.publicKey, ecdsaOwner.address]
    const account = SafeAccount.initializeNewAccount(owners, { threshold: 2 })
    console.log('Account:', account.accountAddress)

    // The paymaster that sponsors the user operations: the accounts need no ETH.
    const paymaster = new Erc7677Paymaster(paymasterUrl)
    const paymasterContext = sponsorshipPolicyId ? { sponsorshipPolicyId } : {}
    // No percentage on top of the verification gas: the account estimates it, with what the verification
    // of its signature takes, and for a costly verification more would pass what a bundler accepts.
    const paymasterOverrides = { verificationGasLimitPercentageMultiplier: 0 }

    // 3. A user operation. The gas is estimated for the signers that are
    //    expected, both; and both sign: a leanSPHINCS signer, and the private
    //    key of the ECDSA owner, in any order.
    // Create: the nonce, the gas prices and the gas limits. The gas is estimated with a dummy signature,
    // and the account adds what the verification of a real one takes.
    let userOperation = await account.createUserOperation([call], nodeUrl, bundlerUrl, { expectedSigners: owners })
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
    userOperation.signature = account.signUserOperation(userOperation, [key, ecdsaOwner.privateKey], chainId)
    // Send, and wait for the inclusion.
    let response = await account.sendUserOperation(userOperation, bundlerUrl)
    let receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('First operation: the execution of the user operation failed')
    console.log('First operation: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
    // A public node can be a block behind: wait until it has seen this operation before the next.
    await waitForNonceAfter(nodeUrl, account, userOperation.nonce)

    // 4. And another one.
    userOperation = await account.createUserOperation([call], nodeUrl, bundlerUrl, { expectedSigners: owners })
    sponsored = await paymaster.createPaymasterUserOperation(
        account,
        userOperation,
        bundlerUrl,
        paymasterContext,
        paymasterOverrides,
    )
    userOperation = sponsored.userOperation
    userOperation.signature = account.signUserOperation(userOperation, [key, ecdsaOwner.privateKey], chainId)
    response = await account.sendUserOperation(userOperation, bundlerUrl)
    receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('Second operation: the execution of the user operation failed')
    console.log('Second operation: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)

    console.log('Owners :', await account.getOwners(nodeUrl), 'threshold', await account.getThreshold(nodeUrl))
})
