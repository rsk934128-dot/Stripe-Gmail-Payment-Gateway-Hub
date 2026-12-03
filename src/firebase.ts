import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  signOut,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';

// Safe singleton Firebase initialization
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

export const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.labels',
  'https://www.googleapis.com/auth/gmail.modify',
];

function buildGoogleProvider(forceConsent: boolean): GoogleAuthProvider {
  const p = new GoogleAuthProvider();
  GMAIL_SCOPES.forEach((scope) => p.addScope(scope));
  p.setCustomParameters({
    prompt: forceConsent ? 'consent' : 'select_account',
  });
  return p;
}

const LEGACY_TOKEN_STORAGE_KEY = 'stripe_hub_google_access_token';
const TOKEN_TTL_MS = 50 * 60 * 1000; // Refresh safety margin before 60m Google OAuth expiry

// Clear any legacy Web Storage OAuth tokens; access tokens are kept strictly in memory.
try {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
    localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
  }
} catch (_e) {}

let cachedAccessToken: string | null = null;
let cachedTokenExpiresAt = 0;
let isSigningIn = false;

const tokenListeners = new Set<(hasToken: boolean) => void>();

export const hasValidAccessToken = (): boolean => {
  return Boolean(cachedAccessToken && Date.now() < cachedTokenExpiresAt);
};

function notifyTokenListeners() {
  const valid = hasValidAccessToken();
  tokenListeners.forEach((cb) => {
    try {
      cb(valid);
    } catch (_e) {}
  });
}

export const subscribeTokenStatus = (listener: (hasToken: boolean) => void): (() => void) => {
  tokenListeners.add(listener);
  listener(hasValidAccessToken());
  return () => {
    tokenListeners.delete(listener);
  };
};

export const clearAccessToken = () => {
  cachedAccessToken = null;
  cachedTokenExpiresAt = 0;
  notifyTokenListeners();
};

export const setAccessToken = (token: string | null) => {
  if (token && token.trim()) {
    cachedAccessToken = token.trim();
    cachedTokenExpiresAt = Date.now() + TOKEN_TTL_MS;
  } else {
    cachedAccessToken = null;
    cachedTokenExpiresAt = 0;
  }
  notifyTokenListeners();
};

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  try {
    return onAuthStateChanged(
      auth,
      async (user: User | null) => {
        try {
          if (user) {
            const activeToken = hasValidAccessToken() ? cachedAccessToken : '';
            if (onAuthSuccess) onAuthSuccess(user, activeToken || '');
          } else {
            clearAccessToken();
            if (onAuthFailure) onAuthFailure();
          }
        } catch (innerErr) {
          console.warn('Auth callback notice:', innerErr);
        }
      },
      (err) => {
        console.warn('onAuthStateChanged error:', err);
        clearAccessToken();
        if (onAuthFailure) onAuthFailure();
      }
    );
  } catch (err) {
    console.warn('Failed to attach Firebase onAuthStateChanged listener:', err);
    if (onAuthFailure) onAuthFailure();
    return () => {};
  }
};

export const isAuthCancellationError = (error: any): boolean => {
  if (!error) return false;
  const code = typeof error === 'object' && error.code ? error.code : '';
  const message = typeof error === 'object' && error.message ? error.message : String(error || '');
  return (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    message.includes('popup-closed-by-user') ||
    message.includes('cancelled-popup-request')
  );
};

export const googleSignIn = async (
  forceConsent: boolean = false
): Promise<{ user: User; accessToken: string } | null> => {
  if (isSigningIn) {
    return null;
  }
  try {
    isSigningIn = true;
    const shouldPromptConsent = forceConsent || Boolean(auth.currentUser);
    const result = await signInWithPopup(auth, buildGoogleProvider(shouldPromptConsent));
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const oauthAccessToken = credential?.accessToken || null;

    if (!oauthAccessToken) {
      clearAccessToken();
      throw new Error(
        'Google সাইন-ইন হয়েছে কিন্তু Gmail অনুমতি টোকেন পাওয়া যায়নি। অনুগ্রহ করে "Allow / অনুমতি দিন" সিলেক্ট করে পুনরায় চেষ্টা করুন।'
      );
    }

    setAccessToken(oauthAccessToken);
    return { user: result.user, accessToken: oauthAccessToken };
  } catch (error: any) {
    if (isAuthCancellationError(error)) {
      return null;
    }

    if (error?.code === 'auth/popup-blocked') {
      console.warn('Google sign-in popup was blocked by browser settings.');
      throw new Error(
        'ব্রাউজার পপ-আপ ব্লক করেছে। অনুগ্রহ করে ব্রাউজার সেটিংসে পপ-আপ অনুমোদন করুন।'
      );
    }

    console.warn('Google Sign-in encountered an issue:', error?.message || error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const logout = async (): Promise<void> => {
  try {
    clearAccessToken();
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
        localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
      }
    } catch (_e) {}
    await signOut(auth);
  } catch (error: any) {
    console.warn('Firebase sign-out notice:', error?.message || error);
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  if (hasValidAccessToken() && cachedAccessToken) {
    return cachedAccessToken;
  }
  if (cachedAccessToken && Date.now() >= cachedTokenExpiresAt) {
    clearAccessToken();
  }
  return null;
};

/**
 * Call ONLY inside a user click handler. Returns an active in-memory Gmail OAuth access token,
 * or opens the Google consent popup to obtain a fresh one.
 */
export const ensureGmailAccessToken = async (): Promise<string> => {
  const existing = await getAccessToken();
  if (existing) return existing;

  const signInRes = await googleSignIn(true);
  if (!signInRes || !signInRes.accessToken) {
    throw new Error('Gmail অনুমোদন সম্পন্ন হয়নি। অনুগ্রহ করে পুনরায় "Gmail দিয়ে সাইন ইন" ক্লিক করুন।');
  }
  return signInRes.accessToken;
};
