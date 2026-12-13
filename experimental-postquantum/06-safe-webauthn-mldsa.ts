/**
 * A Safe owned with a passkey of the ML-DSA algorithm (a WebAuthn
 * credential that signs with ML-DSA-44, lattice-based, post-quantum).
 *
 * Account class : ExperimentalSafeLeanSphincsAccount (it takes these keys as well)
 * Signer        : an authenticator; here a stand-in (utils/mldsa-authenticator.ts)
 * Signing method: signUserOperationWithSigners(op, [signer], chainId)
 * Paymaster     : Erc7677Paymaster (sponsored)
 *
 * What is particular to ML-DSA:
 *  - the verifier reads the public key in an expanded form, 22,400 bytes,
 *    from a contract that a transaction of its own has to create, once per
 *    key, BEFORE the first user operation;
 *  - the verification of a signature takes about 8 million gas: a user
 *    operation is just under the 10 million of verification gas that
 *    bundlers accept, and a bundler or a paymaster may well refuse it;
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
    Erc7677Paymaster,
    ExperimentalSafeLeanSphincsAccount as SafeAccount,
    ExperimentalSafeWebAuthnMlDsaVerifier as MlDsa,
} from 'abstractionkit'
import { JsonRpcProvider, Wallet } from 'ethers'

import { requireContracts } from './utils/contracts'
import { loadEnv, requirePrivateKey } from './utils/env'
import { mlDsaAuthenticator } from './utils/mldsa-authenticator'
import { run } from './utils/run'
import { sendTransaction } from './utils/transaction'

run(async () => {
    const { chainId, nodeUrl, bundlerUrl, paymasterUrl, sponsorshipPolicyId, postQuantumSeed } = loadEnv()
    await requireContracts(nodeUrl, 'safeWebAuthnMlDsa')

    // 1. The passkey: its public key, expanded, and what asks it to sign.
    const passkey = mlDsaAuthenticator(postQuantumSeed)

    // 2. The public key contract, before anything else: a transaction, which
    //    no paymaster sponsors. Anyone can send it; here the account of
    //    PRIVATE_KEY does, which needs some ETH for it.
    const provider = new JsonRpcProvider(nodeUrl)
    const publicKeyContract = MlDsa.createPublicKeyAddress(passkey.publicKey)
    if ((await provider.getCode(publicKeyContract)) === '0x') {
        console.log(`Creating the public key contract at ${publicKeyContract} ...`)
        const { to, data } = MlDsa.createDeployPublicKeyMetaTransaction(passkey.publicKey)
        const receipt = await sendTransaction(new Wallet(requirePrivateKey(), provider), { to, data })
        console.log(`done, ${receipt.gasUsed.toLocaleString('en-US')} gas`)
    }

    // 3. The Safe of the passkey. It knows that its key is an ML-DSA key, and
    //    makes room for the verification in the gas of its operations.
    const account = SafeAccount.initializeNewAccount([passkey.publicKey])
    console.log('Account     :', account.accountAddress)
    console.log('Signer proxy:', MlDsa.createSignerAddress(passkey.publicKey))

    // The paymaster that sponsors the user operations: the accounts need no ETH.
    const paymaster = new Erc7677Paymaster(paymasterUrl)
    const paymasterContext = sponsorshipPolicyId ? { sponsorshipPolicyId } : {}
    // No percentage on top of the verification gas: the account estimates it, with what the verification
    // of its signature takes, and for a costly verification more would pass what a bundler accepts.
    const paymasterOverrides = { verificationGasLimitPercentageMultiplier: 0 }

    // 4. Create the user operation: a call that changes nothing and moves no
    //    ETH, as a sponsored account has none. Your transactions go here.
    const call = { to: '0x000000000000000000000000000000000000dEaD', value: 0n, data: '0x' }
    let userOperation = await account.createUserOperation([call], nodeUrl, bundlerUrl)

    // 5. Sponsor it: the paymaster pays the bundler, so the Safe needs no
    //    ETH. Before signing, as the signature covers the paymaster's
    //    fields. No percentage on top of the verification gas: the account
    //    estimated it already, and more would pass what a bundler accepts.
    const sponsored = await paymaster.createPaymasterUserOperation(
        account,
        userOperation,
        bundlerUrl,
        paymasterContext,
        paymasterOverrides,
    )
    userOperation = sponsored.userOperation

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
