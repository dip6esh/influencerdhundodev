/**
 * Central cookie / analytics consent handling.
 *
 * Rules this module enforces:
 *  - Analytics is OFF by default. It runs only after an explicit "accepted".
 *  - "Decline" (stored as "essential") and "no choice yet" both mean no analytics.
 *  - The choice can be changed at any time (see openCookieSettings).
 *  - Each choice is logged with a timestamp so consent can be demonstrated.
 */

export const COOKIE_CONSENT_KEY = "dhundo_cookie_consent";
const CONSENT_LOG_KEY = "dhundo_cookie_consent_log";
const CONSENT_VERSION = "2026-11-v1";
export const OPEN_COOKIE_SETTINGS_EVENT = "dhundo:open-cookie-settings";

// Identifiers used only by analytics; cleared when consent is withdrawn.
const ANALYTICS_STORAGE_KEYS = ["cc_session_id_v1", "cc_geo_cache_v1"];

export type ConsentChoice = "accepted" | "essential";

export function getConsent(): ConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const v = localStorage.getItem(COOKIE_CONSENT_KEY);
    return v === "accepted" || v === "essential" ? v : null;
  } catch {
    return null;
  }
}

/** True only after the visitor explicitly accepted analytics. */
export function hasAnalyticsConsent(): boolean {
  return getConsent() === "accepted";
}

export function setConsent(choice: ConsentChoice) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, choice);
    localStorage.setItem(
      CONSENT_LOG_KEY,
      JSON.stringify({
        choice,
        at: new Date().toISOString(),
        version: CONSENT_VERSION,
      }),
    );
  } catch {
    // Ignore storage access errors
  }

  if (choice !== "accepted") clearAnalyticsData();
}

/** Remove analytics identifiers (called on decline / withdrawal). */
export function clearAnalyticsData() {
  try {
    for (const key of ANALYTICS_STORAGE_KEYS) sessionStorage.removeItem(key);
  } catch {
    // Ignore storage access errors
  }
}

/** Re-open the cookie banner so the visitor can change their choice. */
export function openCookieSettings() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT));
}
