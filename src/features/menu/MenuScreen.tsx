import type { ReactElement } from 'react';
import { ui } from '@/strings';

/** Props for the menu screen. */
interface MenuScreenProps {
  /** Start a sprint. */
  readonly onStart: () => void;
}

/**
 * The title screen: the game's name and one big button.
 *
 * @param props - The screen's props.
 * @param props.onStart - Called when the player taps Start.
 * @returns The menu screen, sized for a phone in portrait and centred on larger screens.
 */
export function MenuScreen({ onStart }: MenuScreenProps): ReactElement {
  return (
    <main className="mx-auto flex h-full w-full max-w-[430px] flex-col items-center justify-center gap-8 px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="text-center">
        <h1 className="rounded-xl bg-gradient-to-b from-gold-light to-gold px-8 pt-2 pb-1 font-display text-4xl text-gold-ink shadow-[inset_0_2px_0_rgba(255,255,255,0.7),inset_0_-3px_0_rgba(150,80,0,0.35),0_5px_10px_rgba(0,0,0,0.45)]">
          {ui.menu.title}
        </h1>
        <p className="mt-4 text-base font-semibold text-muted">{ui.menu.tagline}</p>
      </div>
      <button
        type="button"
        onClick={onStart}
        className="min-h-14 w-full rounded-xl border border-white/20 bg-gradient-to-b from-glass-top to-glass px-6 pt-3 pb-2.5 font-display text-3xl text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_14px_rgba(0,0,0,0.4)] active:scale-[0.98]"
      >
        {ui.menu.start}
      </button>
    </main>
  );
}
