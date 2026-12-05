import { parseJsonResponse } from './safeFetchJson';

const SESSION_KEY_STORAGE_ID = 'custom_gateway_session_key';
let inFlightMintPromise: Promise<string> | null = null;

export function getStoredGatewaySessionKey(): string {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return (window.sessionStorage.getItem(SESSION_KEY_STORAGE_ID) || '').trim();
    }
  } catch {
    // ignore storage access issues in restricted iframes
  }
  return '';
}

export function storeGatewaySessionKey(key: string): void {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (key.trim()) {
        window.sessionStorage.setItem(SESSION_KEY_STORAGE_ID, key.trim());
      } else {
        window.sessionStorage.removeItem(SESSION_KEY_STORAGE_ID);
      }
    }
  } catch {
    // ignore storage access issues
  }
}

export async function mintGatewaySessionKey(
  setActiveApiKey: (key: string) => void,
  name = 'Console Live Session',
  mode: 'live' | 'test' = 'live'
): Promise<string> {
  if (inFlightMintPromise) {
    return inFlightMintPromise;
  }

  inFlightMintPromise = (async () => {
    const res = await fetch('/api/custom-gateway/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, mode }),
    });
    const data = await parseJsonResponse(res);
    if (!res.ok || !data?.apiKey) {
      throw new Error(data?.error || 'Unable to provision Custom Gateway session key.');
    }
    const minted = String(data.apiKey).trim();
    storeGatewaySessionKey(minted);
    setActiveApiKey(minted);
    return minted;
  })();

  try {
    return await inFlightMintPromise;
  } finally {
    inFlightMintPromise = null;
  }
}

/**
 * Executes a gateway API fetch using activeApiKey.
 * Sends both `x-gateway-api-key` and `Authorization: Bearer` headers so upstream proxies
 * that intercept or strip `Authorization` still pass `x-gateway-api-key` cleanly.
 * If activeApiKey is missing or the backend returns 401 (e.g. after a server restart or key rotation),
 * it automatically provisions a fresh session key and retries the request once.
 */
export async function fetchWithGatewayAuth(
  url: string,
  activeApiKey: string,
  setActiveApiKey: (key: string) => void,
  init: RequestInit = {}
): Promise<Response> {
  let token = activeApiKey.trim() || getStoredGatewaySessionKey();
  if (!token) {
    token = await mintGatewaySessionKey(setActiveApiKey);
  }

  const buildHeaders = (bearer: string): Headers => {
    const headers = new Headers(init.headers || {});
    headers.set('Authorization', `Bearer ${bearer}`);
    headers.set('x-gateway-api-key', bearer);
    return headers;
  };

  let res = await fetch(url, {
    ...init,
    headers: buildHeaders(token),
  });

  if (res.status === 401) {
    storeGatewaySessionKey('');
    const freshToken = await mintGatewaySessionKey(setActiveApiKey);
    res = await fetch(url, {
      ...init,
      headers: buildHeaders(freshToken),
    });
  }

  return res;
}
