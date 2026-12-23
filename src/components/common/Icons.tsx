import type { ReactElement } from 'react';

/** Props shared by the icons. */
interface IconProps {
  readonly className?: string;
}

/**
 * The Laptop weapon icon: a silver laptop with a glowing code screen.
 *
 * @param props - The icon's props.
 * @param props.className - Optional classes (size).
 * @returns An SVG icon.
 */
export function LaptopIcon({ className }: IconProps): ReactElement {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="icon-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F4F6FF" />
          <stop offset="1" stopColor="#9AA3C8" />
        </linearGradient>
        <linearGradient id="icon-screen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9BF5FF" />
          <stop offset="1" stopColor="#1FA9E8" />
        </linearGradient>
      </defs>
      <rect
        x="12"
        y="12"
        width="40"
        height="28"
        rx="4"
        fill="url(#icon-metal)"
        stroke="#12173D"
        strokeWidth="1.5"
      />
      <rect x="15" y="15" width="34" height="22" rx="2" fill="url(#icon-screen)" />
      <path
        d="M21 22l5 4-5 4M30 31h9"
        stroke="#fff"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5 44h54l-5-6H10z"
        fill="url(#icon-metal)"
        stroke="#12173D"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * A gold check mark: "tasks closed".
 *
 * @param props - The icon's props.
 * @param props.className - Optional classes (size).
 * @returns An SVG icon.
 */
export function CheckIcon({ className }: IconProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="icon-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFEE88" />
          <stop offset="1" stopColor="#F5B42A" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="10" fill="url(#icon-gold)" stroke="#9A5A0A" strokeWidth="1.2" />
      <path
        d="M7 12.5l3.2 3.2L17 8.8"
        fill="none"
        stroke="#5A3705"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The pause symbol.
 *
 * @param props - The icon's props.
 * @param props.className - Optional classes (size).
 * @returns An SVG icon.
 */
export function PauseIcon({ className }: IconProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="6" y="5" width="4.2" height="14" rx="1.4" fill="#fff" />
      <rect x="13.8" y="5" width="4.2" height="14" rx="1.4" fill="#fff" />
    </svg>
  );
}
