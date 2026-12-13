import * as dotenv from 'dotenv'

// EXPERIMENTAL AND UNDER DEVELOPMENT: part of the examples of the experimental post-quantum
// accounts of abstractionkit. Not for production.

dotenv.config()

// Ethereum Sepolia: the chain that the post-quantum contracts were first deployed on.
// Public endpoints, no signup required.
const DEFAULTS: Record<string, string> = {
    CHAIN_ID: '11155111',
    NODE_URL: 'https://ethereum-sepolia-rpc.publicnode.com',
    BUNDLER_URL: 'https://api.candide.dev/public/v3/11155111',
    PAYMASTER_URL: 'https://api.candide.dev/public/v3/11155111',
    // The second chain of the multi-chain example: Optimism Sepolia.
    CHAIN_ID2: '11155420',
    NODE_URL2: 'https://sepolia.optimism.io',
    BUNDLER_URL2: 'https://api.candide.dev/public/v3/11155420',
    PAYMASTER_URL2: 'https://api.candide.dev/public/v3/11155420',
}

function requireEnv(key: string): string {
    const value = process.env[key] || DEFAULTS[key]
    if (!value) {
        throw new Error(`Missing environment variable: ${key}. Add it to .env (see .env.example).`)
    }
    return value
}

export interface Env {
    chainId: bigint
    nodeUrl: string
    bundlerUrl: string
    /** The paymaster that sponsors the user operations of the examples. */
    paymasterUrl: string
    /** A gas policy of the paymaster, when it needs one. */
    sponsorshipPolicyId?: string
    /** The secret seed of the post-quantum keys of the examples: 32 bytes of hex (POST_QUANTUM_SEED). */
    postQuantumSeed: string
}

/** POST_QUANTUM_SEED: 32 bytes of hex. */
function requireSeed(): string {
    const value = requireEnv('POST_QUANTUM_SEED')
    const seed = value.startsWith('0x') ? value : `0x${value}`
    if (!/^0x[0-9a-fA-F]{64}$/.test(seed)) {
        throw new Error('POST_QUANTUM_SEED in .env must be 32 bytes of hex (for example: openssl rand -hex 32).')
    }
    return seed
}

export function loadEnv(): Env {
    return {
        chainId: BigInt(requireEnv('CHAIN_ID')),
        nodeUrl: requireEnv('NODE_URL'),
        bundlerUrl: requireEnv('BUNDLER_URL'),
        paymasterUrl: requireEnv('PAYMASTER_URL'),
        sponsorshipPolicyId: process.env.SPONSORSHIP_POLICY_ID || undefined,
        // FOR EXAMPLES: a real application gets the seed of a key from a secure source, not from a file
        postQuantumSeed: requireSeed(),
    }
}

export interface SecondChain {
    chainId: bigint
    nodeUrl: string
    bundlerUrl: string
    paymasterUrl: string
    /** A gas policy of the paymaster of the second chain: SPONSORSHIP_POLICY_ID2, or that of the first chain. */
    sponsorshipPolicyId?: string
}

/** The second chain of the multi-chain example (04): CHAIN_ID2, NODE_URL2, BUNDLER_URL2, PAYMASTER_URL2. */
export function loadSecondChain(): SecondChain {
    return {
        chainId: BigInt(requireEnv('CHAIN_ID2')),
        nodeUrl: requireEnv('NODE_URL2'),
        bundlerUrl: requireEnv('BUNDLER_URL2'),
        paymasterUrl: requireEnv('PAYMASTER_URL2'),
        sponsorshipPolicyId: process.env.SPONSORSHIP_POLICY_ID2 || process.env.SPONSORSHIP_POLICY_ID || undefined,
    }
}

/**
 * The private key of an account with some ETH of the chain, for the one example that sends a transaction
 * of its own (the public key contract of an ML-DSA key).
 */
export function requirePrivateKey(): string {
    const key = requireEnv('PRIVATE_KEY')
    return key.startsWith('0x') ? key : `0x${key}`
}
