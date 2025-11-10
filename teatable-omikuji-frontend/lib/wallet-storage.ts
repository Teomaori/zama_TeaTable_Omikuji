/**
 * Wallet Persistence Storage
 * 
 * Manages localStorage-based persistence for wallet connection state.
 * Keys follow the pattern defined in Cursor Rules:
 * - wallet.lastConnectorId
 * - wallet.lastAccounts
 * - wallet.lastChainId
 * - wallet.connected
 */

const STORAGE_KEYS = {
  CONNECTED: 'wallet.connected',
  LAST_CONNECTOR_ID: 'wallet.lastConnectorId',
  LAST_ACCOUNTS: 'wallet.lastAccounts',
  LAST_CHAIN_ID: 'wallet.lastChainId',
} as const;

export interface WalletState {
  connected: boolean;
  lastConnectorId: string | null;
  lastAccounts: string[];
  lastChainId: number | null;
}

/**
 * Check if we're in a browser environment
 */
function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/**
 * Get wallet state from localStorage
 */
export function getWalletState(): WalletState {
  if (!isBrowser()) {
    return {
      connected: false,
      lastConnectorId: null,
      lastAccounts: [],
      lastChainId: null,
    };
  }

  try {
    return {
      connected: localStorage.getItem(STORAGE_KEYS.CONNECTED) === 'true',
      lastConnectorId: localStorage.getItem(STORAGE_KEYS.LAST_CONNECTOR_ID),
      lastAccounts: JSON.parse(localStorage.getItem(STORAGE_KEYS.LAST_ACCOUNTS) || '[]'),
      lastChainId: parseInt(localStorage.getItem(STORAGE_KEYS.LAST_CHAIN_ID) || '0') || null,
    };
  } catch (error) {
    console.error('Error reading wallet state from localStorage:', error);
    return {
      connected: false,
      lastConnectorId: null,
      lastAccounts: [],
      lastChainId: null,
    };
  }
}

/**
 * Save wallet state to localStorage
 */
export function setWalletState(state: Partial<WalletState>): void {
  if (!isBrowser()) return;

  try {
    const currentState = getWalletState();
    const newState = { ...currentState, ...state };

    localStorage.setItem(STORAGE_KEYS.CONNECTED, String(newState.connected));
    
    if (newState.lastConnectorId) {
      localStorage.setItem(STORAGE_KEYS.LAST_CONNECTOR_ID, newState.lastConnectorId);
    }
    
    localStorage.setItem(STORAGE_KEYS.LAST_ACCOUNTS, JSON.stringify(newState.lastAccounts));
    
    if (newState.lastChainId) {
      localStorage.setItem(STORAGE_KEYS.LAST_CHAIN_ID, String(newState.lastChainId));
    }
  } catch (error) {
    console.error('Error saving wallet state to localStorage:', error);
  }
}

/**
 * Clear wallet state from localStorage
 */
export function clearWalletState(): void {
  if (!isBrowser()) return;

  try {
    Object.values(STORAGE_KEYS).forEach((key) => {
      localStorage.removeItem(key);
    });
  } catch (error) {
    console.error('Error clearing wallet state from localStorage:', error);
  }
}

/**
 * Update only accounts in wallet state
 */
export function updateWalletAccounts(accounts: string[]): void {
  setWalletState({ lastAccounts: accounts });
}

/**
 * Update only chain ID in wallet state
 */
export function updateWalletChainId(chainId: number): void {
  setWalletState({ lastChainId: chainId });
}

/**
 * Mark wallet as connected
 */
export function markWalletConnected(connectorId: string, accounts: string[], chainId: number): void {
  setWalletState({
    connected: true,
    lastConnectorId: connectorId,
    lastAccounts: accounts,
    lastChainId: chainId,
  });
}

/**
 * Mark wallet as disconnected
 */
export function markWalletDisconnected(): void {
  clearWalletState();
}


