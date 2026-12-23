import type { ReactElement, ReactNode } from 'react';
import { GlassPanel } from '@/components';
import { engine } from '@/game/bridge';
import { useUiStore } from '@/state';
import { ui } from '@/strings';

/**
 * A dimmed full-screen layer that blocks the game underneath.
 *
 * @param props - The layer's props.
 * @param props.children - The content to centre.
 * @returns The layer.
 */
function Dim({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-glass-deep/75 px-6">
      {children}
    </div>
  );
}

/**
 * A primary action button in the game's glass style.
 *
 * @param props - The button's props.
 * @param props.label - The button text.
 * @param props.onPress - Called when the button is pressed.
 * @param props.primary - True for the gold primary style.
 * @returns The button.
 */
function ActionButton({
  label,
  onPress,
  primary = false,
}: {
  readonly label: string;
  readonly onPress: () => void;
  readonly primary?: boolean;
}): ReactElement {
  const look = primary
    ? 'from-gold-light to-gold text-gold-ink shadow-[inset_0_2px_0_rgba(255,255,255,0.7),inset_0_-3px_0_rgba(150,80,0,0.35),0_5px_10px_rgba(0,0,0,0.45)]'
    : 'from-glass-top to-glass text-ink border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_14px_rgba(0,0,0,0.4)]';
  return (
    <button
      type="button"
      onClick={onPress}
      className={`min-h-12 w-full rounded-xl bg-gradient-to-b px-6 pt-2.5 pb-2 font-display text-2xl active:scale-[0.98] ${look}`}
    >
      {label}
    </button>
  );
}

/**
 * Shown while the engine loads and the sprites are painted.
 *
 * @returns The loading layer.
 */
export function LoadingOverlay(): ReactElement {
  return (
    <Dim>
      <div role="status" className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-player motion-reduce:animate-none" />
        <p className="font-display text-2xl">{ui.run.loading}</p>
      </div>
    </Dim>
  );
}

/**
 * Shown while the run is paused: resume or quit.
 *
 * @returns The pause layer.
 */
export function PauseOverlay(): ReactElement {
  const go = useUiStore((state) => state.go);
  return (
    <Dim>
      <GlassPanel className="w-full max-w-xs p-5">
        <h2 className="mb-4 text-center font-display text-3xl">{ui.run.paused}</h2>
        <div className="flex flex-col gap-3">
          <ActionButton
            primary
            label={ui.run.resume}
            onPress={() => {
              engine.resume();
            }}
          />
          <ActionButton
            label={ui.run.quit}
            onPress={() => {
              engine.stop();
              go('menu');
            }}
          />
        </div>
      </GlassPanel>
    </Dim>
  );
}

/**
 * Shown when the engine fails (for example WebGL is unavailable).
 *
 * @param props - The layer's props.
 * @param props.message - The reason to show.
 * @returns The error layer.
 */
export function ErrorOverlay({ message }: { readonly message: string }): ReactElement {
  const go = useUiStore((state) => state.go);
  return (
    <Dim>
      <GlassPanel className="w-full max-w-xs p-5">
        <h2 className="mb-2 text-center font-display text-2xl">{ui.run.errorTitle}</h2>
        <p className="mb-4 text-center text-sm text-muted">{message}</p>
        <ActionButton
          primary
          label={ui.run.backToMenu}
          onPress={() => {
            engine.stop();
            go('menu');
          }}
        />
      </GlassPanel>
    </Dim>
  );
}
