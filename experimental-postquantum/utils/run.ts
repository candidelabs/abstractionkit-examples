// EXPERIMENTAL AND UNDER DEVELOPMENT: part of the examples of the experimental post-quantum
// accounts of abstractionkit. Not for production.

const WARNING = [
    '=========================================================================',
    ' EXPERIMENTAL AND UNDER DEVELOPMENT. NOT FOR PRODUCTION.',
    ' The post-quantum account, its signer, the verifier and signer contracts',
    ' on chain, and this example are experimental: none is audited, and all of',
    ' them may change or be removed. Use test keys and test funds only.',
    '=========================================================================',
    '',
].join('\n')

/** Runs an example: says first that it is experimental, and reports what it throws without a stack of the runtime. */
export function run(main: () => Promise<void>): void {
    console.warn(WARNING)
    main().catch((error) => {
        console.error(error instanceof Error ? error.message : error)
        if (error instanceof Error && error.cause != null) console.error('Cause:', error.cause)
        process.exitCode = 1
    })
}
