import type { Frame } from '../sprites';
import type { SpriteLayer } from '../instancing/spriteLayer';

/** How long a damage number floats before it is gone, in seconds. */
const NUMBER_SECONDS = 0.7;
/** Upward speed of a damage number in world units per second. */
const RISE_SPEED = 2.4;
/** Digits are drawn closer together than their frame width, because the glyph is narrower. */
const DIGIT_SPACING = 0.62;
/** A number grows by this fraction at the moment it appears, then settles. */
const POP = 0.55;
/** How quickly that pop fades, per second. */
const POP_RATE = 9;
/** Numbers fade out over their last this many seconds. */
const FADE_SECONDS = 0.25;

/** The digit frames for normal and big (gold) hits. */
export interface DigitFrames {
  readonly normal: readonly Frame[];
  readonly big: readonly Frame[];
}

/**
 * How many digits a whole number has.
 *
 * @param value - A non-negative whole number.
 * @returns The digit count (at least 1).
 */
export function digitCount(value: number): number {
  let count = 1;
  for (let rest = Math.floor(value / 10); rest > 0; rest = Math.floor(rest / 10)) {
    count++;
  }
  return count;
}

/**
 * One digit of a number, counted from the left. Done with arithmetic so nothing is allocated while
 * drawing.
 *
 * @param value - A non-negative whole number.
 * @param total - How many digits the number has.
 * @param index - Which digit, from 0 at the left.
 * @returns The digit, 0 to 9.
 */
export function digitAt(value: number, total: number, index: number): number {
  return Math.floor(value / 10 ** (total - 1 - index)) % 10;
}

/**
 * A pool of floating damage numbers. Numbers rise and fade; when the pool is full the oldest is
 * overwritten, so nothing is allocated while playing. Purely visual.
 */
export class FloatingNumbers {
  private readonly x: Float32Array;
  private readonly y: Float32Array;
  private readonly value: Float32Array;
  private readonly big: Uint8Array;
  private readonly life: Float32Array;
  private next = 0;

  /**
   * Creates the pool.
   *
   * @param capacity - Most numbers shown at once.
   */
  public constructor(public readonly capacity: number) {
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.value = new Float32Array(capacity);
    this.big = new Uint8Array(capacity);
    this.life = new Float32Array(capacity);
  }

  /**
   * How many numbers are currently showing.
   *
   * @returns The live count.
   */
  public get activeCount(): number {
    let n = 0;
    for (let i = 0; i < this.capacity; i++) {
      n += (this.life[i] ?? 0) > 0 ? 1 : 0;
    }
    return n;
  }

  /**
   * Shows a number.
   *
   * @param x - World x.
   * @param y - World y.
   * @param value - The damage; it is rounded, and zero is not shown.
   * @param big - True for a heavy hit (drawn larger and in gold).
   */
  public spawn(x: number, y: number, value: number, big: boolean): void {
    const rounded = Math.round(value);
    if (rounded <= 0) {
      return;
    }
    const i = this.next;
    this.next = (this.next + 1) % this.capacity;
    this.x[i] = x;
    this.y[i] = y;
    this.value[i] = rounded;
    this.big[i] = big ? 1 : 0;
    this.life[i] = NUMBER_SECONDS;
  }

  /**
   * Floats every number upward and retires the ones whose time is up.
   *
   * @param dt - Seconds since the last frame.
   */
  public update(dt: number): void {
    for (let i = 0; i < this.capacity; i++) {
      const life = this.life[i] ?? 0;
      if (life > 0) {
        this.life[i] = life - dt;
        this.y[i] = (this.y[i] ?? 0) - RISE_SPEED * dt;
      }
    }
  }

  /**
   * Adds every live number to a sprite layer, centred on its position.
   *
   * @param layer - The layer to draw into.
   * @param frames - The digit sprites.
   */
  public draw(layer: SpriteLayer, frames: DigitFrames): void {
    for (let i = 0; i < this.capacity; i++) {
      const life = this.life[i] ?? 0;
      if (life > 0) {
        this.drawOne(layer, frames, i, life);
      }
    }
  }

  /**
   * Draws one number digit by digit.
   *
   * @param layer - The layer to draw into.
   * @param frames - The digit sprites.
   * @param i - The number's slot.
   * @param life - Seconds it has left.
   */
  private drawOne(layer: SpriteLayer, frames: DigitFrames, i: number, life: number): void {
    const set = this.big[i] === 1 ? frames.big : frames.normal;
    const value = this.value[i] ?? 0;
    const total = digitCount(value);
    const age = NUMBER_SECONDS - life;
    const scale = (this.big[i] === 1 ? 1.4 : 1) * (1 + POP * Math.max(0, 1 - age * POP_RATE));
    const alpha = Math.min(1, life / FADE_SECONDS);
    const first = set[0];
    if (!first) {
      return;
    }
    const step = first.width * DIGIT_SPACING * scale;
    const left = (this.x[i] ?? 0) - ((total - 1) * step) / 2;
    for (let d = 0; d < total; d++) {
      const frame = set[digitAt(value, total, d)];
      if (frame) {
        layer.push(frame, left + d * step, this.y[i] ?? 0, scale, scale, 0, alpha);
      }
    }
  }
}
