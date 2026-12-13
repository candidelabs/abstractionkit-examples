import { createHash } from 'node:crypto'

import { ml_dsa44 } from '@noble/post-quantum/ml-dsa'
import { ExperimentalSafeWebAuthnMlDsaVerifier, type ExperimentalWebAuthnMlDsaKeySigner } from 'abstractionkit'

// EXPERIMENTAL AND UNDER DEVELOPMENT: part of the examples of the experimental post-quantum
// accounts of abstractionkit. Not for production.

// A stand-in for a WebAuthn authenticator whose credential is of the
// ML-DSA-44 algorithm (COSE -48), so that the example runs in node: few
// authenticators make such credentials yet.
//
// In a browser, the public key is the one of the credential that
// `navigator.credentials.create` returns (with
// `pubKeyCredParams: [{ type: 'public-key', alg: -48 }]`), and `signChallenge`
// calls `navigator.credentials.get`.
//
// What it signs is what the contracts verify, which is PRESUMED of a real
// authenticator and not tested against one: the "pure" ML-DSA signature,
// with the empty context, of `authenticatorData || SHA-256(clientDataJSON)`.

const sha256 = (value: string | Uint8Array) => createHash('sha256').update(value).digest()

export function mlDsaAuthenticator(seed: string, rpId = 'example.com'): ExperimentalWebAuthnMlDsaKeySigner {
    const { publicKey, secretKey } = ml_dsa44.keygen(Buffer.from(seed.slice(2), 'hex'))
    // what a client adds to the client data, after its type and its challenge
    const clientDataFields = `"origin":"https://${rpId}","crossOrigin":false`
    return {
        // the 1312 bytes of the credential's key, expanded as the verifier reads it
        publicKey: ExperimentalSafeWebAuthnMlDsaVerifier.expandPublicKey(publicKey),
        signChallenge: (challenge) => {
            // the hash of the relying party, the flags (user present and user verified) and the counter
            const authenticatorData = Buffer.concat([sha256(rpId), Buffer.from([0x05]), Buffer.from([0, 0, 0, 1])])
            const base64Challenge = Buffer.from(challenge.slice(2), 'hex').toString('base64url')
            const clientDataJSON = `{"type":"webauthn.get","challenge":"${base64Challenge}",${clientDataFields}}`
            const message = Buffer.concat([authenticatorData, sha256(clientDataJSON)])
            return {
                authenticatorData: `0x${authenticatorData.toString('hex')}`,
                clientDataFields,
                signature: `0x${Buffer.from(ml_dsa44.sign(secretKey, message)).toString('hex')}`,
            }
        },
    }
}
