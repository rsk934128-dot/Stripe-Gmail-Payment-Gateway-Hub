import { parseJsonResponse } from './safeFetchJson';

let inFlightMintPromise: Promise<string> | null = null;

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
    setActiveApiKey(data.apiKey);
    return String(data.apiKey);
  })();

  try {
    return await inFlightMintPromise;
  } finally {
    inFlightMintPromise = null;
  }
}

/**
 * Executes a gateway API fetch using activeApiKey.
 * If activeApiKey is missing or the backend returns 401 (e.g. after a server restart or key rotation),
 * it automatically provisions a fresh session key and retries the request once.
 */
export async function fetchWithGatewayAuth(
  url: string,
  activeApiKey: string,
  setActiveApiKey: (key: string) => void,
  init: RequestInit = {}
): Promise<Response> {
  let token = activeApiKey.trim();
  if (!token) {
    token = await mintGatewaySessionKey(setActiveApiKey);
  }

  const buildHeaders = (bearer: string): Headers => {
    const headers = new Headers(init.headers || {});
    headers.set('Authorization', `Bearer ${bearer}`);
    return headers;
  };

  let res = await fetch(url, {
    ...init,
    headers: buildHeaders(token),
  });

  if (res.status === 401) {
    const freshToken = await mintGatewaySessionKey(setActiveApiKey);
    res = await fetch(url, {
      ...init,
      headers: buildHeaders(freshToken),
    });
  }

  return res;
}
