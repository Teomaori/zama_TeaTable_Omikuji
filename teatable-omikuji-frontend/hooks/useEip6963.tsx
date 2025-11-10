'use client';

import { useState, useEffect, useCallback } from 'react';
import type { EIP6963ProviderDetail, EIP6963AnnounceProviderEvent } from '@/lib/eip6963-types';

/**
 * Hook to discover and manage EIP-6963 compliant wallet providers
 * Supports multiple wallet detection (MetaMask, Coinbase Wallet, etc.)
 */
export function useEip6963() {
  const [providers, setProviders] = useState<Map<string, EIP6963ProviderDetail>>(new Map());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleAnnouncement = (event: EIP6963AnnounceProviderEvent) => {
      setProviders((prev) => {
        const updated = new Map(prev);
        updated.set(event.detail.info.uuid, event.detail);
        return updated;
      });
    };

    // Listen for provider announcements
    window.addEventListener('eip6963:announceProvider', handleAnnouncement as EventListener);

    // Request providers to announce themselves
    window.dispatchEvent(new Event('eip6963:requestProvider'));

    return () => {
      window.removeEventListener('eip6963:announceProvider', handleAnnouncement as EventListener);
    };
  }, []);

  const getProviderByUuid = useCallback(
    (uuid: string): EIP6963ProviderDetail | undefined => {
      return providers.get(uuid);
    },
    [providers]
  );

  const getProviderByRdns = useCallback(
    (rdns: string): EIP6963ProviderDetail | undefined => {
      return Array.from(providers.values()).find((p) => p.info.rdns === rdns);
    },
    [providers]
  );

  return {
    providers: Array.from(providers.values()),
    getProviderByUuid,
    getProviderByRdns,
  };
}


