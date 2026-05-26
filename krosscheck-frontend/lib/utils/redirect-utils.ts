// lib/utils/redirect-utils.ts

// Use the SAME key that your login page expects
const REDIRECT_KEY = 'redirectUrl';

/**
 * Save the current page URL before redirecting to login.
 */
export function saveRedirectUrl(url?: string) {
  const targetUrl = url || window.location.pathname + window.location.search;
  const excludedPaths = ['/login', '/register', '/signup', '/auth', '/forgot-password'];
  const shouldSave = !excludedPaths.some(path => targetUrl.startsWith(path));
  
  if (shouldSave) {
    sessionStorage.setItem(REDIRECT_KEY, targetUrl);
  }
}

/**
 * Get the saved redirect URL and clear it.
 */
export function getAndClearRedirectUrl(): string | null {
  const url = sessionStorage.getItem(REDIRECT_KEY);
  if (url) {
    sessionStorage.removeItem(REDIRECT_KEY);
    return url;
  }
  return null;
}