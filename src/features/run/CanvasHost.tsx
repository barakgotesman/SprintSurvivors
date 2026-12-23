import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { engine } from '@/game/bridge';

/**
 * A fresh seed for a run. The seed is shown on the results screen so a run can be shared.
 *
 * @returns An unsigned 32-bit seed from the browser's secure random source.
 */
function newSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}

/**
 * The canvas the game draws into. It starts the run when it appears and tears it down when it
 * leaves, so the engine never outlives the screen. The engine is loaded lazily on first use, so
 * Three.js is not part of the menu.
 *
 * @returns A full-size canvas.
 */
export function CanvasHost(): ReactElement {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) {
      return undefined;
    }
    void engine.startRun(canvas, { seed: newSeed() });
    return () => {
      engine.stop();
    };
  }, []);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full touch-none" />;
}
