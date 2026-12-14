import type { TransactionReceipt, TransactionRequest, Wallet } from 'ethers'

// EXPERIMENTAL AND UNDER DEVELOPMENT: part of the examples of the experimental post-quantum
// accounts of abstractionkit. Not for production.

/**
 * Sends a transaction of the account of PRIVATE_KEY, and waits for it to be included: by asking for its receipt,
 * which works on a local chain that mines at once as on a public one.
 */
export async function sendTransaction(wallet: Wallet, request: TransactionRequest): Promise<TransactionReceipt> {
    const { hash } = await wallet.sendTransaction(request)
    for (let attempt = 0; attempt < 150; attempt++) {
        const receipt = await wallet.provider?.getTransactionReceipt(hash)
        if (receipt != null) {
            if (receipt.status !== 1) throw new Error(`The transaction ${hash} reverted.`)
            return receipt
        }
        await new Promise((resolve) => setTimeout(resolve, 2000))
    }
    throw new Error(`The transaction ${hash} was not included.`)
}
