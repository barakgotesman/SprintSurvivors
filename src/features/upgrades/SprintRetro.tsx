import { useEffect, useRef } from 'react';
import type { ReactElement, RefObject } from 'react';
import { GlassPanel, ItemIcon } from '@/components';
import { engine, useRun } from '@/game/bridge';
import type { Card } from '@/game/bridge';
import { ui } from '@/strings';
import { itemText, maxLevelOf } from './items';

/** The hotkeys for the three cards. */
const HOTKEYS = ['1', '2', '3'];
/** What the selector returns while no cards are on offer (a stable value, so nothing re-renders). */
const NO_CARDS: readonly Card[] = [];

/**
 * Level pips under a card: filled up to the level the item will have after this pick.
 *
 * @param props - The pips' props.
 * @param props.max - The item's maximum level.
 * @param props.level - The level after this pick.
 * @returns The row of pips.
 */
function Pips({ max, level }: { readonly max: number; readonly level: number }): ReactElement {
  return (
    <div className="mt-1.5 flex gap-1" aria-hidden="true">
      {Array.from({ length: max }, (_, index) => (
        <i
          key={index}
          className={`h-1.5 w-3 rounded-sm ${index < level ? 'bg-gradient-to-b from-gold-light to-gold' : 'bg-white/20'}`}
        />
      ))}
    </div>
  );
}

/**
 * One card: an icon tile, the name, what it does, level pips and its hotkey.
 *
 * @param props - The card's props.
 * @param props.card - The offered upgrade.
 * @param props.index - Position 0 to 2 (decides the hotkey).
 * @param props.focusRef - Receives focus when the Retro opens (only the first card gets it).
 * @returns The card button.
 */
function CardButton({
  card,
  index,
  focusRef,
}: {
  readonly card: Card;
  readonly index: number;
  readonly focusRef?: RefObject<HTMLButtonElement | null>;
}): ReactElement {
  const text = itemText(card.id);
  const tile =
    card.kind === 'weapon'
      ? 'from-[#A58BFF] via-[#6A45E6] to-[#3E22A8]'
      : 'from-[#7DC4FF] via-[#3A86F0] to-[#1E4DB0]';
  return (
    <button
      ref={focusRef}
      type="button"
      onClick={() => {
        engine.chooseUpgrade(index);
      }}
      className="retro-card relative grid min-h-[92px] grid-cols-[70px_1fr] items-center gap-3 rounded-2xl border border-white/20 bg-gradient-to-b from-[#2E3A78] to-[#182047] p-2.5 pr-3 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_6px_12px_rgba(0,0,0,0.35)] transition duration-200 hover:-translate-y-0.5 hover:border-gold-light hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_0_1px_#FFE27A,0_10px_16px_rgba(0,0,0,0.45)] focus-visible:-translate-y-0.5 focus-visible:border-gold-light active:scale-[0.98] motion-reduce:transition-none"
    >
      <span
        className="pointer-events-none absolute top-2 right-2.5 grid h-[22px] w-[22px] place-items-center rounded-full bg-white/10 pt-0.5 font-display text-[13px] text-muted"
        aria-hidden="true"
      >
        {HOTKEYS[index]}
      </span>
      <div
        className={`grid h-[70px] w-[70px] place-items-center rounded-2xl border border-white/30 bg-gradient-to-br ${tile} shadow-[inset_0_2px_0_rgba(255,255,255,0.5),inset_0_-4px_6px_rgba(0,0,0,0.3),0_3px_6px_rgba(0,0,0,0.4)]`}
      >
        <ItemIcon
          id={card.id}
          className="h-[52px] w-[52px] drop-shadow-[0_3px_3px_rgba(0,0,0,0.45)]"
        />
      </div>
      <div className="min-w-0 pr-6">
        <h2 className="pt-0.5 font-display text-[21px] leading-[1.1]">
          {text.name}
          {card.level === 1 && (
            <span className="ml-1.5 rounded-md bg-gradient-to-b from-[#FF8A7A] to-[#E0443A] px-1.5 pt-0.5 pb-px align-[3px] text-[11px]">
              {ui.retro.isNew}
            </span>
          )}
        </h2>
        <p className="mt-0.5 text-sm leading-snug font-semibold text-muted">{text.description}</p>
        <Pips max={maxLevelOf(card.id)} level={card.level} />
      </div>
    </button>
  );
}

/**
 * The Sprint Retro: when the player levels up the world holds still and three cards slide up. Tap a
 * card, or press 1, 2 or 3. It renders nothing while no cards are on offer.
 *
 * @returns The Retro sheet over a dimmed screen, or null.
 */
export function SprintRetro(): ReactElement | null {
  const cards = useRun((view) => view.snapshot?.choices ?? NO_CARDS);
  const firstCard = useRef<HTMLButtonElement>(null);
  const open = cards.length > 0;
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    firstCard.current?.focus({ preventScroll: true });
    /**
     * Picks a card with the number keys.
     *
     * @param event - The key event.
     */
    const onKey = (event: KeyboardEvent): void => {
      const index = HOTKEYS.indexOf(event.key);
      if (index >= 0 && index < cards.length) {
        engine.chooseUpgrade(index);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [open, cards.length]);
  if (!open) {
    return null;
  }
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="retro-title"
      className="absolute inset-0 z-20 flex flex-col justify-end bg-glass-deep/75 p-3 pb-[calc(env(safe-area-inset-bottom)+12px)]"
    >
      <GlassPanel className="mx-auto w-full max-w-[430px] animate-[rise_0.3s_cubic-bezier(0.16,1,0.3,1)_both] px-3 pb-4 motion-reduce:animate-none">
        <h1
          id="retro-title"
          className="mx-auto -mt-4 mb-3 w-max rounded-xl bg-gradient-to-b from-gold-light to-gold px-8 pt-2 pb-1 font-display text-[28px] text-gold-ink shadow-[inset_0_2px_0_rgba(255,255,255,0.7),inset_0_-3px_0_rgba(150,80,0,0.35),0_5px_10px_rgba(0,0,0,0.45)]"
        >
          {ui.retro.title}
        </h1>
        <p className="mb-3 text-center text-[15px] font-extrabold text-muted">
          {ui.retro.subtitle}
        </p>
        <div className="retro-cards flex flex-col gap-2.5">
          {cards.map((card, index) => (
            <CardButton
              key={`${card.kind}:${card.id}`}
              card={card}
              index={index}
              focusRef={index === 0 ? firstCard : undefined}
            />
          ))}
        </div>
        <p className="mt-3 hidden text-center text-sm font-semibold text-muted sm:block">
          {ui.retro.keysHint}
        </p>
      </GlassPanel>
    </div>
  );
}
