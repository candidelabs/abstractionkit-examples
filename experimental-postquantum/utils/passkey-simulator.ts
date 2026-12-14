import { createHash, createHmac, randomBytes } from 'node:crypto'

// EXPERIMENTAL AND UNDER DEVELOPMENT: part of the examples of the experimental post-quantum
// accounts of abstractionkit. Not for production.

// A stand-in for `navigator.credentials` with the PRF extension of
// WebAuthn, so that the example runs in node. It does what a client and an
// authenticator with the hmac-secret extension of CTAP2 do together: each
// passkey has a secret of its own, and the PRF of an input is HMAC-SHA-256,
// with that secret, of SHA-256("WebAuthn PRF" || 0x00 || input).
//
// It makes no signature: the PRF flow uses none. In a browser, use
// `window.navigator.credentials`.

interface Passkey {
    id: Uint8Array
    rpId: string
    /** The secret of the PRF extension: of the passkey, and not derived from its key pair. */
    prfSecret: Uint8Array
}

export class PasskeySimulator {
    private readonly passkeys: Passkey[] = []

    /**
     * @param store - secrets of passkeys of an earlier session, by id: what
     * makes this a passkey that is still there the next time, as one on a
     * device, or synchronised between devices, is
     */
    constructor(store: Passkey[] = []) {
        this.passkeys.push(...store)
    }

    async create(options: { publicKey: { rp: { id: string }; extensions?: { prf?: object } } }) {
        const passkey = { id: randomBytes(20), rpId: options.publicKey.rp.id, prfSecret: randomBytes(32) }
        this.passkeys.push(passkey)
        return {
            rawId: passkey.id.buffer.slice(passkey.id.byteOffset, passkey.id.byteOffset + passkey.id.byteLength),
            type: 'public-key',
            getClientExtensionResults: () => (options.publicKey.extensions?.prf == null ? {} : { prf: { enabled: true } }),
        }
    }

    async get(options: {
        publicKey: {
            rpId: string
            allowCredentials?: { id: Uint8Array | ArrayBuffer }[]
            extensions?: { prf?: { eval?: { first: Uint8Array } } }
        }
    }) {
        const { rpId, allowCredentials, extensions } = options.publicKey
        const allowed = allowCredentials?.map(({ id }) => Buffer.from(new Uint8Array(id)).toString('hex'))
        const passkey = this.passkeys.find(
            (candidate) => candidate.rpId === rpId && (allowed == null || allowed.includes(Buffer.from(candidate.id).toString('hex'))),
        )
        if (passkey == null) throw new Error('no passkey for this relying party')

        const input = extensions?.prf?.eval?.first
        return {
            rawId: passkey.id.buffer.slice(passkey.id.byteOffset, passkey.id.byteOffset + passkey.id.byteLength),
            type: 'public-key',
            getClientExtensionResults: () => {
                if (input == null) return {}
                const salt = createHash('sha256').update(Buffer.concat([Buffer.from('WebAuthn PRF'), Buffer.from([0]), input])).digest()
                const output = createHmac('sha256', passkey.prfSecret).update(salt).digest()
                return { prf: { results: { first: output.buffer.slice(output.byteOffset, output.byteOffset + output.byteLength) } } }
            },
        }
    }
}

/** A passkey whose secret follows from a seed: FOR THE EXAMPLE, so that it is the same passkey at every run. */
export function passkeyOfSeed(seed: string, rpId: string): Passkey {
    const hash = (label: string) => createHash('sha256').update(`${label}:${seed}`).digest()
    return { id: hash('id').subarray(0, 20), rpId, prfSecret: hash('prf') }
}
