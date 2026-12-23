import type { ReactElement } from 'react';
import { GlassPanel } from '@/components';
import { useRun } from '@/game/bridge';
import type { Summary } from '@/game/bridge';
import { STAGES } from '@/game/content';
import { ui } from '@/strings';

/** Props for the results screen. */
interface ResultsScreenProps {
  /** Start another sprint. */
  readonly onPlayAgain: () => void;
  /** Go back to the menu. */
  readonly onMenu: () => void;
}

const SECONDS_PER_MINUTE = 60;

/**
 * Formats the time survived as m:ss.
 *
 * @param seconds - Seconds survived.
 * @returns For example "2:05".
 */
function survivedText(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${String(Math.floor(whole / SECONDS_PER_MINUTE))}:${String(whole % SECONDS_PER_MINUTE).padStart(2, '0')}`;
}

/**
 * One row of the results: a label and a big number.
 *
 * @param props - The row's props.
 * @param props.label - What the number means.
 * @param props.value - The number to show.
 * @returns The row.
 */
function Stat({ label, value }: { readonly label: string; readonly value: string }): ReactElement {
  return (
    <div className="flex items-baseline justify-between border-b border-white/10 py-2 last:border-0">
      <dt className="text-base font-semibold text-muted">{label}</dt>
      <dd className="pt-0.5 font-display text-2xl">{value}</dd>
    </div>
  );
}

/** Shown before any run has ended. */
const EMPTY_SUMMARY: Summary = {
  result: 'lost',
  time: 0,
  stagesCleared: 0,
  stageReached: 1,
  stageCount: STAGES.length,
  kills: 0,
  level: 1,
  seed: 0,
};

/**
 * The list of numbers shown on the results screen.
 *
 * @param props - The list's props.
 * @param props.summary - How the run ended, or undefined before it has.
 * @returns The stats.
 */
function StatList({ summary }: { readonly summary: Summary | undefined }): ReactElement {
  const shown = summary ?? EMPTY_SUMMARY;
  const stagesText = String(shown.stagesCleared) + ' / ' + String(shown.stageCount);
  return (
    <dl>
      <Stat label={ui.results.stages} value={stagesText} />
      <Stat label={ui.results.survived} value={survivedText(shown.time)} />
      <Stat label={ui.results.tasks} value={String(shown.kills)} />
      <Stat label={ui.results.level} value={String(shown.level)} />
      <Stat label={ui.results.seed} value={String(shown.seed)} />
    </dl>
  );
}

/**
 * The end-of-sprint summary: how it ended, a few numbers, and the seed so the run can be shared.
 *
 * @param props - The screen's props.
 * @param props.onPlayAgain - Called when the player taps Play again.
 * @param props.onMenu - Called when the player taps Menu.
 * @returns The results screen.
 */
export function ResultsScreen({ onPlayAgain, onMenu }: ResultsScreenProps): ReactElement {
  const summary = useRun((view) => view.summary);
  const won = summary?.result === 'won';
  return (
    <main className="mx-auto flex h-full w-full max-w-[430px] flex-col items-center justify-center gap-6 px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <h1 className="rounded-xl bg-gradient-to-b from-gold-light to-gold px-8 pt-2 pb-1 font-display text-3xl text-gold-ink shadow-[inset_0_2px_0_rgba(255,255,255,0.7),inset_0_-3px_0_rgba(150,80,0,0.35),0_5px_10px_rgba(0,0,0,0.45)]">
        {won ? ui.results.won : ui.results.lost}
      </h1>
      <p className="-mt-2 text-base font-semibold text-muted">
        {won ? ui.results.wonLine : ui.results.lostLine}
      </p>
      <GlassPanel className="w-full px-5 py-3">
        <StatList summary={summary} />
      </GlassPanel>
      <div className="flex w-full flex-col gap-3">
        <button
          type="button"
          onClick={onPlayAgain}
          className="min-h-12 w-full rounded-xl bg-gradient-to-b from-gold-light to-gold px-6 pt-2.5 pb-2 font-display text-2xl text-gold-ink shadow-[inset_0_2px_0_rgba(255,255,255,0.7),inset_0_-3px_0_rgba(150,80,0,0.35),0_5px_10px_rgba(0,0,0,0.45)] active:scale-[0.98]"
        >
          {ui.results.playAgain}
        </button>
        <button
          type="button"
          onClick={onMenu}
          className="min-h-12 w-full rounded-xl border border-white/15 bg-gradient-to-b from-glass-top to-glass px-6 pt-2.5 pb-2 font-display text-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_14px_rgba(0,0,0,0.4)] active:scale-[0.98]"
        >
          {ui.results.menu}
        </button>
      </div>
    </main>
  );
}
