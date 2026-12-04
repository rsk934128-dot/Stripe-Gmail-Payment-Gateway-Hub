/**
 * Safely reads a Fetch Response and parses JSON.
 * Prevents cryptic browser errors like:
 *   SyntaxError: Unexpected token '<', "<!doctype "... is not valid JSON
 * whenever a proxy, CDN, auth wall, or SPA fallback returns HTML instead of JSON.
 */
export async function parseJsonResponse<T = any>(res: Response): Promise<T> {
  const rawText = await res.text();
  const trimmed = rawText.trim();

  if (!trimmed) {
    if (!res.ok) {
      throw new Error(`Server returned an empty error response (HTTP ${res.status}).`);
    }
    return {} as T;
  }

  const looksLikeHtml =
    trimmed.startsWith('<') ||
    /^<!doctype\s+html/i.test(trimmed) ||
    /^<html/i.test(trimmed);

  if (looksLikeHtml) {
    if (res.status === 404) {
      throw new Error(
        'API endpoint returned an HTML page (404). Make sure the request targets /api/... on the running server.'
      );
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error(
        `Authentication/proxy page returned HTML instead of JSON (HTTP ${res.status}). Use an active session or local backend URL.`
      );
    }
    throw new Error(
      `Server returned an HTML page instead of JSON (HTTP ${res.status}). Please retry in a moment or refresh the page.`
    );
  }

  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new Error(
      `Invalid JSON response from server (HTTP ${res.status}): ${trimmed.slice(0, 120)}`
    );
  }
}
