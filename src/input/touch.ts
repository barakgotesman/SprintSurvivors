/** A movement direction with length 0 to 1. */
export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Turns how far a thumb has dragged from where it landed into a movement direction. Small drags
 * inside the dead zone do nothing (so a resting thumb does not drift), then the strength ramps from
 * 0 to 1 across the rest of the joystick radius.
 *
 * @param dx - Drag distance on x in pixels.
 * @param dy - Drag distance on y in pixels.
 * @param radius - Drag distance at which the joystick is at full strength, in pixels.
 * @param deadZone - Fraction of the radius (0 to 1) that is ignored.
 * @param out - Receives the result; reused to avoid allocating every frame.
 * @returns `out`, with a vector of length at most 1.
 */
export function joystickVector(
  dx: number,
  dy: number,
  radius: number,
  deadZone: number,
  out: Vec2,
): Vec2 {
  const distance = Math.hypot(dx, dy);
  const dead = radius * deadZone;
  if (distance <= dead || distance === 0) {
    out.x = 0;
    out.y = 0;
    return out;
  }
  const strength = Math.min(1, (distance - dead) / (radius - dead));
  out.x = (dx / distance) * strength;
  out.y = (dy / distance) * strength;
  return out;
}
