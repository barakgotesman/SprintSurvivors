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

/**
 * A cog: settings.
 *
 * @param props - The icon's props.
 * @param props.className - Optional classes (size).
 * @returns An SVG icon.
 */
export function GearIcon({ className }: IconProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8.2 4.7-1.6-.9a6.7 6.7 0 0 0 0-1.6l1.6-.9a.8.8 0 0 0 .3-1.1l-1.4-2.4a.8.8 0 0 0-1-.3l-1.7.9a7 7 0 0 0-1.4-.8l-.2-1.8a.8.8 0 0 0-.8-.7h-2.8a.8.8 0 0 0-.8.7l-.2 1.8a7 7 0 0 0-1.4.8l-1.7-.9a.8.8 0 0 0-1 .3L4.1 8.7a.8.8 0 0 0 .3 1.1l1.6.9a6.7 6.7 0 0 0 0 1.6l-1.6.9a.8.8 0 0 0-.3 1.1l1.4 2.4c.2.4.6.5 1 .3l1.7-.9c.4.3.9.6 1.4.8l.2 1.8c0 .4.4.7.8.7h2.8c.4 0 .8-.3.8-.7l.2-1.8c.5-.2 1-.5 1.4-.8l1.7.9c.4.2.8.1 1-.3l1.4-2.4a.8.8 0 0 0-.3-1.1z"
        fill="#fff"
        stroke="#102C6B"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * A question mark: how to play.
 *
 * @param props - The icon's props.
 * @param props.className - Optional classes (size).
 * @returns An SVG icon.
 */
export function HelpIcon({ className }: IconProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M9 9a3 3 0 1 1 4.6 2.5c-1 .6-1.6 1.2-1.6 2.5M12 17.6v.4"
        fill="none"
        stroke="#fff"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * A cross: close.
 *
 * @param props - The icon's props.
 * @param props.className - Optional classes (size).
 * @returns An SVG icon.
 */
export function CloseIcon({ className }: IconProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * A star for the results rating: gold when earned, dark when not.
 *
 * @param props - The icon's props.
 * @param props.className - Optional classes (size).
 * @param props.earned - Whether the star is earned.
 * @returns An SVG icon.
 */
export function StarIcon({
  className,
  earned,
}: IconProps & { readonly earned: boolean }): ReactElement {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="star-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF3A8" />
          <stop offset="1" stopColor="#F5A91A" />
        </linearGradient>
      </defs>
      <path
        d="M24 3.5l6.1 13.2 14.4 1.7-10.7 9.8 2.9 14.2L24 34.9 11.3 42.4l2.9-14.2L3.5 18.4l14.4-1.7z"
        fill={earned ? 'url(#star-gold)' : '#2A3160'}
        stroke={earned ? '#9A5A0A' : '#1A1F45'}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {earned && (
        <path
          d="M17 15l4-8"
          stroke="#fff"
          strokeOpacity="0.7"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
