import { useState } from 'react';
import type { ReactElement } from 'react';
import { GameButton, GearIcon, HelpIcon, RoundButton } from '@/components';
import { ui } from '@/strings';
import { AttractScene } from './AttractScene';
import { HowToDialog, SettingsDialog } from './Dialogs';
import { FlavorBubble } from './FlavorBubble';
import { Logo } from './Logo';

/** Props for the menu screen. */
interface MenuScreenProps {
  /** Start a sprint. */
  readonly onStart: () => void;
}

/** Which dialog is open, if any. */
type Dialog = 'settings' | 'howTo' | undefined;

/**
 * The title screen. A real game plays itself behind it: teammates run about the office while the
 * logo floats above, a teammate's line pops up in a speech bubble, and one big Play button invites
 * a press. Settings and How to play sit in small round buttons.
 *
 * @param props - The screen's props.
 * @param props.onStart - Called when the player taps Play.
 * @returns The menu screen.
 */
export function MenuScreen({ onStart }: MenuScreenProps): ReactElement {
  const [dialog, setDialog] = useState<Dialog>();
  return (
    <main className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#1B2150] to-glass-deep">
      <AttractScene />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(6,8,30,0)_30%,rgba(6,8,30,0.7)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-glass-deep/85 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-glass-deep/90 to-transparent" />
      <div className="absolute top-[calc(env(safe-area-inset-top)+12px)] right-3.5 flex gap-2.5">
        <RoundButton
          label={ui.menu.howTo}
          onClick={() => {
            setDialog('howTo');
          }}
        >
          <HelpIcon className="h-7 w-7" />
        </RoundButton>
        <RoundButton
          label={ui.menu.settings}
          onClick={() => {
            setDialog('settings');
          }}
        >
          <GearIcon className="h-7 w-7" />
        </RoundButton>
      </div>
      <div className="absolute inset-x-0 top-[calc(env(safe-area-inset-top)+9%)] flex flex-col items-center gap-7">
        <Logo />
        <FlavorBubble />
      </div>
      <div className="absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+9%)] mx-auto w-full max-w-[360px] px-8">
        <div className="animate-[pulseScale_1.8s_ease-in-out_infinite] motion-reduce:animate-none">
          <GameButton tone="green" size="xl" shine onClick={onStart}>
            {ui.menu.start}
          </GameButton>
        </div>
        <p className="mt-5 text-center text-base font-extrabold text-muted [text-shadow:0_2px_4px_rgba(0,0,0,0.8)]">
          {ui.menu.tagline}
        </p>
      </div>
      {dialog === 'settings' && (
        <SettingsDialog
          onClose={() => {
            setDialog(undefined);
          }}
        />
      )}
      {dialog === 'howTo' && (
        <HowToDialog
          onClose={() => {
            setDialog(undefined);
          }}
        />
      )}
    </main>
  );
}
