import type { SocialNetwork } from "../types";

type IconSize = "xs" | "sm" | "md" | "lg";

const TIKTOK_NOTE_PATH =
  "M12.1 3.2H14.9A4.2 4.2 0 0 0 19.1 7.4V10.2A7 7 0 0 1 14.9 8.8V15.2A5.1 5.1 0 1 1 9.8 10.1V12.9A2.3 2.3 0 1 0 12.1 15.2Z";

export function NetworkIcon({
  network,
  size = "md",
}: {
  network: SocialNetwork;
  size?: IconSize;
}) {
  return (
    <span
      className={`net-icon net-icon-${network} net-icon-${size}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none">
        {network === "youtube" && (
          <>
            <path
              fill="#FF0000"
              d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.94 2C5.12 20 12 20 12 20s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58Z"
            />
            <path fill="#FFFFFF" d="M9.75 15.02V8.98L15.4 12l-5.65 3.02Z" />
          </>
        )}
        {network === "instagram" && (
          <>
            <rect
              x="3.6"
              y="3.6"
              width="16.8"
              height="16.8"
              rx="4.8"
              stroke="#FFFFFF"
              strokeWidth="2.05"
            />
            <circle
              cx="12"
              cy="12"
              r="4.05"
              stroke="#FFFFFF"
              strokeWidth="2.05"
            />
            <circle cx="17.25" cy="6.75" r="1.2" fill="#FFFFFF" />
          </>
        )}
        {network === "tiktok" && (
          <>
            <path
              fill="#25F4EE"
              transform="translate(-0.75 -0.6)"
              d={TIKTOK_NOTE_PATH}
            />
            <path
              fill="#FE2C55"
              transform="translate(0.75 0.6)"
              d={TIKTOK_NOTE_PATH}
            />
            <path fill="#FFFFFF" d={TIKTOK_NOTE_PATH} />
          </>
        )}
      </svg>
    </span>
  );
}
