const SECONDS_PER_MINUTE = 60;

/**
 * Formats a number of seconds as m:ss, rounding up so the clock reads 0:01 until it truly hits 0.
 *
 * @param seconds - Seconds to show.
 * @returns For example "2:05".
 */
export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(whole / SECONDS_PER_MINUTE);
  const rest = whole % SECONDS_PER_MINUTE;
  return `${String(minutes)}:${String(rest).padStart(2, '0')}`;
}

/**
 * How full a progress bar is.
 *
 * @param value - Current amount.
 * @param max - Amount at which the bar is full.
 * @returns A fraction from 0 to 1.
 */
export function fraction(value: number, max: number): number {
  if (max <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, value / max));
}
