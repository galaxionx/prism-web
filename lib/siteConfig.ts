const DEFAULT_SITE_URL = "https://prism.space";
const DEFAULT_API_BASE = "http://localhost:8000";
const DEFAULT_CONTACT_EMAIL = "security@prism.space";

function sanitizeHttpUrl(raw: string | undefined, fallback: string): URL {
  if (raw) {
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed;
      }
    } catch {
      // Fall back to default on malformed environment values
    }
  }
  return new URL(fallback);
}

const siteUrlObj = sanitizeHttpUrl(
  process.env.NEXT_PUBLIC_SITE_URL,
  DEFAULT_SITE_URL
);
const apiUrlObj = sanitizeHttpUrl(
  process.env.NEXT_PUBLIC_API_BASE,
  DEFAULT_API_BASE
);

export const SITE_URL = siteUrlObj.origin;
export const API_BASE = apiUrlObj.href.replace(/\/+$/, "");
export const API_ORIGIN = apiUrlObj.origin;
export const CONTACT_EMAIL = (
  process.env.NEXT_PUBLIC_CONTACT_EMAIL || DEFAULT_CONTACT_EMAIL
).trim();

export const SITE_NAME = "PRISM";
export const SITE_TITLE =
  "PRISM | Predictive Risk & Intelligence for Space Monitoring";
export const SITE_DESCRIPTION =
  "Real-time geomagnetic storm forecasting via Temporal Convolutional Networks and SDO multi-spectral solar flare intelligence across the Sun to L1 to Earth corridor.";
export const LAST_POLICY_UPDATE = "November 26, 2026";
