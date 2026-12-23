import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { engine } from '@/game/bridge';

/**
 * The translucent on-screen joystick that appears where the thumb lands. It reads the engine's
 * joystick state every frame and moves two elements directly through refs, so it follows the thumb
 * exactly and causes no React re-renders.
 *
 * @returns The joystick ring and knob (hidden when no finger is down).
 */
export function JoystickView(): ReactElement {
  const ring = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    /** Copies the joystick position onto the two elements. */
    const tick = (): void => {
      const stick = engine.joystick();
      const ringElement = ring.current;
      const knobElement = knob.current;
      if (ringElement && knobElement) {
        const visibility = stick.active ? 'visible' : 'hidden';
        ringElement.style.visibility = visibility;
        knobElement.style.visibility = visibility;
        ringElement.style.transform = `translate(${String(stick.originX)}px, ${String(stick.originY)}px)`;
        knobElement.style.transform = `translate(${String(stick.originX + stick.dx)}px, ${String(stick.originY + stick.dy)}px)`;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        ref={ring}
        className="invisible absolute -top-14 -left-14 h-28 w-28 rounded-full border-2 border-white/40 bg-white/10"
      />
      <div
        ref={knob}
        className="invisible absolute -top-5 -left-5 h-10 w-10 rounded-full bg-gradient-to-b from-white to-[#B4C8FF]/70 shadow-[0_3px_6px_rgba(0,0,0,0.4)]"
      />
    </div>
  );
}
