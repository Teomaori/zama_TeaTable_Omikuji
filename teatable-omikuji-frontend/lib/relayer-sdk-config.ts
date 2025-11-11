/**
 * Relayer SDK Configuration
 * Based on FHEVM v0.9 upgrade guide
 */

// SDK CDN URL - MUST use UMD format (.umd.cjs), not ES module format (.js)
// ES module format contains import.meta which cannot be loaded as a regular script
export const SDK_CDN_URL = 'https://cdn.zama.org/relayer-sdk-js/0.3.0-5/relayer-sdk-js.umd.cjs';

// Local fallback URL (for offline or CDN failure scenarios)
export const SDK_LOCAL_URL = '/relayer-sdk-js.umd.cjs';

// WASM files required by the SDK
export const WASM_FILES = {
  tfhe: '/tfhe_bg.wasm',
  kms: '/kms_lib_bg.wasm',
};

/**
 * Load Relayer SDK from CDN or local fallback
 */
export async function loadRelayerSDK(): Promise<boolean> {
  if (typeof window === 'undefined') {
    return false;
  }

  // Check if already loaded
  if ((window as any).relayerSDK) {
    return true;
  }

  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.type = 'text/javascript'; // Must be text/javascript, not module
    script.async = true;
    
    script.onload = () => {
      console.log('[RelayerSDK] Successfully loaded from CDN');
      resolve(true);
    };
    
    script.onerror = () => {
      console.warn('[RelayerSDK] CDN load failed, trying local fallback');
      
      // Try local fallback
      const fallbackScript = document.createElement('script');
      fallbackScript.type = 'text/javascript';
      fallbackScript.src = SDK_LOCAL_URL;
      fallbackScript.async = true;
      
      fallbackScript.onload = () => {
        console.log('[RelayerSDK] Successfully loaded from local fallback');
        resolve(true);
      };
      
      fallbackScript.onerror = () => {
        console.error('[RelayerSDK] Failed to load from both CDN and local fallback');
        resolve(false);
      };
      
      document.head.appendChild(fallbackScript);
    };
    
    script.src = SDK_CDN_URL;
    document.head.appendChild(script);
  });
}

