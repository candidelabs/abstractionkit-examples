import {
    ExperimentalSafeFalconVerifier as Falcon,
    ExperimentalSafeLeanSphincsVerifier as LeanSphincs,
    ExperimentalSafeWebAuthnMlDsaVerifier as MlDsa,
    ExperimentalSimpleFalconAccount as SimpleFalcon,
    ExperimentalSimpleLeanSphincsAccount as SimpleLeanSphincs,
} from 'abstractionkit'
import { JsonRpcProvider } from 'ethers'

// EXPERIMENTAL AND UNDER DEVELOPMENT: part of the examples of the experimental post-quantum
// accounts of abstractionkit. Not for production.

// The post-quantum contracts are experimental, and deployed on few chains.
// Each has the same address on every chain (CREATE2, by the deterministic
// deployment proxy): the one that abstractionkit expects it at.

/** `VERIFIER()` of the implementation of a simple account. */
const VERIFIER_SELECTOR = '0x08c84e70'

interface Contract {
    name: string
    address: string
}

/** The contracts that the examples of a group need, and the repository whose deployment script deploys them. */
const CONTRACTS = {
    safeLeanSphincs: {
        repository: 'https://github.com/candidelabs/safe-leansphincs-signer',
        contracts: [
            { name: 'leanSPHINCS verifier', address: LeanSphincs.DEFAULT_LEAN_SPHINCS_CONTRACT_VERIFIER },
            { name: 'Safe leanSPHINCS signer factory', address: LeanSphincs.DEFAULT_LEAN_SPHINCS_SIGNER_FACTORY },
            { name: 'Safe leanSPHINCS signer singleton', address: LeanSphincs.DEFAULT_LEAN_SPHINCS_SIGNER_SINGLETON },
            { name: 'Safe leanSPHINCS shared signer', address: LeanSphincs.DEFAULT_LEAN_SPHINCS_SHARED_SIGNER },
        ],
    },
    simpleLeanSphincs: {
        repository: 'https://github.com/candidelabs/simple-leansphincs-account',
        contracts: [
            { name: 'leanSPHINCS simple account factory', address: SimpleLeanSphincs.DEFAULT_FACTORY_ADDRESS },
            { name: 'leanSPHINCS simple account implementation', address: SimpleLeanSphincs.DEFAULT_ACCOUNT_IMPLEMENTATION_ADDRESS },
        ],
    },
    safeFalcon: {
        repository: 'https://github.com/candidelabs/safe-falcon-signer',
        contracts: [
            { name: 'ETHFALCON verifier', address: Falcon.DEFAULT_FALCON_VERIFIER },
            { name: 'Safe Falcon signer factory', address: Falcon.DEFAULT_FALCON_SIGNER_FACTORY },
            { name: 'Safe Falcon signer singleton', address: Falcon.DEFAULT_FALCON_SIGNER_SINGLETON },
            { name: 'Safe Falcon shared signer', address: Falcon.DEFAULT_FALCON_SHARED_SIGNER },
        ],
    },
    simpleFalcon: {
        repository: 'https://github.com/candidelabs/simple-falcon-account',
        contracts: [
            { name: 'Falcon simple account factory', address: SimpleFalcon.DEFAULT_FACTORY_ADDRESS },
            { name: 'Falcon simple account implementation', address: SimpleFalcon.DEFAULT_ACCOUNT_IMPLEMENTATION_ADDRESS },
        ],
    },
    safeWebAuthnMlDsa: {
        repository: 'https://github.com/candidelabs/safe-webauthn-mldsa-signer',
        contracts: [
            { name: 'ML-DSA verifier', address: MlDsa.DEFAULT_WEBAUTHN_ML_DSA_VERIFIER },
            { name: 'Safe WebAuthn ML-DSA signer factory', address: MlDsa.DEFAULT_WEBAUTHN_ML_DSA_SIGNER_FACTORY },
            { name: 'Safe WebAuthn ML-DSA signer singleton', address: MlDsa.DEFAULT_WEBAUTHN_ML_DSA_SIGNER_SINGLETON },
            { name: 'Safe WebAuthn ML-DSA shared signer', address: MlDsa.DEFAULT_WEBAUTHN_ML_DSA_SHARED_SIGNER },
        ],
    },
} satisfies Record<string, { repository: string; contracts: Contract[] }>

export type ContractGroup = keyof typeof CONTRACTS

/**
 * What every example starts with: stops, and says what is missing, if the contracts that it needs are not on
 * the chain.
 */
export async function requireContracts(nodeUrl: string, group: ContractGroup): Promise<void> {
    const provider = new JsonRpcProvider(nodeUrl)
    const { repository, contracts } = CONTRACTS[group]
    const missing: Contract[] = []
    for (const contract of contracts) {
        if ((await provider.getCode(contract.address)) === '0x') missing.push(contract)
        // a simple account calls the verifier that its implementation names: it has to be there as well
        else if (contract.name.endsWith('implementation')) {
            const verifier = `0x${(await provider.call({ to: contract.address, data: VERIFIER_SELECTOR })).slice(-40)}`
            if ((await provider.getCode(verifier)) === '0x') missing.push({ name: 'the verifier that the accounts call', address: verifier })
        }
    }
    if (missing.length > 0) {
        throw new Error(
            `These contracts are not on chain ${(await provider.getNetwork()).chainId}:\n` +
                missing.map((contract) => `  ${contract.name} (${contract.address})`).join('\n') +
                `\nThey are experimental, and deployed on few chains. The deployment script of ${repository} deploys them, at these addresses.`,
        )
    }
}
