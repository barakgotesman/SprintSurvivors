import type { ReactNode } from 'react';

/** Ink used for the thin outline on every icon. */
const INK = '#12173D';

/** The drawn icons for the passives: the setup around the computer. */
export const PASSIVE_SHAPES: Record<string, () => ReactNode> = {
  keyboard: () => (
    <>
      <rect
        x="4"
        y="16"
        width="56"
        height="34"
        rx="7"
        fill="#35407A"
        stroke={INK}
        strokeWidth="1.5"
      />
      <g fill="#EEF2FF">
        <rect x="9" y="21" width="8" height="7" rx="2" />
        <rect x="19" y="21" width="8" height="7" rx="2" />
        <rect x="29" y="21" width="8" height="7" rx="2" />
        <rect x="39" y="21" width="8" height="7" rx="2" />
        <rect x="49" y="21" width="6" height="7" rx="2" />
        <rect x="9" y="30" width="8" height="7" rx="2" />
        <rect x="19" y="30" width="8" height="7" rx="2" />
        <rect x="39" y="30" width="8" height="7" rx="2" />
        <rect x="49" y="30" width="6" height="7" rx="2" />
        <rect x="14" y="39" width="36" height="7" rx="3" />
      </g>
      <rect x="29" y="30" width="8" height="7" rx="2" fill="#38E1FF" />
    </>
  ),
  cleanCode: () => (
    <>
      <rect
        x="6"
        y="10"
        width="52"
        height="44"
        rx="8"
        fill="#2A3468"
        stroke={INK}
        strokeWidth="1.5"
      />
      <path
        d="M26 20c-5 0-5 3-5 7s-2 5-5 5c3 0 5 1 5 5s0 7 5 7"
        fill="none"
        stroke="#7AF0FF"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M38 20c5 0 5 3 5 7s2 5 5 5c-3 0-5 1-5 5s0 7-5 7"
        fill="none"
        stroke="#7AF0FF"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="2.5" fill="#FFE27A" />
    </>
  ),
  monitor: () => (
    <>
      <rect
        x="2"
        y="14"
        width="30"
        height="24"
        rx="4"
        fill="#E9ECFA"
        stroke={INK}
        strokeWidth="1.5"
      />
      <rect x="5" y="17" width="24" height="18" rx="2" fill="#38E1FF" />
      <rect
        x="32"
        y="14"
        width="30"
        height="24"
        rx="4"
        fill="#E9ECFA"
        stroke={INK}
        strokeWidth="1.5"
      />
      <rect x="35" y="17" width="24" height="18" rx="2" fill="#2A7CFF" />
      <path
        d="M10 22h12M10 27h8M40 22h14M40 27h10"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <path d="M17 38v8M47 38v8" stroke="#8F98C0" strokeWidth="3" />
      <rect x="9" y="46" width="16" height="4" rx="2" fill="#8F98C0" />
      <rect x="39" y="46" width="16" height="4" rx="2" fill="#8F98C0" />
    </>
  ),
  headphones: () => (
    <>
      <path
        d="M12 38V32a20 20 0 0 1 40 0v6"
        fill="none"
        stroke="#EEF1FF"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <rect
        x="8"
        y="34"
        width="12"
        height="18"
        rx="5"
        fill="#F4F6FF"
        stroke={INK}
        strokeWidth="1.5"
      />
      <rect
        x="44"
        y="34"
        width="12"
        height="18"
        rx="5"
        fill="#F4F6FF"
        stroke={INK}
        strokeWidth="1.5"
      />
      <rect x="11" y="38" width="6" height="10" rx="3" fill="#38E1FF" />
      <rect x="47" y="38" width="6" height="10" rx="3" fill="#38E1FF" />
    </>
  ),
  standingDesk: () => (
    <>
      <rect
        x="8"
        y="26"
        width="48"
        height="8"
        rx="3"
        fill="#E9C48C"
        stroke={INK}
        strokeWidth="1.5"
      />
      <path
        d="M16 34v20M48 34v20M12 54h8M44 54h8"
        stroke="#8F98C0"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M32 22V8M25 14l7-7 7 7"
        fill="none"
        stroke="#7EE2A8"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  slack: () => (
    <>
      <path
        d="M8 14h40a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6H26l-10 9v-9H8a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6z"
        fill="#F4F6FF"
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M12 24h30M12 32h20" stroke="#8F98C0" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="52" cy="14" r="8" fill="#FF4F5E" stroke={INK} strokeWidth="1.5" />
    </>
  ),
  espresso: () => (
    <>
      <path
        d="M10 28h36v10a14 14 0 0 1-14 14h-8a14 14 0 0 1-14-14z"
        fill="#F4F6FF"
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M46 31h4a6 6 0 0 1 0 12h-5"
        fill="none"
        stroke="#C9CEEA"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <ellipse cx="28" cy="30" rx="15" ry="3.5" fill="#6B3A18" />
      <path
        d="M20 22c-2-3 2-5 0-9M30 22c-2-3 2-5 0-9M38 22c-2-3 2-5 0-9"
        fill="none"
        stroke="#C9CEEA"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </>
  ),
  unitTests: () => (
    <>
      <path
        d="M32 6l22 8v16c0 14-9 22-22 28C19 52 10 44 10 30V14z"
        fill="#38E1FF"
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M32 12l16 6v12c0 10-6 16-16 21z" fill="#2A7CFF" fillOpacity="0.55" />
      <path
        d="M22 32l7 7 13-15"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
};
