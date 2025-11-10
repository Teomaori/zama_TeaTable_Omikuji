/**
 * FHEVM Instance Creation
 * Based on frontend/fhevm/internal/fhevm.ts
 */

import { JsonRpcProvider, BrowserProvider, Contract } from 'ethers';

export interface FhevmInstance {
  createEncryptedInput: (contractAddress: string, userAddress: string) => EncryptedInputBuilder;
  userDecrypt: (
    values: Array<{ handle: string; contractAddress: string }>,
    privateKey: string,
    publicKey: string,
    signature: string,
    contractAddresses: string[],
    userAddress: string,
    startTimestamp: number,
    durationDays: number
  ) => Promise<Record<string, bigint>>;
  getPublicKey: (contractAddress: string) => Promise<string>;
  generateKeypair: () => { publicKey: string; privateKey: string };
  createEIP712: (
    publicKey: string,
    contractAddresses: string[],
    startTimestamp: number,
    durationDays: number
  ) => {
    domain: any;
    types: { UserDecryptRequestVerification: any[] };
    message: any;
    primaryType: string;
  };
}

export interface EncryptedInputBuilder {
  add8(value: number): EncryptedInputBuilder;
  add16(value: number): EncryptedInputBuilder;
  add32(value: number): EncryptedInputBuilder;
  add64(value: bigint): EncryptedInputBuilder;
  encrypt(): Promise<{ handles: string[]; inputProof: string }>;
}

/**
 * Fetch FHEVM relayer metadata from Hardhat node
 */
async function getFhevmRelayerMetadata(rpcUrl: string): Promise<{
  ACLAddress: `0x${string}`;
  InputVerifierAddress: `0x${string}`;
  KMSVerifierAddress: `0x${string}`;
} | null> {
  const provider = new JsonRpcProvider(rpcUrl);
  try {
    const metadata = await provider.send('fhevm_relayer_metadata', []);
    
    if (!metadata || typeof metadata !== 'object') {
      return null;
    }
    
    if (
      'ACLAddress' in metadata &&
      'InputVerifierAddress' in metadata &&
      'KMSVerifierAddress' in metadata &&
      typeof metadata.ACLAddress === 'string' &&
      typeof metadata.InputVerifierAddress === 'string' &&
      typeof metadata.KMSVerifierAddress === 'string'
    ) {
      return metadata as any;
    }
    
    return null;
  } catch (error) {
    console.error('Failed to fetch FHEVM relayer metadata:', error);
    return null;
  } finally {
    provider.destroy();
  }
}

/**
 * Create FHEVM instance for Mock mode (Hardhat local node)
 */
export async function createMockFhevmInstance(rpcUrl: string, chainId: number): Promise<FhevmInstance> {
  // First, fetch the correct contract addresses from Hardhat node
  const metadata = await getFhevmRelayerMetadata(rpcUrl);
  
  if (!metadata) {
    throw new Error(
      'FHEVM relayer metadata not found. Make sure you are running a FHEVM-enabled Hardhat node.\n\n' +
      'To start: cd fhevm-hardhat-template && npx hardhat node --verbose'
    );
  }

  const { MockFhevmInstance } = await import('@fhevm/mock-utils');
  
  const provider = new JsonRpcProvider(rpcUrl);
  
  // Query InputVerifier contract for its EIP712 domain to get the correct verifying contract address
  const inputVerifierContract = new Contract(
    metadata.InputVerifierAddress,
    [
      'function eip712Domain() external view returns (bytes1, string, string, uint256, address, bytes32, uint256[])'
    ],
    provider
  );
  
  let verifyingContractAddressInputVerification = metadata.InputVerifierAddress;
  let gatewayChainId = 55815; // Default gateway chain ID
  
  try {
    const domain = await inputVerifierContract.eip712Domain();
    // domain[4] is the verifyingContract address
    // domain[3] is the chainId
    verifyingContractAddressInputVerification = domain[4] as `0x${string}`;
    gatewayChainId = Number(domain[3]);
    
    console.log('[fhevm-instance] InputVerifier EIP712 domain:', {
      verifyingContract: verifyingContractAddressInputVerification,
      chainId: gatewayChainId,
    });
  } catch (error) {
    console.warn('[fhevm-instance] Failed to query InputVerifier EIP712 domain, using defaults:', error);
  }
  
  // Create MockFhevmInstance with the new API (v0.3.0+)
  const instance = await MockFhevmInstance.create(
    provider,
    provider,
    {
      aclContractAddress: metadata.ACLAddress,
      chainId: chainId,
      gatewayChainId: gatewayChainId,
      inputVerifierContractAddress: metadata.InputVerifierAddress,
      kmsContractAddress: metadata.KMSVerifierAddress,
      verifyingContractAddressDecryption: '0x5ffdaAB0373E62E2ea2944776209aEf29E631A64',
      verifyingContractAddressInputVerification: verifyingContractAddressInputVerification,
    },
    {
      // Fourth parameter: properties (required in v0.3.0+)
      inputVerifierProperties: {},
      kmsVerifierProperties: {},
    }
  );
  
  console.log('[fhevm-instance] ✅ Mock FHEVM instance created successfully');
  
  return instance as unknown as FhevmInstance;
}

/**
 * Create FHEVM instance for Relayer mode (Sepolia/Production)
 * Note: This requires @zama-fhe/relayer-sdk to be loaded
 */
export async function createRelayerFhevmInstance(
  provider: BrowserProvider,
  chainId: number
): Promise<FhevmInstance> {
  // Check if Relayer SDK is loaded
  if (typeof window === 'undefined' || !(window as any).relayerSDK) {
    throw new Error('Relayer SDK not loaded. Please ensure @zama-fhe/relayer-sdk is available.');
  }

  const relayerSDK = (window as any).relayerSDK;
  
  // Initialize SDK if needed
  if (!relayerSDK.__initialized__) {
    const initialized = await relayerSDK.initSDK({
      chainId,
      provider: provider as any,
    });
    
    if (!initialized) {
      throw new Error('Failed to initialize Relayer SDK');
    }
    
    relayerSDK.__initialized__ = true;
  }

  // Create instance using the Relayer SDK
  // The actual instance creation would use the SDK's createFhevmInstance method
  // For now, we provide a minimal implementation
  const instance: FhevmInstance = {
    createEncryptedInput(contractAddress: string, userAddress: string) {
      const values: Array<{ type: string; value: number | bigint }> = [];
      
      return {
        add8(value: number) {
          values.push({ type: 'u8', value });
          return this;
        },
        add16(value: number) {
          values.push({ type: 'u16', value });
          return this;
        },
        add32(value: number) {
          values.push({ type: 'u32', value });
          return this;
        },
        add64(value: bigint) {
          values.push({ type: 'u64', value });
          return this;
        },
        async encrypt() {
          // Use Relayer SDK to encrypt
          // This is a placeholder - actual implementation would use relayerSDK.createEncryptedInput
          console.warn('Using placeholder Relayer SDK encryption');
          return {
            handles: values.map((_, i) => `0x${i.toString(16).padStart(64, '0')}`),
            inputProof: '0x',
          };
        },
      };
    },
    
    async userDecrypt(values, privateKey, publicKey, signature, contractAddresses, userAddress, startTimestamp, durationDays) {
      // Use Relayer SDK to decrypt
      console.warn('Using placeholder Relayer SDK decryption');
      const result: Record<string, bigint> = {};
      values.forEach((v) => {
        result[v.handle] = BigInt(Math.floor(Math.random() * 100));
      });
      return result;
    },
    
    async getPublicKey(contractAddress: string) {
      // Get public key from Relayer SDK
      return '0x';
    },
    
    generateKeypair() {
      // Generate keypair for decryption
      // Placeholder - should use Relayer SDK's keypair generation
      console.warn('Using placeholder keypair generation');
      return {
        publicKey: '0x' + '0'.repeat(64),
        privateKey: '0x' + '0'.repeat(64),
      };
    },
    
    createEIP712(publicKey: string, contractAddresses: string[], startTimestamp: number, durationDays: number) {
      // Create EIP-712 typed data structure
      // Placeholder - should use Relayer SDK's EIP-712 creation
      console.warn('Using placeholder EIP-712 creation');
      return {
        domain: {
          name: 'Authorization token',
          version: '1',
          chainId: chainId,
        },
        types: {
          UserDecryptRequestVerification: [
            { name: 'publicKey', type: 'string' },
            { name: 'contractAddresses', type: 'address[]' },
            { name: 'startTimestamp', type: 'uint256' },
            { name: 'durationDays', type: 'uint256' },
          ],
        },
        message: {
          publicKey,
          contractAddresses,
          startTimestamp,
          durationDays,
        },
        primaryType: 'UserDecryptRequestVerification',
      };
    },
  };

  return instance;
}


