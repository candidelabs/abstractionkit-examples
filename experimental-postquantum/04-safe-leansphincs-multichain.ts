/**
 * Multi-chain: user operations on two chains under one leanSPHINCS
 * signature.
 *
 * The Safe's module verifies a signature of the Merkle root of a list of
 * operations: the key signs once, and each operation carries the signature
 * and its Merkle proof to its own chain. The Safe has the same address on
 * every chain, and a key of limited uses (340,000 signatures) spends one of
 * them for all the chains.
 *
 * The second chain is that of CHAIN_ID2, NODE_URL2, BUNDLER_URL2 and
 * PAYMASTER_URL2 (Optimism Sepolia by default). The Safe leanSPHINCS
 * contracts have to be on both chains.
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
import { loadEnv, loadSecondChain } from './utils/env'
import { run } from './utils/run'

run(async () => {
    const { chainId, nodeUrl, bundlerUrl, paymasterUrl, sponsorshipPolicyId, postQuantumSeed } = loadEnv()
    const {
        chainId: chainId2,
        nodeUrl: nodeUrl2,
        bundlerUrl: bundlerUrl2,
        paymasterUrl: paymasterUrl2,
        sponsorshipPolicyId: sponsorshipPolicyId2,
    } = loadSecondChain()
    await requireContracts(nodeUrl, 'safeLeanSphincs')
    await requireContracts(nodeUrl2, 'safeLeanSphincs')

    // What the account does in this example, on each chain: a call that changes nothing and moves no ETH,
    // as a sponsored account has none. Your transactions go here.
    const call = { to: '0x000000000000000000000000000000000000dEaD', value: 0n, data: '0x' }

    // 1. The key (POST_QUANTUM_SEED) and its Safe: one address, on both
    //    chains.
    const key = ExperimentalLeanSphincsSigner.fromSeed(postQuantumSeed)
    const account = SafeAccount.initializeNewAccount([key.publicKey])
    console.log('Account:', account.accountAddress)

    // The paymasters that sponsor the user operations, one for each chain: the Safe needs no ETH.
    const paymaster = new Erc7677Paymaster(paymasterUrl)
    const paymasterContext = sponsorshipPolicyId ? { sponsorshipPolicyId } : {}
    const paymaster2 = new Erc7677Paymaster(paymasterUrl2)
    const paymasterContext2 = sponsorshipPolicyId2 ? { sponsorshipPolicyId: sponsorshipPolicyId2 } : {}
    // No percentage on top of the verification gas: the account estimates it, with what the verification
    // of its signature takes.
    const paymasterOverrides = { verificationGasLimitPercentageMultiplier: 0 }

    // 2. A user operation for each chain, created with the node and the
    //    bundler of its chain, and sponsored by the paymaster of its chain.
    //    The signature comes after: it covers the paymaster's fields of both.
    //    Where the Safe is not on a chain yet, its operation creates it.
    let userOperation = await account.createUserOperation([call], nodeUrl, bundlerUrl)
    let sponsored = await paymaster.createPaymasterUserOperation(
        account,
        userOperation,
        bundlerUrl,
        paymasterContext,
        paymasterOverrides,
    )
    userOperation = sponsored.userOperation

    let userOperation2 = await account.createUserOperation([call], nodeUrl2, bundlerUrl2)
    let sponsored2 = await paymaster2.createPaymasterUserOperation(
        account,
        userOperation2,
        bundlerUrl2,
        paymasterContext2,
        paymasterOverrides,
    )
    userOperation2 = sponsored2.userOperation

    // 3. One signature, of the Merkle root of the two operations, each with
    //    the id of its chain. Each operation gets the signature with its own
    //    proof.
    const signatures = account.signUserOperations(
        [
            { userOperation, chainId },
            { userOperation: userOperation2, chainId: chainId2 },
        ],
        [key],
    )
    userOperation.signature = signatures[0]
    userOperation2.signature = signatures[1]

    // 4. Each operation is sent to the bundler of its chain.
    const response = await account.sendUserOperation(userOperation, bundlerUrl)
    const response2 = await account.sendUserOperation(userOperation2, bundlerUrl2)

    const receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error(`Chain ${chainId}: the execution of the user operation failed`)
    console.log(`Chain ${chainId}: user operation`, response.userOperationHash, 'included in', receipt.receipt.transactionHash)

    const receipt2 = await response2.included()
    if (receipt2 == null || !receipt2.success) throw new Error(`Chain ${chainId2}: the execution of the user operation failed`)
    console.log(`Chain ${chainId2}: user operation`, response2.userOperationHash, 'included in', receipt2.receipt.transactionHash)
})
