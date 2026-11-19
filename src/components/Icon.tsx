import type { SVGProps } from "react";

export type IconName =
  | "today"
  | "tasks"
  | "focus"
  | "review"
  | "stats"
  | "settings"
  | "plus"
  | "play"
  | "pause"
  | "reset"
  | "skip"
  | "check"
  | "clock"
  | "edit"
  | "trash"
  | "close"
  | "arrowLeft"
  | "arrowRight"
  | "arrowUp"
  | "arrowDown"
  | "tag"
  | "calendar"
  | "note"
  | "bell"
  | "sound"
  | "download"
  | "upload"
  | "sun"
  | "moon"
  | "monitor"
  | "flame"
  | "target"
  | "more"
  | "menu";

const paths: Record<IconName, React.ReactNode> = {
  today: (
    <>
      <rect x="3" y="4.5" width="18" height="16" rx="2" />
      <path d="M7 2.5v4M17 2.5v4M3 9h18M8 13h3M13 13h3M8 17h3" />
    </>
  ),
  tasks: (
    <>
      <path d="M9 6h12M9 12h12M9 18h12" />
      <path d="m3 6 1.3 1.3L6.5 5M3 12l1.3 1.3L6.5 11M3 18l1.3 1.3L6.5 17" />
    </>
  ),
  focus: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M9 2h6M12 5v2M18.5 7.5l-1.4 1.4" />
      <path d="M12 9v4l2.5 1.5" />
    </>
  ),
  review: (
    <>
      <path d="M5 3.5h11l3 3V20.5H5z" />
      <path d="M16 3.5v4h3M8 11h8M8 15h8M8 7h3" />
    </>
  ),
  stats: (
    <>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" />
    </>
  ),
  plus: <path d="M12 4v16M4 12h16" />,
  play: <path d="m8 4 12 8-12 8z" />,
  pause: (
    <>
      <path d="M8 4v16M16 4v16" />
    </>
  ),
  reset: (
    <>
      <path d="M4 4v6h6" />
      <path d="M5.5 16.5a8 8 0 1 0 .1-9.2L4 10" />
    </>
  ),
  skip: (
    <>
      <path d="m5 5 9 7-9 7zM18 5v14" />
    </>
  ),
  check: <path d="m4 12 5 5L20 6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  edit: (
    <>
      <path d="m4 20 4.2-1 10.4-10.4a2 2 0 0 0-2.8-2.8L5.4 16.2z" />
      <path d="m13.5 7.5 3 3" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6" />
    </>
  ),
  close: <path d="m5 5 14 14M19 5 5 19" />,
  arrowLeft: <path d="m15 5-7 7 7 7" />,
  arrowRight: <path d="m9 5 7 7-7 7" />,
  arrowUp: <path d="m6 15 6-6 6 6" />,
  arrowDown: <path d="m6 9 6 6 6-6" />,
  tag: (
    <>
      <path d="M3 11.5V3h8.5L21 12.5 12.5 21z" />
      <circle cx="7.5" cy="7.5" r="1" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 2v5M17 2v5M3 10h18" />
    </>
  ),
  note: (
    <>
      <path d="M5 3h14v18H5zM8 8h8M8 12h8M8 16h5" />
    </>
  ),
  bell: (
    <>
      <path d="M6 9a6 6 0 0 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9Z" />
      <path d="M10 21h4" />
    </>
  ),
  sound: (
    <>
      <path d="M4 10v4h4l5 4V6L8 10z" />
      <path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12M7 10l5 5 5-5M4 19h16" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" />
    </>
  ),
  moon: <path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z" />,
  monitor: (
    <>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </>
  ),
  flame: (
    <path d="M13 2c1 5-3 6-3 10 0 1.5 1 2.5 2 3-.2-2 1-3 2-4 2 2 4 4 4 7a6 6 0 0 1-12 0c0-5 4-8 7-16Z" />
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
};

export function Icon({
  name,
  size = 18,
  ...props
}: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
