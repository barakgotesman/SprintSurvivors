import type { ReactElement } from 'react';
import { CheckIcon, GlassPanel, LaptopIcon, PauseIcon } from '@/components';
import { engine, useRun } from '@/game/bridge';
import { ui } from '@/strings';
import { formatClock, fraction } from './format';

/**
 * Round gold level badge that overlaps the left end of the story-point bar.
 *
 * @param props - The badge's props.
 * @param props.level - The level to show.
 * @returns The badge.
 */
function LevelBadge({ level }: { readonly level: number }): ReactElement {
  return (
    <div
      role="img"
      aria-label={`${ui.run.level} ${String(level)}`}
      className="relative z-10 grid h-11 w-11 flex-none place-items-center rounded-full border-2 border-[#7A4A08] bg-[radial-gradient(circle_at_35%_28%,#FFF1B0,#FFE27A_35%,#F2A91C)] shadow-[inset_0_-3px_5px_rgba(150,80,0,0.45),inset_0_2px_2px_rgba(255,255,255,0.8),0_3px_8px_rgba(0,0,0,0.45)]"
    >
      <span className="pt-0.5 font-display text-[22px] text-gold-ink [text-shadow:0_1px_0_rgba(255,255,255,0.6)]">
        {level}
      </span>
    </div>
  );
}

/**
 * The glossy story-point bar.
 *
 * @param props - The bar's props.
 * @param props.amount - How full the bar is, 0 to 1.
 * @returns The bar.
 */
function XpBar({ amount }: { readonly amount: number }): ReactElement {
  return (
    <div
      role="progressbar"
      aria-label={ui.run.storyPoints}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(amount * 100)}
      className="relative -ml-6 h-5 flex-1 overflow-hidden rounded-full border border-white/20 bg-[#0A0D2A] pl-6 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6),0_3px_8px_rgba(0,0,0,0.35)]"
    >
      <div
        className="absolute inset-0 origin-left bg-gradient-to-b from-[#7AF0FF] via-player to-xp transition-transform duration-200 motion-reduce:transition-none"
        style={{ transform: `scaleX(${String(amount)})` }}
      />
      <div className="absolute inset-x-1 top-0.5 h-1.5 rounded-full bg-gradient-to-b from-white/55 to-transparent" />
    </div>
  );
}

/**
 * The in-run heads-up display: level and story points, pause, tasks closed, the sprint clock and
 * the build. It reads the ten-per-second snapshot, never the simulation. The HP capsule is drawn
 * under the player in the canvas.
 *
 * @returns The HUD overlay (it lets touches through to the canvas except on its buttons).
 */
export function Hud(): ReactElement | null {
  const snapshot = useRun((view) => view.snapshot);
  if (!snapshot) {
    return null;
  }
  return (
    <div className="pointer-events-none absolute inset-0 px-2.5 pt-[calc(env(safe-area-inset-top)+10px)] pb-[calc(env(safe-area-inset-bottom)+12px)]">
      <div className="flex items-center gap-2">
        <LevelBadge level={snapshot.level} />
        <XpBar amount={fraction(snapshot.xp, snapshot.xpToNext)} />
        <button
          type="button"
          aria-label={ui.run.pause}
          onClick={() => {
            engine.pause();
          }}
          className="pointer-events-auto grid h-11 w-11 flex-none place-items-center rounded-full border border-white/15 bg-gradient-to-b from-glass-top to-glass shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_14px_rgba(0,0,0,0.4)] active:scale-95"
        >
          <PauseIcon className="h-[22px] w-[22px]" />
        </button>
      </div>
      <GlassPanel className="mt-1.5 inline-flex items-center gap-1.5 py-1 pr-3 pl-2">
        <CheckIcon className="h-5 w-5" />
        <span className="pt-0.5 font-display text-xl" aria-label={ui.run.tasksClosed}>
          {snapshot.kills}
        </span>
      </GlassPanel>
      <div className="mt-2 flex gap-1.5" aria-label="Your setup">
        {snapshot.weapons.map((weapon) => (
          <GlassPanel
            key={weapon.id}
            className="relative grid h-[46px] w-[46px] place-items-center"
          >
            <LaptopIcon className="h-[30px] w-[30px] drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)]" />
            {weapon.level > 1 && (
              <span className="absolute -right-1 -bottom-1.5 rounded-lg bg-gradient-to-b from-gold-light to-gold px-1.5 pt-0.5 pb-px font-display text-[11px] leading-none text-gold-ink shadow-[0_2px_3px_rgba(0,0,0,0.4)]">
                Lv{weapon.level}
              </span>
            )}
          </GlassPanel>
        ))}
      </div>
      <div
        className="absolute top-[calc(env(safe-area-inset-top)+58px)] left-1/2 -translate-x-1/2 font-display text-[42px] leading-none tracking-wide text-white [paint-order:stroke_fill] [-webkit-text-stroke:5px_#151A44] [text-shadow:0_3px_0_rgba(0,0,0,0.35)]"
        role="timer"
        aria-label={ui.run.timeLeft}
      >
        {formatClock(snapshot.timeLeft)}
      </div>
    </div>
  );
}
