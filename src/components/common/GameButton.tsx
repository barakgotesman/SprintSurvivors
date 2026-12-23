import type { CSSProperties, ReactElement, ReactNode } from 'react';

/** The colour family of a button. */
export type Tone = 'gold' | 'green' | 'blue' | 'red';

/** How big a button is. */
export type Size = 'md' | 'lg' | 'xl';

/** The three colours that make a tone: the lit face, the darker 3D lip underneath, and the text outline. */
interface ToneStyle {
  readonly face: string;
  readonly lip: string;
  readonly stroke: string;
}

const TONES: Record<Tone, ToneStyle> = {
  gold: { face: 'from-[#FFE68A] via-[#FFC21F] to-[#F29A00]', lip: '#B76400', stroke: '#7A3F00' },
  green: { face: 'from-[#9CF58E] via-[#3FD257] to-[#1FA83A]', lip: '#12782A', stroke: '#0D5A1F' },
  blue: { face: 'from-[#8CCFFF] via-[#3E8DFF] to-[#2563D6]', lip: '#17418F', stroke: '#102C6B' },
  red: { face: 'from-[#FFA597] via-[#F2514A] to-[#D12B3A]', lip: '#8E1424', stroke: '#5C0D18' },
};

const SIZES: Record<Size, string> = {
  md: 'px-6 pt-2.5 pb-2 text-2xl',
  lg: 'px-8 pt-3.5 pb-2.5 text-3xl',
  xl: 'px-10 pt-4.5 pb-3.5 text-[40px]',
};

/** Props for `GameButton`. */
interface GameButtonProps {
  readonly children: ReactNode;
  readonly onClick: () => void;
  readonly tone?: Tone;
  readonly size?: Size;
  /** A glint sweeps across the button every few seconds to invite a press. */
  readonly shine?: boolean;
  readonly disabled?: boolean;
  /** Extra Tailwind classes for the outer element (width, margin). */
  readonly className?: string;
}

/**
 * A chunky mobile-game button: a glossy gradient face that sits on a darker 3D lip and presses down
 * when tapped, with bold outlined text. Depth comes from the lip, not from a blurry glow.
 *
 * @param props - The button's props.
 * @param props.children - The label.
 * @param props.onClick - Called when pressed.
 * @param props.tone - Colour family (default gold).
 * @param props.size - Size (default md).
 * @param props.shine - Whether a glint sweeps across it periodically.
 * @param props.disabled - Greys the button out and ignores presses.
 * @param props.className - Extra classes for the outer element.
 * @returns The button.
 */
export function GameButton({
  children,
  onClick,
  tone = 'gold',
  size = 'md',
  shine = false,
  disabled = false,
  className = '',
}: GameButtonProps): ReactElement {
  const t = TONES[tone];
  const vars = { '--lip': t.lip, '--stroke': t.stroke } as CSSProperties;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={vars}
      className={`group relative block w-full select-none rounded-[18px] pb-[7px] font-display text-white disabled:opacity-50 ${className}`}
    >
      <span className="absolute inset-x-0 top-[7px] bottom-0 rounded-[18px] bg-[var(--lip)] shadow-[0_10px_14px_rgba(0,0,0,0.45)]" />
      <span
        className={`relative block overflow-hidden rounded-[18px] border-2 border-black/30 bg-gradient-to-b ${t.face} text-center shadow-[inset_0_2px_0_rgba(255,255,255,0.6),inset_0_-4px_0_rgba(0,0,0,0.16)] transition-transform duration-75 group-active:translate-y-[5px] motion-reduce:transition-none ${SIZES[size]}`}
      >
        <span className="pointer-events-none absolute inset-x-3 top-1 h-[38%] rounded-full bg-gradient-to-b from-white/55 to-white/0" />
        {shine && (
          <span className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 -skew-x-[20deg] animate-[shine_3.2s_ease-in-out_infinite] bg-white/45 motion-reduce:hidden" />
        )}
        <span className="relative [-webkit-text-stroke:3px_var(--stroke)] [paint-order:stroke_fill] [text-shadow:0_3px_0_rgba(0,0,0,0.25)]">
          {children}
        </span>
      </span>
    </button>
  );
}

/** Props for `RoundButton`. */
interface RoundButtonProps {
  /** The icon inside. */
  readonly children: ReactNode;
  readonly onClick: () => void;
  /** Required: the button has no text, so screen readers need this. */
  readonly label: string;
  readonly tone?: Tone;
  readonly className?: string;
}

/**
 * A round icon button in the same 3D style, for settings, help and close.
 *
 * @param props - The button's props.
 * @param props.children - The icon.
 * @param props.onClick - Called when pressed.
 * @param props.label - The accessible name.
 * @param props.tone - Colour family (default blue).
 * @param props.className - Extra classes for the outer element.
 * @returns The button.
 */
export function RoundButton({
  children,
  onClick,
  label,
  tone = 'blue',
  className = '',
}: RoundButtonProps): ReactElement {
  const t = TONES[tone];
  const vars = { '--lip': t.lip } as CSSProperties;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      style={vars}
      className={`group relative block h-[54px] w-[54px] select-none rounded-full pb-[5px] ${className}`}
    >
      <span className="absolute inset-x-0 top-[5px] bottom-0 rounded-full bg-[var(--lip)] shadow-[0_8px_10px_rgba(0,0,0,0.4)]" />
      <span
        className={`relative grid h-[49px] w-[49px] place-items-center overflow-hidden rounded-full border-2 border-black/30 bg-gradient-to-b ${t.face} shadow-[inset_0_2px_0_rgba(255,255,255,0.6)] transition-transform duration-75 group-active:translate-y-[4px] motion-reduce:transition-none`}
      >
        <span className="pointer-events-none absolute inset-x-2 top-0.5 h-[40%] rounded-full bg-gradient-to-b from-white/55 to-white/0" />
        <span className="relative">{children}</span>
      </span>
    </button>
  );
}
