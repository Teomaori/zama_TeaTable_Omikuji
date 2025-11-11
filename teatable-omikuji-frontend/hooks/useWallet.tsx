'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { BrowserProvider } from 'ethers';
import { useEip6963 } from './useEip6963';
import {
  getWalletState,
  markWalletConnected,
  markWalletDisconnected,
  updateWalletAccounts,
  updateWalletChainId,
} from '@/lib/wallet-storage';
import type { EIP1193Provider } from '@/lib/eip6963-types';

export interface WalletHookState {
  account: string | null;
  chainId: number | null;
  provider: BrowserProvider | null;
  rawProvider: EIP1193Provider | null;
  isConnecting: boolean;
  isConnected: boolean;
  error: string | null;
}

export function useWallet() {
  const { providers, getProviderByUuid } = useEip6963();
  
  const [state, setState] = useState<WalletHookState>({
    account: null,
    chainId: null,
    provider: null,
    rawProvider: null,
    isConnecting: false,
    isConnected: false,
    error: null,
  });

  const listenersAttachedRef = useRef(false);

  /**
   * Attach event listeners to provider
   */
  const attachListeners = useCallback((rawProvider: EIP1193Provider) => {
    if (!rawProvider.on || listenersAttachedRef.current) return;

    // Listen for account changes
    rawProvider.on('accountsChanged', (accounts: unknown) => {
      const accountsArray = accounts as string[];
      if (accountsArray.length === 0) {
        // User disconnected
        disconnect();
      } else {
        // Account switched
        updateWalletAccounts(accountsArray);
        setState((prev) => ({
          ...prev,
          account: accountsArray[0] || null,
        }));
      }
    });

    // Listen for chain changes
    rawProvider.on('chainChanged', (chainIdHex: unknown) => {
      const newChainId = parseInt(chainIdHex as string, 16);
      updateWalletChainId(newChainId);
      
      // Reload page on chain change (recommended by MetaMask)
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    });

    // Listen for disconnect
    rawProvider.on('disconnect', () => {
      disconnect();
    });

    listenersAttachedRef.current = true;
  }, []);

  /**
   * Connect to wallet using eth_requestAccounts (user interaction required)
   */
  const connect = useCallback(async (connectorId?: string) => {
    setState((prev) => ({ ...prev, isConnecting: true, error: null }));

    try {
      let rawProvider: EIP1193Provider | null = null;

      // Try to get provider by connector ID (for reconnection)
      if (connectorId) {
        const providerDetail = getProviderByUuid(connectorId);
        if (providerDetail) {
          rawProvider = providerDetail.provider;
        }
      }

      // If no provider found or no connector ID, try to find any available provider
      if (!rawProvider && providers.length > 0) {
        rawProvider = providers[0].provider;
        connectorId = providers[0].info.uuid;
      }

      // Fallback to window.ethereum
      if (!rawProvider && typeof window !== 'undefined' && (window as any).ethereum) {
        rawProvider = (window as any).ethereum;
        connectorId = 'fallback';
      }

      if (!rawProvider) {
        throw new Error('No Ethereum provider found. Please install MetaMask or another Web3 wallet.');
      }

      // Request accounts (this will trigger wallet popup)
      const accounts = await rawProvider.request({
        method: 'eth_requestAccounts',
        params: [],
      }) as string[];

      if (!accounts || accounts.length === 0) {
        throw new Error('No accounts returned from wallet');
      }

      // Get chain ID
      const chainIdHex = await rawProvider.request({
        method: 'eth_chainId',
        params: [],
      }) as string;
      const chainId = parseInt(chainIdHex, 16);

      // Create ethers provider
      const provider = new BrowserProvider(rawProvider as any);

      // Attach event listeners
      attachListeners(rawProvider);

      // Save to localStorage
      markWalletConnected(connectorId || 'default', accounts, chainId);

      setState({
        account: accounts[0],
        chainId,
        provider,
        rawProvider,
        isConnecting: false,
        isConnected: true,
        error: null,
      });

      return { account: accounts[0], chainId };
    } catch (error: any) {
      console.error('Error connecting to wallet:', error);
      setState((prev) => ({
        ...prev,
        isConnecting: false,
        error: error.message || 'Failed to connect to wallet',
      }));
      throw error;
    }
  }, [providers, getProviderByUuid, attachListeners]);

  /**
   * Silent reconnect using eth_accounts (no user interaction)
   */
  const silentReconnect = useCallback(async () => {
    const walletState = getWalletState();
    
    if (!walletState.connected || !walletState.lastConnectorId) {
      return false;
    }

    try {
      let rawProvider: EIP1193Provider | null = null;

      // Try to get provider by last connector ID
      const providerDetail = getProviderByUuid(walletState.lastConnectorId);
      if (providerDetail) {
        rawProvider = providerDetail.provider;
      }

      // Fallback to window.ethereum
      if (!rawProvider && typeof window !== 'undefined' && (window as any).ethereum) {
        rawProvider = (window as any).ethereum;
      }

      if (!rawProvider) {
        markWalletDisconnected();
        return false;
      }

      // Use eth_accounts for silent reconnect (no popup)
      const accounts = await rawProvider.request({
        method: 'eth_accounts',
        params: [],
      }) as string[];

      if (!accounts || accounts.length === 0) {
        markWalletDisconnected();
        return false;
      }

      // Get chain ID
      const chainIdHex = await rawProvider.request({
        method: 'eth_chainId',
        params: [],
      }) as string;
      const chainId = parseInt(chainIdHex, 16);

      // Create ethers provider
      const provider = new BrowserProvider(rawProvider as any);

      // Attach event listeners
      attachListeners(rawProvider);

      // Update storage
      markWalletConnected(walletState.lastConnectorId, accounts, chainId);

      setState({
        account: accounts[0],
        chainId,
        provider,
        rawProvider,
        isConnecting: false,
        isConnected: true,
        error: null,
      });

      return true;
    } catch (error) {
      console.error('Silent reconnect failed:', error);
      markWalletDisconnected();
      return false;
    }
  }, [getProviderByUuid, attachListeners]);

  /**
   * Disconnect wallet
   */
  const disconnect = useCallback(() => {
    markWalletDisconnected();
    listenersAttachedRef.current = false;
    
    setState({
      account: null,
      chainId: null,
      provider: null,
      rawProvider: null,
      isConnecting: false,
      isConnected: false,
      error: null,
    });
  }, []);

  /**
   * Switch to a different chain
   */
  const switchChain = useCallback(async (targetChainId: number) => {
    if (!state.rawProvider) {
      throw new Error('No provider available');
    }

    try {
      const chainIdHex = `0x${targetChainId.toString(16)}`;
      
      await state.rawProvider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: chainIdHex }],
      });

      updateWalletChainId(targetChainId);
      
      return true;
    } catch (error: any) {
      console.error('Error switching chain:', error);
      
      // If chain not added, could prompt to add it here
      if (error.code === 4902) {
        throw new Error('This network is not available in your wallet. Please add it manually.');
      }
      
      throw error;
    }
  }, [state.rawProvider]);

  /**
   * Attempt silent reconnect on mount
   */
  useEffect(() => {
    if (typeof window !== 'undefined' && providers.length > 0) {
      silentReconnect();
    }
  }, [providers.length, silentReconnect]);

  return {
    ...state,
    connect,
    disconnect,
    switchChain,
    availableProviders: providers,
  };
}


