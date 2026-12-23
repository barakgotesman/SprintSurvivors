import type { Frame } from '../sprites';
import type { SpriteLayer } from '../instancing/spriteLayer';

/** What a particle looks like. */
const PUFF = 0;
const BIT = 1;

/** How long a kill puff lasts, in seconds. */
const PUFF_SECONDS = 0.35;
/** How long a paper bit lasts, in seconds. */
const BIT_SECONDS = 0.5;
/** Speed of paper bits flying out of a kill, in world units per second. */
const BIT_SPEED = 4.5;
/** Spin speed range of paper bits, in radians per second. */
const BIT_SPIN = 10;
/** Paper bits fly out in a random direction at this fraction of full speed at least. */
const BIT_MIN_SPEED = 0.4;

/**
 * Fixed-size pool of short-lived visual particles (kill puffs and paper bits). New particles
 * overwrite the oldest when the pool is full, so nothing is allocated while playing. This is
 * purely visual: it never feeds back into the simulation.
 */
export class ParticlePool {
  private readonly kind: Uint8Array;
  private readonly x: Float32Array;
  private readonly y: Float32Array;
  private readonly vx: Float32Array;
  private readonly vy: Float32Array;
  private readonly rotation: Float32Array;
  private readonly spin: Float32Array;
  private readonly life: Float32Array;
  private readonly maxLife: Float32Array;
  private readonly scale: Float32Array;
  private next = 0;

  /**
   * Creates the pool.
   *
   * @param capacity - Maximum particles alive at once.
   */
  public constructor(public readonly capacity: number) {
    this.kind = new Uint8Array(capacity);
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.vx = new Float32Array(capacity);
    this.vy = new Float32Array(capacity);
    this.rotation = new Float32Array(capacity);
    this.spin = new Float32Array(capacity);
    this.life = new Float32Array(capacity);
    this.maxLife = new Float32Array(capacity);
    this.scale = new Float32Array(capacity);
  }

  /**
   * How many particles are currently alive.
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
   * Spawns a soft white puff.
   *
   * @param x - World x.
   * @param y - World y (sim y).
   * @param scale - Size multiplier.
   */
  public spawnPuff(x: number, y: number, scale: number): void {
    const i = this.take(PUFF, x, y, PUFF_SECONDS);
    this.scale[i] = scale;
  }

  /**
   * Spawns scraps of paper flying outwards.
   *
   * @param x - World x.
   * @param y - World y (sim y).
   * @param count - How many scraps.
   * @param random - Source of randomness in [0, 1); visual only, so `Math.random` is fine.
   */
  public spawnBits(x: number, y: number, count: number, random: () => number): void {
    for (let n = 0; n < count; n++) {
      const i = this.take(BIT, x, y, BIT_SECONDS);
      const angle = random() * Math.PI * 2;
      const speed = BIT_SPEED * (BIT_MIN_SPEED + random() * (1 - BIT_MIN_SPEED));
      this.vx[i] = Math.cos(angle) * speed;
      this.vy[i] = Math.sin(angle) * speed;
      this.rotation[i] = random() * Math.PI * 2;
      this.spin[i] = (random() - 0.5) * 2 * BIT_SPIN;
      this.scale[i] = 1;
    }
  }

  /**
   * Moves every particle and retires the ones whose time is up.
   *
   * @param dt - Seconds since the last frame.
   */
  public update(dt: number): void {
    for (let i = 0; i < this.capacity; i++) {
      const life = this.life[i] ?? 0;
      if (life <= 0) {
        continue;
      }
      this.life[i] = life - dt;
      this.x[i] = (this.x[i] ?? 0) + (this.vx[i] ?? 0) * dt;
      this.y[i] = (this.y[i] ?? 0) + (this.vy[i] ?? 0) * dt;
      this.rotation[i] = (this.rotation[i] ?? 0) + (this.spin[i] ?? 0) * dt;
    }
  }

  /**
   * Adds every live particle to a sprite layer.
   *
   * @param layer - The layer to draw into.
   * @param puff - Frame of the puff sprite.
   * @param bit - Frame of the paper-bit sprite.
   */
  public draw(layer: SpriteLayer, puff: Frame, bit: Frame): void {
    for (let i = 0; i < this.capacity; i++) {
      const life = this.life[i] ?? 0;
      if (life <= 0) {
        continue;
      }
      const t = life / (this.maxLife[i] ?? 1);
      if (this.kind[i] === PUFF) {
        // A puff grows while it fades.
        const grow = (this.scale[i] ?? 1) * (1.8 - t * 0.8);
        layer.push(puff, this.x[i] ?? 0, this.y[i] ?? 0, grow, grow, 0, t);
      } else {
        layer.push(bit, this.x[i] ?? 0, this.y[i] ?? 0, 1, 1, this.rotation[i] ?? 0, t);
      }
    }
  }

  /**
   * Claims the next slot (overwriting the oldest) and sets the shared fields.
   *
   * @param kind - Particle kind.
   * @param x - World x.
   * @param y - World y.
   * @param seconds - Lifetime.
   * @returns The slot index.
   */
  private take(kind: number, x: number, y: number, seconds: number): number {
    const i = this.next;
    this.next = (this.next + 1) % this.capacity;
    this.kind[i] = kind;
    this.x[i] = x;
    this.y[i] = y;
    this.vx[i] = 0;
    this.vy[i] = 0;
    this.rotation[i] = 0;
    this.spin[i] = 0;
    this.life[i] = seconds;
    this.maxLife[i] = seconds;
    return i;
  }
}
