import type { ReactElement, ReactNode } from 'react';

/** Props for `GlassPanel`. */
interface GlassPanelProps {
  readonly children: ReactNode;
  /** Extra Tailwind classes (spacing, size, layout). */
  readonly className?: string;
}

/**
 * The game's standard panel: a navy gradient with a hairline edge, a top highlight and a soft drop
 * shadow (docs/design.md section 5). No thick borders and no coloured glow.
 *
 * @param props - The panel's props.
 * @param props.children - The panel content.
 * @param props.className - Extra Tailwind classes.
 * @returns A styled container.
 */
export function GlassPanel({ children, className = '' }: GlassPanelProps): ReactElement {
  return (
    <div
      className={`rounded-xl border border-white/15 bg-gradient-to-b from-glass-top to-glass shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_14px_rgba(0,0,0,0.4)] ${className}`}
    >
      {children}
    </div>
  );
}
