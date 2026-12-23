import type { Vec2 } from './touch';

/** Keys that mean "move left", "right", "up" and "down" (WASD and the arrow keys both work). */
const LEFT = ['a', 'arrowleft'];
const RIGHT = ['d', 'arrowright'];
const UP = ['w', 'arrowup'];
const DOWN = ['s', 'arrowdown'];

/**
 * Whether any of the given keys is held.
 *
 * @param pressed - Lowercase names of the keys currently held.
 * @param keys - Keys to look for.
 * @returns True if at least one is held.
 */
function anyHeld(pressed: ReadonlySet<string>, keys: readonly string[]): boolean {
  return keys.some((key) => pressed.has(key));
}

/**
 * Turns the held keys into a movement direction. Opposite keys cancel, and diagonals are scaled to
 * length 1 so they are not faster than straight lines.
 *
 * @param pressed - Lowercase names of the keys currently held.
 * @param out - Receives the result; reused to avoid allocating every frame.
 * @returns `out`.
 */
export function keyboardVector(pressed: ReadonlySet<string>, out: Vec2): Vec2 {
  const x = (anyHeld(pressed, RIGHT) ? 1 : 0) - (anyHeld(pressed, LEFT) ? 1 : 0);
  const y = (anyHeld(pressed, DOWN) ? 1 : 0) - (anyHeld(pressed, UP) ? 1 : 0);
  const length = Math.hypot(x, y);
  out.x = length > 0 ? x / length : 0;
  out.y = length > 0 ? y / length : 0;
  return out;
}

/** Tracks which keys are held and clears them when the window loses focus. */
export class KeyboardState {
  private readonly pressed = new Set<string>();

  /**
   * Starts listening for key presses.
   *
   * @param target - Where key events arrive, usually `window`.
   */
  public constructor(private readonly target: Window) {
    target.addEventListener('keydown', this.onDown);
    target.addEventListener('keyup', this.onUp);
    target.addEventListener('blur', this.onBlur);
  }

  /**
   * The current movement direction from the keys.
   *
   * @param out - Receives the result.
   * @returns `out`.
   */
  public vector(out: Vec2): Vec2 {
    return keyboardVector(this.pressed, out);
  }

  /**
   * Whether a key is currently held.
   *
   * @param key - Lowercase key name.
   * @returns True while it is held.
   */
  public isDown(key: string): boolean {
    return this.pressed.has(key);
  }

  /** Stops listening. */
  public dispose(): void {
    this.target.removeEventListener('keydown', this.onDown);
    this.target.removeEventListener('keyup', this.onUp);
    this.target.removeEventListener('blur', this.onBlur);
    this.pressed.clear();
  }

  /**
   * Records a key press. Arrow keys must not scroll the page while playing.
   *
   * @param event - The keyboard event.
   */
  private readonly onDown = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase();
    if (key.startsWith('arrow')) {
      event.preventDefault();
    }
    this.pressed.add(key);
  };

  /**
   * Records a key release.
   *
   * @param event - The keyboard event.
   */
  private readonly onUp = (event: KeyboardEvent): void => {
    this.pressed.delete(event.key.toLowerCase());
  };

  /** Forgets every key when the window loses focus, so nothing is left "stuck" held. */
  private readonly onBlur = (): void => {
    this.pressed.clear();
  };
}
