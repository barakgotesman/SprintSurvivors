import type { ReactElement } from 'react';

/** Props for `Toggle`. */
interface ToggleProps {
  /** What the switch controls; also its accessible name. */
  readonly label: string;
  /** A short explanation shown under the label. */
  readonly hint?: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
}

/**
 * A labelled on/off switch with a big, thumb-sized hit area. It is a real switch for screen readers.
 *
 * @param props - The switch's props.
 * @param props.label - The setting's name.
 * @param props.hint - Optional explanation.
 * @param props.checked - Whether it is on.
 * @param props.onChange - Called with the new value.
 * @returns The row.
 */
export function Toggle({ label, hint, checked, onChange }: ToggleProps): ReactElement {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => {
        onChange(!checked);
      }}
      className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/20 px-3.5 py-2 text-left active:bg-black/30"
    >
      <span className="min-w-0">
        <span className="block font-display text-lg leading-tight">{label}</span>
        {hint && (
          <span className="block text-sm leading-snug font-semibold text-muted">{hint}</span>
        )}
      </span>
      <span
        className={`relative h-8 w-14 flex-none rounded-full border-2 border-black/30 transition-colors duration-150 motion-reduce:transition-none ${checked ? 'bg-gradient-to-b from-[#9CF58E] to-[#2FBF4E]' : 'bg-gradient-to-b from-[#5A6188] to-[#3A4068]'}`}
      >
        <span
          className={`absolute top-0.5 h-6 w-6 rounded-full border border-black/25 bg-gradient-to-b from-white to-[#D6DEFF] shadow-[0_2px_3px_rgba(0,0,0,0.4)] transition-[left] duration-150 motion-reduce:transition-none ${checked ? 'left-[28px]' : 'left-0.5'}`}
        />
      </span>
    </button>
  );
}
