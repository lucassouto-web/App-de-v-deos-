import type { SocialNetwork } from "../types";

export function NetworkIcon({ network }: { network: SocialNetwork }) {
  return (
    <svg
      className={`icon icon-${network}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {network === "youtube" && (
        <>
          <rect x="1" y="4" width="22" height="16" rx="5" fill="#ed1634" />
          <path d="M10 8l7 4-7 4Z" fill="white" />
        </>
      )}
      {network === "instagram" && (
        <g stroke="white" strokeWidth="2" fill="none">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.5" cy="6.6" r=".5" />
        </g>
      )}
      {network === "tiktok" && (
        <>
          <path
            fill="#40e8e0"
            d="M12 2h3q0 5 5 5v3q-3 0-5-2v8a6 6 0 1 1-7-6v3a3 3 0 1 0 4 3z"
          />
          <path
            fill="white"
            transform="translate(1 .6)"
            d="M12 2h3q0 5 5 5v3q-3 0-5-2v8a6 6 0 1 1-7-6v3a3 3 0 1 0 4 3z"
          />
        </>
      )}
    </svg>
  );
}
