/**
 * A simple account owned with a Falcon key: create it, send user
 * operations, and replace its key.
 *
 * Account class : ExperimentalSimpleFalconAccount (EntryPoint v0.9)
 * Signer        : ExperimentalFalconSigner
 * Signing method: signUserOperation(op, signer, chainId)
 * Paymaster     : none: the account pays for its user operations
 *
 * The SimpleAccount of the ERC-4337 reference, with a Falcon public key in
 * place of its ECDSA owner. The account keeps the hash of its key, and a
 * signature carries the key. One key, no other owner, no recovery.
 *
 * Falcon here is ETHFALCON, which is not the Falcon of NIST, and the signer
 * is not constant time.
 *
 * A Falcon signature verifies for about 1.35 million gas, more than a
 * paymaster readily sponsors: unlike the other examples this one has no
 * paymaster. The account pays the bundler, with ETH that the account of
 * PRIVATE_KEY sends it.
 *
 * ==========================================================================
 * EXPERIMENTAL AND UNDER DEVELOPMENT. NOT FOR PRODUCTION.
 * The account class, the signers, the on-chain verifier and signer contracts
 * that it uses, and this example itself are experimental: none is audited,
 * and all of them may change or be removed. Use test keys and test funds only.
 * ==========================================================================
 */

import { randomBytes } from 'node:crypto'

import { ExperimentalFalconSigner, ExperimentalSimpleFalconAccount as SimpleAccount } from 'abstractionkit'
import { JsonRpcProvider, Wallet } from 'ethers'

import { requireContracts } from './utils/contracts'
import { loadEnv, requirePrivateKey } from './utils/env'
import { run } from './utils/run'
import { sendTransaction } from './utils/transaction'
import { waitForNonceAfter } from './utils/wait'

run(async () => {
    const { chainId, nodeUrl, bundlerUrl, postQuantumSeed } = loadEnv()
    await requireContracts(nodeUrl, 'simpleFalcon')

    // What the account does in this example: a call that changes nothing and moves no ETH. Your
    // transactions go here.
    const call = { to: '0x000000000000000000000000000000000000dEaD', value: 0n, data: '0x' }

    // 1. The key, from a secret seed of 32 bytes (POST_QUANTUM_SEED).
    const key = ExperimentalFalconSigner.fromSeed(postQuantumSeed)

    // 2. The account of the key: its address follows from the key and a
    //    salt. FOR THE EXAMPLE a new account at every run (the salt), as its
    //    key is replaced below.
    const account = SimpleAccount.initializeNewAccount(key.publicKey, { salt: BigInt(Date.now()) })
    console.log('Account:', account.accountAddress)

    // No paymaster: the account pays the bundler for its user operations,
    // with ETH that the account of PRIVATE_KEY sends it.
    const provider = new JsonRpcProvider(nodeUrl)
    const funder = new Wallet(requirePrivateKey(), provider)

    // 3. A user operation, signed with the key. The first one creates the
    //    account.
    // Create: the nonce, the gas prices and the gas limits. The gas is estimated with a dummy signature,
    // and the account adds what the verification of a real one takes.
    let userOperation = await account.createUserOperation([call], nodeUrl, bundlerUrl)
    // Fund: the account has to hold the most that the operation can cost, its gas limits at its
    // maximum fee.
    let maxCost =
        (userOperation.verificationGasLimit + userOperation.callGasLimit + userOperation.preVerificationGas) *
        userOperation.maxFeePerGas
    let balance = await provider.getBalance(account.accountAddress)
    if (balance < maxCost) await sendTransaction(funder, { to: account.accountAddress, value: maxCost - balance })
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

    // 5. The key is replaced: a call of the account to itself, signed with
    //    the key that it replaces. FOR THE EXAMPLE the new key is of a
    //    random seed: an application keeps the seed of a key it moves to.
    const newSeed = `0x${randomBytes(32).toString('hex')}`
    console.log('Seed of the new key:', newSeed)
    const newKey = ExperimentalFalconSigner.fromSeed(newSeed)
    userOperation = await existing.createUserOperation([existing.createSetPublicKeyMetaTransaction(newKey.publicKey)], nodeUrl, bundlerUrl)
    maxCost =
        (userOperation.verificationGasLimit + userOperation.callGasLimit + userOperation.preVerificationGas) *
        userOperation.maxFeePerGas
    balance = await provider.getBalance(existing.accountAddress)
    if (balance < maxCost) await sendTransaction(funder, { to: existing.accountAddress, value: maxCost - balance })
    userOperation.signature = existing.signUserOperation(userOperation, key, chainId)
    response = await existing.sendUserOperation(userOperation, bundlerUrl)
    receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('Replacing the key: the execution of the user operation failed')
    console.log('Replacing the key: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
    await waitForNonceAfter(nodeUrl, existing, userOperation.nonce)

    // 6. The new key signs; the old one no longer does.
    userOperation = await existing.createUserOperation([call], nodeUrl, bundlerUrl)
    maxCost =
        (userOperation.verificationGasLimit + userOperation.callGasLimit + userOperation.preVerificationGas) *
        userOperation.maxFeePerGas
    balance = await provider.getBalance(existing.accountAddress)
    if (balance < maxCost) await sendTransaction(funder, { to: existing.accountAddress, value: maxCost - balance })
    userOperation.signature = existing.signUserOperation(userOperation, newKey, chainId)
    response = await existing.sendUserOperation(userOperation, bundlerUrl)
    receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('An operation signed with the new key: the execution of the user operation failed')
    console.log('An operation signed with the new key: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
})
