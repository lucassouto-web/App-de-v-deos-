export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="pulsepost-mark-bg"
          x1="4"
          y1="2"
          x2="36"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0e8562" />
          <stop offset="100%" stopColor="#08513b" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#pulsepost-mark-bg)" />
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="38.5"
        rx="10.25"
        stroke="white"
        strokeOpacity="0.16"
        strokeWidth="1.5"
      />
      <path d="M12.5 12.2v15.6L24.2 20l-11.7-7.8Z" fill="white" />
      <path
        d="M26.5 14.8a7.4 7.4 0 0 1 0 10.4"
        stroke="white"
        strokeWidth="2.35"
        strokeLinecap="round"
        strokeOpacity="0.88"
      />
      <path
        d="M29.8 11.8a11.6 11.6 0 0 1 0 16.4"
        stroke="white"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
      <circle cx="30.2" cy="10.2" r="2.6" fill="#ff6b42" />
    </svg>
  );
}

export function PublishNavIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="3.2"
        y="4.5"
        width="17.6"
        height="15"
        rx="3.2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M10.2 9.4 15.2 12l-5 2.6V9.4Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function QueueNavIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 7.8V12l3 2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HistoryNavIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 7h14M5 12h10M5 17h7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="m15.2 16.6 1.8 1.8 3.6-3.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AccountsNavIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M10.4 13.6a4.2 4.2 0 0 0 6 0l2.1-2.1a4.24 4.24 0 0 0-6-6l-1.2 1.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M13.6 10.4a4.2 4.2 0 0 0-6 0l-2.1 2.1a4.24 4.24 0 1 0 6 6l1.2-1.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function UploadVideoIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 15.5V5.5m0 0-3.8 3.8M12 5.5l3.8 3.8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 14.5v2.3A2.7 2.7 0 0 0 7.2 19.5h9.6a2.7 2.7 0 0 0 2.7-2.7v-2.3"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ReplaceVideoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 12a8 8 0 0 1 13.66-5.66L20 8.6M20 4v4.6h-4.6"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 12a8 8 0 0 1-13.66 5.66L4 15.4M4 20v-4.6h4.6"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CheckMarkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3.2 8.4 6.4 11.5 12.8 4.8"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CalendarIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="3.5"
        y="5"
        width="17"
        height="15.5"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M8 3v3.5M16 3v3.5M3.5 10h17"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ShieldCheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.2 5 6v5.7c0 4.5 3 8.5 7 9.8 4-1.3 7-5.3 7-9.8V6l-7-2.8Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="m9 12.2 2 2 4.2-4.3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AlertIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 8v4.5M12 16h.01"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="9"
        y="9"
        width="11"
        height="11"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M15 9V6.5A2.5 2.5 0 0 0 12.5 4h-6A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 6.5 15H9"
        stroke="currentColor"
        strokeWidth="1.9"
      />
    </svg>
  );
}

export function ArrowRightIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12h14m0 0-5.5-5.5M19 12l-5.5 5.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function QueueEmptyArt() {
  return (
    <svg width="68" height="68" viewBox="0 0 68 68" fill="none" aria-hidden="true">
      <rect
        x="6"
        y="12"
        width="56"
        height="44"
        rx="12"
        fill="white"
        stroke="#0d161c"
        strokeOpacity="0.12"
        strokeWidth="1.5"
      />
      <rect x="14" y="21" width="22" height="5" rx="2.5" fill="#0a6b4e" fillOpacity="0.22" />
      <rect x="14" y="31" width="16" height="4" rx="2" fill="#0d161c" fillOpacity="0.1" />
      <rect x="14" y="39" width="20" height="4" rx="2" fill="#0d161c" fillOpacity="0.08" />
      <circle
        cx="47"
        cy="39"
        r="12"
        fill="#f3f7f6"
        stroke="#0a6b4e"
        strokeWidth="1.8"
      />
      <path
        d="M47 33.5V39l3.6 2.2"
        stroke="#0a6b4e"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HistoryEmptyArt() {
  return (
    <svg width="68" height="68" viewBox="0 0 68 68" fill="none" aria-hidden="true">
      <rect
        x="8"
        y="10"
        width="52"
        height="48"
        rx="12"
        fill="white"
        stroke="#0d161c"
        strokeOpacity="0.12"
        strokeWidth="1.5"
      />
      <circle cx="21" cy="24" r="4" fill="#ff0000" fillOpacity="0.18" />
      <rect x="29" y="21.5" width="22" height="5" rx="2.5" fill="#0d161c" fillOpacity="0.11" />
      <circle cx="21" cy="36" r="4" fill="#e1306c" fillOpacity="0.18" />
      <rect x="29" y="33.5" width="17" height="5" rx="2.5" fill="#0d161c" fillOpacity="0.09" />
      <circle cx="21" cy="48" r="4" fill="#0d161c" fillOpacity="0.14" />
      <rect x="29" y="45.5" width="13" height="5" rx="2.5" fill="#0a6b4e" fillOpacity="0.22" />
      <circle cx="52" cy="47" r="7" fill="#0a6b4e" />
      <path
        d="m49 47.2 2 2 4-4.2"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
