import { fetchAccountNonce } from 'abstractionkit'

// EXPERIMENTAL AND UNDER DEVELOPMENT: part of the examples of the experimental post-quantum
// accounts of abstractionkit. Not for production.

/**
 * Wait until the node has seen an included user operation, by polling the nonce of the account until it moves
 * past `usedNonce`.
 *
 * Public nodes are load-balanced: right after an inclusion, the next request can reach a node that is a block
 * behind. Call this between two user operations of the same account, or the second can be built on a stale
 * nonce and fail with AA25.
 */
export async function waitForNonceAfter(
    nodeUrl: string,
    account: { entrypointAddress: string; accountAddress: string },
    usedNonce: bigint,
): Promise<void> {
    const key = usedNonce >> 64n // a nonce is (key << 64) | sequence
    for (let attempt = 0; attempt < 15; attempt++) {
        try {
            if ((await fetchAccountNonce(nodeUrl, account.entrypointAddress, account.accountAddress, key)) > usedNonce) return
        } catch {
            // a node that lags or fails: ask again
        }
        await new Promise((resolve) => setTimeout(resolve, 2000))
    }
    throw new Error(`The nonce of ${account.accountAddress} did not move past ${usedNonce}.`)
}
