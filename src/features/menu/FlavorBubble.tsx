import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { teammates } from '@/strings';

/** Every flavor line from every teammate, in a fixed order. */
const LINES: readonly string[] = Object.values(teammates).flatMap((t) => t.lines);
/** How long each line stays up, in milliseconds. */
const LINE_MS = 3400;

/**
 * A speech bubble that cycles through the teammates' flavor lines ("Quick question...", "What's the
 * ETA?"), so the title screen already tells the joke before you press Play.
 *
 * @returns The bubble.
 */
export function FlavorBubble(): ReactElement {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % LINES.length);
    }, LINE_MS);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return (
    <div className="relative mx-auto w-max max-w-[300px]" aria-live="off">
      <p
        key={index}
        className="animate-[popIn_0.3s_cubic-bezier(0.16,1,0.3,1)_both] rounded-2xl bg-gradient-to-b from-white to-[#E3E6F8] px-5 py-2.5 text-center font-display text-xl text-[#1D2252] shadow-[0_6px_14px_rgba(0,0,0,0.4)] motion-reduce:animate-none"
      >
        {LINES[index]}
      </p>
      <span className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 bg-[#E3E6F8]" />
    </div>
  );
}
