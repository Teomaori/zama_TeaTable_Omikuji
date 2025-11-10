'use client';

import { useState, useEffect, useCallback } from 'react';
import { BrowserProvider } from 'ethers';
import { FhevmInstance, createMockFhevmInstance, createRelayerFhevmInstance } from '@/lib/fhevm-instance';
import { loadRelayerSDK } from '@/lib/relayer-sdk-config';

export function useFhevm(provider: BrowserProvider | null, chainId: number | null) {
  const [fhevm, setFhevm] = useState<FhevmInstance | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMockMode, setIsMockMode] = useState(false);

  const initializeFhevm = useCallback(async () => {
    if (!provider || !chainId) {
      setIsReady(false);
      setFhevm(null);
      return;
    }

    try {
      setError(null);

      // Determine if we're in mock mode (localhost/hardhat)
      const mockMode = chainId === 31337;
      setIsMockMode(mockMode);

      if (mockMode) {
        // Create Mock FHEVM instance
        console.log('[useFhevm] Initializing Mock mode for chainId:', chainId);
        const instance = await createMockFhevmInstance('http://localhost:8545', chainId);
        setFhevm(instance);
        setIsReady(true);
      } else {
        // Load Relayer SDK first for production/testnet
        console.log('[useFhevm] Loading Relayer SDK for chainId:', chainId);
        const sdkLoaded = await loadRelayerSDK();
        
        if (!sdkLoaded) {
          throw new Error('Failed to load Relayer SDK');
        }
        
        // Create Relayer FHEVM instance for Sepolia/Production
        console.log('[useFhevm] Creating Relayer FHEVM instance');
        const instance = await createRelayerFhevmInstance(provider, chainId);
        setFhevm(instance);
        setIsReady(true);
      }
    } catch (err: any) {
      console.error('[useFhevm] Error initializing FHEVM:', err);
      setError(err.message || 'Failed to initialize FHEVM');
      setIsReady(false);
      setFhevm(null);
    }
  }, [provider, chainId]);

  useEffect(() => {
    initializeFhevm();
  }, [initializeFhevm]);

  return {
    fhevm,
    isReady,
    error,
    isMockMode,
  };
}

