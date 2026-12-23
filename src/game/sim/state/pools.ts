import { SlotAllocator } from './slots';

/** Value of `EnemyPool.target` when no living player exists to chase. */
export const NO_TARGET = 255;

/**
 * Teammates. Plain typed arrays (struct of arrays) so 300+ enemies cost no per-entity objects and
 * the renderer can copy positions straight into instance buffers. `prevX/prevY` hold the position
 * at the start of the tick for interpolation on high refresh displays.
 */
export class EnemyPool extends SlotAllocator {
  /** Index into `ENEMY_IDS`. */
  public readonly kind: Uint8Array;
  public readonly x: Float32Array;
  public readonly y: Float32Array;
  public readonly prevX: Float32Array;
  public readonly prevY: Float32Array;
  public readonly hp: Float32Array;
  /** Player index being chased, or `NO_TARGET`. */
  public readonly target: Uint8Array;
  /** Knockback velocity in world units per second; it decays every tick. */
  public readonly knockX: Float32Array;
  public readonly knockY: Float32Array;
  /** Seconds before an orbiting body can hit this teammate again. */
  public readonly hitCooldown: Float32Array;

  /**
   * Creates the pool.
   *
   * @param capacity - Maximum simultaneous enemies.
   */
  public constructor(capacity: number) {
    super(capacity);
    this.kind = new Uint8Array(capacity);
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.prevX = new Float32Array(capacity);
    this.prevY = new Float32Array(capacity);
    this.hp = new Float32Array(capacity);
    this.target = new Uint8Array(capacity);
    this.knockX = new Float32Array(capacity);
    this.knockY = new Float32Array(capacity);
    this.hitCooldown = new Float32Array(capacity);
  }
}

/** Code projectiles in flight. */
export class ProjectilePool extends SlotAllocator {
  public readonly x: Float32Array;
  public readonly y: Float32Array;
  public readonly prevX: Float32Array;
  public readonly prevY: Float32Array;
  public readonly vx: Float32Array;
  public readonly vy: Float32Array;
  /** Seconds until it expires. */
  public readonly life: Float32Array;
  public readonly damage: Float32Array;
  public readonly radius: Float32Array;
  /** Enemies it can still pass through before it stops. */
  public readonly pierceLeft: Uint8Array;
  /** Enemy slot hit last, so one projectile never hits the same enemy twice in a row. */
  public readonly lastHit: Int32Array;
  /** Player index that fired it. */
  public readonly owner: Uint8Array;

  /**
   * Creates the pool.
   *
   * @param capacity - Maximum simultaneous projectiles.
   */
  public constructor(capacity: number) {
    super(capacity);
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.prevX = new Float32Array(capacity);
    this.prevY = new Float32Array(capacity);
    this.vx = new Float32Array(capacity);
    this.vy = new Float32Array(capacity);
    this.life = new Float32Array(capacity);
    this.damage = new Float32Array(capacity);
    this.radius = new Float32Array(capacity);
    this.pierceLeft = new Uint8Array(capacity);
    this.lastHit = new Int32Array(capacity);
    this.owner = new Uint8Array(capacity);
  }
}

/** Story points, coffees, magnets and chests lying on the floor. */
export class PickupPool extends SlotAllocator {
  public readonly x: Float32Array;
  public readonly y: Float32Array;
  public readonly prevX: Float32Array;
  public readonly prevY: Float32Array;
  /** Index into `PICKUP_KIND_IDS`. */
  public readonly kind: Uint8Array;
  /** Story points it is worth (gems only). */
  public readonly value: Float32Array;
  /** 1 once it has started flying toward a player; it never stops. */
  public readonly magnet: Uint8Array;

  /**
   * Creates the pool.
   *
   * @param capacity - Maximum simultaneous pickups.
   */
  public constructor(capacity: number) {
    super(capacity);
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.prevX = new Float32Array(capacity);
    this.prevY = new Float32Array(capacity);
    this.kind = new Uint8Array(capacity);
    this.value = new Float32Array(capacity);
    this.magnet = new Uint8Array(capacity);
  }
}
