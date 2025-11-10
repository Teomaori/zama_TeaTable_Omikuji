/**
 * FHEVM Decryption Signature Storage
 * 
 * Manages localStorage-based persistence for FHEVM decryption signatures.
 * Signatures are bound to specific accounts: fhevm.decryptionSignature.<account>
 */

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/**
 * Get the storage key for a specific account
 */
function getStorageKey(account: string): string {
  return `fhevm.decryptionSignature.${account.toLowerCase()}`;
}

/**
 * Get decryption signature for an account
 */
export function getDecryptionSignature(account: string): string | null {
  if (!isBrowser()) return null;

  try {
    return localStorage.getItem(getStorageKey(account));
  } catch (error) {
    console.error('Error reading decryption signature:', error);
    return null;
  }
}

/**
 * Save decryption signature for an account
 */
export function setDecryptionSignature(account: string, signature: string): void {
  if (!isBrowser()) return;

  try {
    localStorage.setItem(getStorageKey(account), signature);
  } catch (error) {
    console.error('Error saving decryption signature:', error);
  }
}

/**
 * Clear decryption signature for an account
 */
export function clearDecryptionSignature(account: string): void {
  if (!isBrowser()) return;

  try {
    localStorage.removeItem(getStorageKey(account));
  } catch (error) {
    console.error('Error clearing decryption signature:', error);
  }
}

/**
 * Clear all decryption signatures
 */
export function clearAllDecryptionSignatures(): void {
  if (!isBrowser()) return;

  try {
    const keys = Object.keys(localStorage);
    keys.forEach((key) => {
      if (key.startsWith('fhevm.decryptionSignature.')) {
        localStorage.removeItem(key);
      }
    });
  } catch (error) {
    console.error('Error clearing all decryption signatures:', error);
  }
}


