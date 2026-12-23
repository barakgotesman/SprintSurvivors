import type { ReactElement } from 'react';
import { ui } from '@/strings';

/**
 * One line of the logo: an outlined shadow layer underneath and a gradient face on top, stacked in
 * one grid cell so the thick outline never eats into the lettering.
 *
 * @param props - The line's props.
 * @param props.text - The words.
 * @param props.size - Tailwind text-size classes.
 * @param props.face - Tailwind gradient classes for the lettering.
 * @param props.outline - CSS colour of the thick outline.
 * @param props.lip - CSS colour of the hard drop shadow under the outline.
 * @returns The line.
 */
function LogoLine({
  text,
  size,
  face,
  outline,
  lip,
}: {
  readonly text: string;
  readonly size: string;
  readonly face: string;
  readonly outline: string;
  readonly lip: string;
}): ReactElement {
  return (
    <span className={`grid font-display leading-[0.9] uppercase ${size}`} aria-hidden="true">
      <span
        className="col-start-1 row-start-1"
        style={{
          WebkitTextStroke: `14px ${outline}`,
          color: outline,
          textShadow: `0 9px 0 ${lip}`,
        }}
      >
        {text}
      </span>
      <span
        className={`col-start-1 row-start-1 bg-gradient-to-b ${face} bg-clip-text text-transparent`}
      >
        {text}
      </span>
    </span>
  );
}

/**
 * The game's logo: "SPRINT" in huge golden letters over "SURVIVORS" in white and cyan, tilted a
 * little and floating gently, with a pair of twinkling sparkles.
 *
 * @returns The logo.
 */
export function Logo(): ReactElement {
  return (
    <h1
      className="relative flex animate-[floaty_5s_ease-in-out_infinite] flex-col items-center motion-reduce:animate-none"
      aria-label={`${ui.menu.titleTop} ${ui.menu.titleBottom}`}
    >
      <LogoLine
        text={ui.menu.titleTop}
        size="text-[84px]"
        face="from-[#FFF6B8] via-[#FFC21F] to-[#F27A00]"
        outline="#3B1A00"
        lip="#7A3F00"
      />
      <span className="-mt-1.5">
        <LogoLine
          text={ui.menu.titleBottom}
          size="text-[46px]"
          face="from-white via-[#CFF6FF] to-[#38E1FF]"
          outline="#0B1B4A"
          lip="#16307A"
        />
      </span>
      <Sparkle className="-top-1 -right-3 h-9 w-9" delay="0s" />
      <Sparkle className="top-14 -left-5 h-6 w-6" delay="1.1s" />
    </h1>
  );
}

/**
 * A four-point twinkle.
 *
 * @param props - The sparkle's props.
 * @param props.className - Position and size classes.
 * @param props.delay - CSS animation delay.
 * @returns The sparkle.
 */
function Sparkle({
  className,
  delay,
}: {
  readonly className: string;
  readonly delay: string;
}): ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`absolute animate-[pulseScale_2.2s_ease-in-out_infinite] motion-reduce:animate-none ${className}`}
      style={{ animationDelay: delay }}
      aria-hidden="true"
    >
      <path
        d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z"
        fill="#FFFFFF"
        stroke="#FFC21F"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
