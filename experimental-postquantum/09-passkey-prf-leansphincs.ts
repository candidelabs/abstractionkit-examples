/**
 * A passkey as the source of a leanSPHINCS key.
 *
 * Passkeys sign with P-256, which a quantum computer breaks, and phones
 * make no post-quantum passkeys yet. But a passkey can hold the secret of a
 * post-quantum key: the PRF extension of WebAuthn has the authenticator give
 * back a secret, behind Face ID or a fingerprint, that is not derived from
 * its P-256 key. Here that secret is the seed of the leanSPHINCS key that
 * owns the account.
 *
 *  - the passkey signs nothing that goes on chain, and owns nothing;
 *  - the same passkey gives the same key at every session, on every device
 *    that has it;
 *  - a passkey gives a sequence of keys (`index`), to replace a key with;
 *  - the key is in the memory of the application while it signs, and the
 *    passkey is the only copy of it.
 *
 * This runs in node with a stand-in for `navigator.credentials`
 * (utils/passkey-simulator.ts). In a browser, drop `credentials` from the
 * calls: the helpers use `window.navigator.credentials`.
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
    experimentalCreatePasskeyPrfExtension,
    experimentalRequestPasskeyPrfOutput,
} from 'abstractionkit'

import { requireContracts } from './utils/contracts'
import { loadEnv } from './utils/env'
import { passkeyOfSeed, PasskeySimulator } from './utils/passkey-simulator'
import { run } from './utils/run'
import { waitForNonceAfter } from './utils/wait'

const RP_ID = 'example.com'

run(async () => {
    const { chainId, nodeUrl, bundlerUrl, paymasterUrl, sponsorshipPolicyId, postQuantumSeed } = loadEnv()
    await requireContracts(nodeUrl, 'safeLeanSphincs')

    // What the account does in this example: a call that changes nothing and moves no ETH, as a sponsored
    // account has none. Your transactions go here.
    const call = { to: '0x000000000000000000000000000000000000dEaD', value: 0n, data: '0x' }

    // 1. The passkey. An application creates it once, with the PRF
    //    extension, and keeps its id:
    //
    //      const credential = await navigator.credentials.create({
    //          publicKey: { ..., extensions: { prf: {} } },
    //      })
    //      credential.getClientExtensionResults().prf.enabled // true where the PRF is supported
    //
    //    FOR THE EXAMPLE the passkey follows from POST_QUANTUM_SEED, so that
    //    a second run finds the same one, as a device would.
    const passkey = passkeyOfSeed(postQuantumSeed, RP_ID)
    const navigator = { credentials: new PasskeySimulator([passkey]) }
    console.log('The extension to ask a passkey with:', experimentalCreatePasskeyPrfExtension())

    // 2. A session: the passkey is asked for its PRF output (this is where
    //    the user sees Face ID), and the key is made of it.
    let prfOutput = await experimentalRequestPasskeyPrfOutput({
        rpId: RP_ID,
        credentialId: passkey.id,
        credentials: navigator.credentials,
    })
    const key = ExperimentalLeanSphincsSigner.fromPasskeyPrf(prfOutput)
    // the next key of the same passkey, to replace the first with
    const nextKey = ExperimentalLeanSphincsSigner.fromPasskeyPrf(prfOutput, { index: 1 })

    // 3. The Safe of the key. Its address is the Safe's for good: an
    //    application keeps it, with the id of the passkey.
    const account = SafeAccount.initializeNewAccount([key.publicKey])
    console.log('Account:', account.accountAddress)

    // The paymaster that sponsors the user operations: the accounts need no ETH.
    const paymaster = new Erc7677Paymaster(paymasterUrl)
    const paymasterContext = sponsorshipPolicyId ? { sponsorshipPolicyId } : {}
    // No percentage on top of the verification gas: the account estimates it, with what the verification
    // of its signature takes, and for a costly verification more would pass what a bundler accepts.
    const paymasterOverrides = { verificationGasLimitPercentageMultiplier: 0 }

    // The key that owns the Safe now: the first one, or the second if this
    // example has rotated to it already.
    const deployed = await SafeAccount.isDeployed(account.accountAddress, nodeUrl)
    const owners = deployed ? await account.getOwners(nodeUrl) : []
    const rotated = owners.includes(Verifier.createSignerAddress(nextKey.publicKey))
    const [current, other] = rotated ? [nextKey, key] : [key, nextKey]

    // 4. A user operation, signed with the key of the passkey.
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
    if (receipt == null || !receipt.success) throw new Error('An operation signed with the key of the passkey: the execution of the user operation failed')
    console.log('An operation signed with the key of the passkey: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)
    // A public node can be a block behind: wait until it has seen this operation before the next.
    await waitForNonceAfter(nodeUrl, account, userOperation.nonce)

    // 5. Another session, on another device with the same passkey: it gives
    //    the same key, which nothing else has kept.
    prfOutput = await experimentalRequestPasskeyPrfOutput({
        rpId: RP_ID,
        credentialId: passkey.id,
        credentials: navigator.credentials,
    })
    const sameKey = ExperimentalLeanSphincsSigner.fromPasskeyPrf(prfOutput, { index: rotated ? 1 : 0 })
    console.log('The passkey gives the same key again:', sameKey.publicKey.root === current.publicKey.root)

    // 6. The key is replaced by the other key of the same passkey.
    const swap = await account.createSwapOwnerMetaTransactions(nodeUrl, other.publicKey, current.publicKey)
    userOperation = await account.createUserOperation(swap, nodeUrl, bundlerUrl)
    sponsored = await paymaster.createPaymasterUserOperation(
        account,
        userOperation,
        bundlerUrl,
        paymasterContext,
        paymasterOverrides,
    )
    userOperation = sponsored.userOperation
    userOperation.signature = account.signUserOperation(userOperation, [sameKey], chainId)
    response = await account.sendUserOperation(userOperation, bundlerUrl)
    receipt = await response.included()
    if (receipt == null || !receipt.success) throw new Error('Replacing the key with another key of the passkey: the execution of the user operation failed')
    console.log('Replacing the key with another key of the passkey: user operation', response.userOperationHash, 'included in', receipt.receipt.transactionHash)

    console.log('Owners :', await account.getOwners(nodeUrl))
})
