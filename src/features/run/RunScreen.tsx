import { useEffect } from 'react';
import type { ReactElement } from 'react';
import { useRun } from '@/game/bridge';
import { SprintRetro } from '@/features/upgrades';
import { useUiStore } from '@/state';
import { CanvasHost } from './CanvasHost';
import { Hud } from './Hud';
import { JoystickView } from './JoystickView';
import { ErrorOverlay, LoadingOverlay, PauseOverlay } from './Overlays';

/** How long the final frame stays on screen before the results appear, in milliseconds. */
const RESULTS_DELAY_MS = 900;

/**
 * The run screen: the game canvas with the HUD, joystick and overlays on top. When the sprint ends
 * it lingers on the last frame for a moment, then moves to the results.
 *
 * @returns The run screen.
 */
export function RunScreen(): ReactElement {
  const status = useRun((view) => view.status);
  const paused = useRun((view) => view.snapshot?.paused ?? false);
  const error = useRun((view) => view.error);
  const go = useUiStore((state) => state.go);
  useEffect(() => {
    if (status !== 'ended') {
      return undefined;
    }
    const timer = setTimeout(() => {
      go('results');
    }, RESULTS_DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [status, go]);
  return (
    <div className="relative h-full w-full overflow-hidden bg-glass-deep">
      <CanvasHost />
      <JoystickView />
      <Hud />
      <SprintRetro />
      {status === 'loading' && <LoadingOverlay />}
      {status === 'running' && paused && <PauseOverlay />}
      {status === 'error' && <ErrorOverlay message={error ?? ''} />}
    </div>
  );
}
