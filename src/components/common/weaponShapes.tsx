import type { ReactNode } from 'react';

/** Ink used for the thin outline on every icon. */
const INK = '#12173D';

/** The drawn icons for the weapons (the Laptop has its own component). */
export const WEAPON_SHAPES: Record<string, () => ReactNode> = {
  duck: () => (
    <>
      <path
        d="M8 40c0-12 9-17 19-14 2-9 16-9 18 0 1 4-1 7-4 8l12 2c-1 13-11 20-23 20-13 0-22-4-22-16z"
        fill="#FFD23F"
        stroke="#9A5A0A"
        strokeWidth="1.5"
      />
      <path
        d="M43 22l13 4-13 5z"
        fill="#FF8A2E"
        stroke="#B2511A"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="38" cy="21" r="2.6" fill="#1B1B3A" />
      <path
        d="M16 42c5 5 13 5 18 0"
        fill="none"
        stroke="#C98914"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <ellipse cx="22" cy="36" rx="7" ry="4" fill="#fff" fillOpacity="0.35" />
    </>
  ),
  forcePush: () => (
    <>
      <circle
        cx="32"
        cy="32"
        r="22"
        fill="none"
        stroke="#78DCFF"
        strokeWidth="3"
        strokeOpacity="0.45"
      />
      <circle
        cx="32"
        cy="32"
        r="15"
        fill="none"
        stroke="#78DCFF"
        strokeWidth="3.5"
        strokeOpacity="0.75"
      />
      <circle cx="32" cy="32" r="8" fill="#38E1FF" stroke={INK} strokeWidth="1.5" />
      <path d="M32 24v16M24 32h16" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  stackOverflow: () => (
    <>
      <path
        d="M14 38v14h36V38"
        fill="none"
        stroke="#9AA3C8"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="18"
        y="44"
        width="28"
        height="5"
        rx="2.5"
        fill="#C9CEEA"
        stroke={INK}
        strokeWidth="1.2"
      />
      <rect
        x="20"
        y="33"
        width="26"
        height="5"
        rx="2.5"
        transform="rotate(-8 33 35)"
        fill="#FF9A3D"
        stroke={INK}
        strokeWidth="1.2"
      />
      <rect
        x="22"
        y="22"
        width="26"
        height="5"
        rx="2.5"
        transform="rotate(-18 35 24)"
        fill="#FF7A1F"
        stroke={INK}
        strokeWidth="1.2"
      />
      <rect
        x="25"
        y="11"
        width="24"
        height="5"
        rx="2.5"
        transform="rotate(-30 37 13)"
        fill="#FF5C0A"
        stroke={INK}
        strokeWidth="1.2"
      />
    </>
  ),
};
