"use client";

export function PrismLogoIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className}>
      <defs>
        <linearGradient id="prism-face-l" x1="4" y1="6" x2="16" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
        <linearGradient id="prism-face-r" x1="16" y1="4" x2="28" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.45" />
        </linearGradient>
      </defs>
      <ellipse
        cx="16"
        cy="17"
        rx="13"
        ry="5.2"
        transform="rotate(-18 16 17)"
        stroke="rgba(125,211,252,0.45)"
        strokeWidth="1.2"
        strokeDasharray="2.5 2.5"
      />
      <polygon points="16,4 6,24 16,20" fill="url(#prism-face-l)" opacity="0.92" />
      <polygon points="16,4 26,24 16,20" fill="url(#prism-face-r)" opacity="0.88" />
      <polygon points="6,24 16,20 26,24 16,27" fill="rgba(56,189,248,0.28)" />
      <circle cx="16" cy="4" r="1.6" fill="#e0f2fe" />
    </svg>
  );
}

export function GeomagneticShieldIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M12 3.5C7 3.5 3.5 7.3 3.5 12c0 4.7 3.5 8.5 8.5 8.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M12 6.2c3.8 0 6.5 2.5 6.5 5.8s-2.7 5.8-6.5 5.8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="2.2 2"
      />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function SolarFlareIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <circle cx="12" cy="12" r="4.5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M15.8 8.2c2.2-1 3.7.4 2.8 2.6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SolarWindIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M3 8.5h11.5a2.5 2.5 0 1 0-2.5-2.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M3 12.5h15.5a2.5 2.5 0 1 1-2.5 2.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M5 16.5h6.5a2 2 0 1 1-2 2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

export function ImfCompassIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.5" opacity="0.75" />
      <path
        d="M12 4.5v15"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="2 2"
        opacity="0.5"
      />
      <polygon points="12,6.2 14.5,12 12,11 9.5,12" fill="currentColor" />
      <polygon points="12,17.8 14.5,12 12,13 9.5,12" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function MagneticFieldIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <ellipse cx="12" cy="12" rx="8.5" ry="4" stroke="currentColor" strokeWidth="1.5" />
      <ellipse
        cx="12"
        cy="12"
        rx="8.5"
        ry="4"
        transform="rotate(60 12 12)"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity="0.75"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="8.5"
        ry="4"
        transform="rotate(120 12 12)"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity="0.75"
      />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
    </svg>
  );
}

export function PressurePulseIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M14.5 4.5C9 6.5 6.5 9.2 6.5 12s2.5 5.5 8 7.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M18 7c-3.5 1.3-5.2 3-5.2 5s1.7 3.7 5.2 5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.65"
      />
      <circle cx="18" cy="12" r="2.2" fill="currentColor" />
      <path d="M2.5 12h3.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function RadiationParticleIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <circle cx="12" cy="12" r="2.4" fill="currentColor" />
      <path
        d="M12 3.2A8.8 8.8 0 0 1 19.6 7.6M19.6 16.4A8.8 8.8 0 0 1 12 20.8M4.4 16.4A8.8 8.8 0 0 1 4.4 7.6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M12 6.8v2.4M16.5 14.6l-2.1-1.2M7.5 14.6l2.1-1.2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CmeShockIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <circle cx="5.5" cy="12" r="2.6" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M10.5 7.2c3.2 2.2 3.2 7.4 0 9.6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M14.2 4.5c4.6 3.7 4.6 11.3 0 15"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="20" cy="12" r="1.4" fill="currentColor" />
    </svg>
  );
}
