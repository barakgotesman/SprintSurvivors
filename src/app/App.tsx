import { Suspense, lazy, useEffect } from 'react';
import type { ReactElement } from 'react';
import { MenuScreen } from '@/features/menu';
import { ResultsScreen } from '@/features/results';
import { engine } from '@/game/bridge';
import { useSettingsStore, useUiStore } from '@/state';
import { ErrorBoundary } from './ErrorBoundary';

/** The run screen is loaded on first use, so the menu stays small. */
const RunScreen = lazy(() => import('@/features/run').then((m) => ({ default: m.RunScreen })));

/**
 * Composition root: picks the current screen and forwards settings to the engine as a command.
 * It holds no game rules.
 *
 * @returns The current screen inside an error boundary.
 */
export function App(): ReactElement {
  const screen = useUiStore((state) => state.screen);
  const go = useUiStore((state) => state.go);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const screenShake = useSettingsStore((state) => state.screenShake);
  const damageNumbers = useSettingsStore((state) => state.damageNumbers);
  useEffect(() => {
    engine.applySettings({ reducedMotion, screenShake, damageNumbers });
  }, [reducedMotion, screenShake, damageNumbers]);
  return (
    <ErrorBoundary
      onReset={() => {
        go('menu');
      }}
    >
      {screen === 'menu' && (
        <MenuScreen
          onStart={() => {
            go('run');
          }}
        />
      )}
      {screen === 'run' && (
        <Suspense fallback={null}>
          <RunScreen />
        </Suspense>
      )}
      {screen === 'results' && (
        <ResultsScreen
          onPlayAgain={() => {
            go('run');
          }}
          onMenu={() => {
            go('menu');
          }}
        />
      )}
    </ErrorBoundary>
  );
}
