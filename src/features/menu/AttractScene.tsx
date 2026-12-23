import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { engine, useRun } from '@/game/bridge';
import { useSettingsStore } from '@/state';

/**
 * The live game behind the menu: a demo run that plays itself (an autopilot walks, picks cards,
 * and cannot lose), so the title screen shows real teammates running about instead of an empty
 * dark screen. It fades in once the engine is ready. Players who asked for reduced motion get a
 * calm static backdrop instead, and nothing is loaded for them.
 *
 * @returns The canvas, or nothing when motion is reduced.
 */
export function AttractScene(): ReactElement | null {
  const ref = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const running = useRun((view) => view.status === 'running');
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || reducedMotion) {
      return undefined;
    }
    void engine.startRun(canvas, {
      seed: crypto.getRandomValues(new Uint32Array(1))[0] ?? 1,
      demo: true,
    });
    return () => {
      engine.stop();
    };
  }, [reducedMotion]);
  if (reducedMotion) {
    return null;
  }
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`absolute inset-0 h-full w-full transition-opacity duration-700 motion-reduce:transition-none ${running ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}
