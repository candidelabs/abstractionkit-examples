/**
 * A Safe owned with a passkey of the ML-DSA algorithm (a WebAuthn
 * credential that signs with ML-DSA-44, lattice-based, post-quantum).
 *
 * Account class : ExperimentalSafeLeanSphincsAccount (it takes these keys as well)
 * Signer        : an authenticator; here a stand-in (utils/mldsa-authenticator.ts)
 * Signing method: signUserOperationWithSigners(op, [signer], chainId)
 * Paymaster     : none: the Safe pays for its user operation
 *
 * What is particular to ML-DSA:
 *  - the verifier reads the public key in an expanded form, 22,400 bytes,
 *    from a contract that a transaction of its own has to create, once per
 *    key, BEFORE the first user operation;
 *  - the verification of a signature takes about 8 million gas: a user
 *    operation is at the 10 million of verification gas that bundlers
 *    accept, and a bundler may well refuse it;
 *  - at that cost it is not practical to sponsor: unlike the other examples
 *    this one has no paymaster. The Safe pays the bundler, with ETH that the
 *    account of PRIVATE_KEY sends it;
 *  - what an ML-DSA authenticator signs is presumed, not tested against one.
 *
 * ==========================================================================
 * EXPERIMENTAL AND UNDER DEVELOPMENT. NOT FOR PRODUCTION.
 * The account class, the signers, the on-chain verifier and signer contracts
 * that it uses, and this example itself are experimental: none is audited,
 * and all of them may change or be removed. Use test keys and test funds only.
 * ==========================================================================
 */

import {
    ExperimentalSafeLeanSphincsAccount as SafeAccount,
    ExperimentalSafeWebAuthnMlDsaVerifier as MlDsa,
} from 'abstractionkit'
import { formatEther, JsonRpcProvider, Wallet } from 'ethers'

import { requireContracts } from './utils/contracts'
import { loadEnv, requirePrivateKey } from './utils/env'
import { mlDsaAuthenticator } from './utils/mldsa-authenticator'
import { run } from './utils/run'
import { sendTransaction } from './utils/transaction'

run(async () => {
    const { chainId, nodeUrl, bundlerUrl, postQuantumSeed } = loadEnv()
    await requireContracts(nodeUrl, 'safeWebAuthnMlDsa')

    // 1. The passkey: its public key, expanded, and what asks it to sign.
    const passkey = mlDsaAuthenticator(postQuantumSeed)

    // 2. The public key contract, before anything else: a transaction.
    //    Anyone can send it; here the account of PRIVATE_KEY does, which
    //    needs some ETH for it and for the gas of the Safe (step 5).
    const provider = new JsonRpcProvider(nodeUrl)
    const funder = new Wallet(requirePrivateKey(), provider)
    const publicKeyContract = MlDsa.createPublicKeyAddress(passkey.publicKey)
    if ((await provider.getCode(publicKeyContract)) === '0x') {
        console.log(`Creating the public key contract at ${publicKeyContract} ...`)
        const { to, data } = MlDsa.createDeployPublicKeyMetaTransaction(passkey.publicKey)
        const receipt = await sendTransaction(funder, { to, data })
        console.log(`done, ${receipt.gasUsed.toLocaleString('en-US')} gas`)
    }

    // 3. The Safe of the passkey. It knows that its key is an ML-DSA key, and
    //    makes room for the verification in the gas of its operations.
    const account = SafeAccount.initializeNewAccount([passkey.publicKey])
    console.log('Account     :', account.accountAddress)
    console.log('Signer proxy:', MlDsa.createSignerAddress(passkey.publicKey))

    // 4. Create the user operation: a call that changes nothing and moves no
    //    ETH. Your transactions go here. The gas is estimated with a dummy
    //    signature, and the account adds what the verification of a real one
    //    takes.
    const call = { to: '0x000000000000000000000000000000000000dEaD', value: 0n, data: '0x' }
    const userOperation = await account.createUserOperation([call], nodeUrl, bundlerUrl)
    // Bundlers accept 10 million of verification gas at most (Voltaire), and
    // the estimate of the operation that creates the Safe is over it: it has
    // the margin of the verification on top of the creation. The operation
    // fits in the maximum.
    const MAX_VERIFICATION_GAS = 10_000_000n
    if (userOperation.verificationGasLimit > MAX_VERIFICATION_GAS) {
        userOperation.verificationGasLimit = MAX_VERIFICATION_GAS
    }

    // 5. No paymaster: the Safe pays the bundler, and has to hold the most
    //    that the operation can cost, its gas limits at its maximum fee. The
    //    account of PRIVATE_KEY sends it what it lacks.
    const maxCost =
        (userOperation.verificationGasLimit + userOperation.callGasLimit + userOperation.preVerificationGas) *
        userOperation.maxFeePerGas
    const balance = await provider.getBalance(account.accountAddress)
    if (balance < maxCost) {
        console.log(`Sending the Safe ${formatEther(maxCost - balance)} ETH for its gas ...`)
        await sendTransaction(funder, { to: account.accountAddress, value: maxCost - balance })
    }

    // 6. Sign it. An authenticator signs asynchronously in a browser:
    //    signUserOperationWithSigners is the method for it.
    userOperation.signature = await account.signUserOperationWithSigners(userOperation, [passkey], chainId)

    // 7. Send it, and wait for the inclusion.
    const response = await account.sendUserOperation(userOperation, bundlerUrl)
    const receipt = await response.included()
    if (receipt == null || !receipt.success) {
        throw new Error('The user operation was included, and its execution failed')
    }
    console.log('User operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
})
