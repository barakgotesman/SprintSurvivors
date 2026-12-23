/** Radius of the slow loop the demo player walks, in world units. */
const LOOP_RADIUS_TURN = 0.012;
/** How strongly the walk wanders from a perfect circle. */
const WANDER = 0.4;
/** Speed of the wander, in radians per tick. */
const WANDER_RATE = 0.0043;

/** A movement direction. */
export interface Direction {
  x: number;
  y: number;
}

/**
 * The movement of the demo player behind the menu: a slow looping walk that wanders a little, so
 * the camera sweeps across the office instead of circling one spot.
 *
 * @param tick - Simulation ticks so far.
 * @param out - Receives the direction; reused to avoid allocating.
 * @returns `out`, a vector of length 1.
 */
export function demoDirection(tick: number, out: Direction): Direction {
  const angle = tick * LOOP_RADIUS_TURN + Math.sin(tick * WANDER_RATE) * WANDER * Math.PI;
  out.x = Math.cos(angle);
  out.y = Math.sin(angle);
  return out;
}
