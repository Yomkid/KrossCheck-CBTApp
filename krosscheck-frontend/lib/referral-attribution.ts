// lib/referral-attribution.ts
// Mirrors how auth_token is handled: plain localStorage, read on the client only.

const REFERRAL_CODE_KEY = 'kc_referral_code'
const REFERRAL_EXPIRES_KEY = 'kc_referral_expires_at'
const REFERRAL_WINDOW_DAYS = 30

/**
 * Call this once on app mount (see components/ReferralCapture.tsx).
 * Reads ?ref= from the current URL and stores it for 30 days.
 * Skips entirely if the user is already logged in — nothing to attribute.
 * Does not overwrite an existing, still-valid stored code (earliest referral wins).
 */
export function captureReferralCode(): void {
  if (typeof window === 'undefined') return

  const params = new URLSearchParams(window.location.search)
  const ref = params.get('ref')
  if (!ref) return

  if (localStorage.getItem('auth_token')) return

  const existingCode = localStorage.getItem(REFERRAL_CODE_KEY)
  const existingExpiry = localStorage.getItem(REFERRAL_EXPIRES_KEY)
  const stillValid = existingExpiry && Number(existingExpiry) > Date.now()
  if (existingCode && stillValid) return

  const expiresAt = Date.now() + REFERRAL_WINDOW_DAYS * 24 * 60 * 60 * 1000
  localStorage.setItem(REFERRAL_CODE_KEY, ref)
  localStorage.setItem(REFERRAL_EXPIRES_KEY, String(expiresAt))
}

export function getStoredReferralCode(): string | undefined {
  if (typeof window === 'undefined') return undefined

  const code = localStorage.getItem(REFERRAL_CODE_KEY)
  const expiresAt = localStorage.getItem(REFERRAL_EXPIRES_KEY)
  if (!code || !expiresAt) return undefined
  if (Number(expiresAt) < Date.now()) return undefined

  return code
}

/** Call after a successful signup so a later, unrelated signup on the same device isn't attributed. */
export function clearStoredReferralCode(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(REFERRAL_CODE_KEY)
  localStorage.removeItem(REFERRAL_EXPIRES_KEY)
}