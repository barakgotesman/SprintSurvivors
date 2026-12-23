import { CAPACITY, ENEMIES, ENEMY_DEFS, PLAYER, TICK_DT, WEAPONS } from '@/game/content';
import { orbitBodyPosition } from '@/game/sim';
import type { SimEvent, World } from '@/game/sim';
import { at } from '@/lib';
import { SpriteLayer } from '../instancing/spriteLayer';
import type { CanvasTexture } from 'three';
import { directionIndex } from '../sprites';
import type { Frame } from '../sprites';
import { ParticlePool } from '../vfx/particles';
import { interpolate } from './camera';
import type { FrameTable } from './frames';
import { forEachProp } from './props';
import { sortByKey } from './sort';

/** Back-to-front draw order of every layer; the floor (0) and vignette (7) are drawn elsewhere. */
export const LAYER_ORDER = {
  props: 1,
  shadows: 2,
  pickups: 3,
  characters: 4,
  projectiles: 5,
  effects: 6,
  hud: 8,
} as const;

const MAX_PROPS = 160;
const MAX_PLAYERS = 2;
/** Most orbiting bodies drawn at once (three per weapon at its top level, per player). */
const MAX_ORBIT_BODIES = 12;
const MAX_CHARACTERS = CAPACITY.enemies + MAX_PLAYERS + MAX_ORBIT_BODIES;
const MAX_PARTICLES = 384;
/** Seconds a teammate flashes white after being hit. */
const FLASH_SECONDS = 0.08;
/** Seconds the red hurt flash lasts after the player is hit. */
const HURT_SECONDS = 0.3;
/** Paper scraps thrown out per closed task. */
const BITS_PER_KILL = 5;
/** Shadow width as a multiple of the character's body radius. */
const SHADOW_PER_RADIUS = 2.7;
/** How far below the player the HP bar sits, in world units. */
const HP_BAR_OFFSET = 1.7;
/** HP fraction below which the bar turns orange. */
const LOW_HP = 0.35;
/** Minimum movement per tick that counts as "the player is walking". */
const WALK_EPSILON = 1e-4;
/** Characters breathe by this fraction of their size. */
const BREATHE = 0.025;
/** Extra world units drawn beyond the screen edge so nothing pops in. */
const VIEW_MARGIN = 4;

/** Visible part of the world, in world units. */
export interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

/**
 * Turns simulation state into sprites: props, shadows, pickups, characters (sorted so lower ones
 * overlap higher ones), projectiles, effects and the HP bar. It only reads the sim.
 */
export class EntityDrawer {
  public readonly layers: readonly SpriteLayer[];
  private readonly props: SpriteLayer;
  private readonly shadows: SpriteLayer;
  private readonly pickups: SpriteLayer;
  private readonly characters: SpriteLayer;
  private readonly projectiles: SpriteLayer;
  private readonly effects: SpriteLayer;
  private readonly hud: SpriteLayer;
  private readonly particles = new ParticlePool(MAX_PARTICLES);
  /** Last seen HP per enemy slot, to notice hits without any help from the sim. */
  private readonly lastHp = new Float32Array(CAPACITY.enemies);
  private readonly flash = new Float32Array(CAPACITY.enemies);
  private readonly itemX = new Float32Array(MAX_CHARACTERS);
  private readonly itemY = new Float32Array(MAX_CHARACTERS);
  private readonly itemShadow = new Float32Array(MAX_CHARACTERS);
  private readonly itemFlash = new Float32Array(MAX_CHARACTERS);
  private readonly itemFrame: (Frame | undefined)[] = new Array<Frame | undefined>(MAX_CHARACTERS);
  private readonly order = new Int32Array(MAX_CHARACTERS);
  private itemCount = 0;
  private readonly bodyPoint = { x: 0, y: 0 };
  private playerHeading = 0;
  private hurt = 0;
  private clock = 0;

  /**
   * Creates the drawer and its sprite layers.
   *
   * @param texture - The shared atlas texture.
   * @param frames - Every frame the drawer uses.
   * @param random - Visual-only randomness (particles).
   */
  public constructor(
    texture: CanvasTexture,
    private readonly frames: FrameTable,
    private readonly random: () => number,
  ) {
    this.props = new SpriteLayer(MAX_PROPS, texture, LAYER_ORDER.props);
    this.shadows = new SpriteLayer(MAX_CHARACTERS, texture, LAYER_ORDER.shadows);
    this.pickups = new SpriteLayer(CAPACITY.pickups, texture, LAYER_ORDER.pickups);
    this.characters = new SpriteLayer(MAX_CHARACTERS, texture, LAYER_ORDER.characters);
    this.projectiles = new SpriteLayer(CAPACITY.projectiles, texture, LAYER_ORDER.projectiles);
    this.effects = new SpriteLayer(MAX_PARTICLES, texture, LAYER_ORDER.effects);
    this.hud = new SpriteLayer(MAX_PLAYERS * 2, texture, LAYER_ORDER.hud);
    this.layers = [
      this.props,
      this.shadows,
      this.pickups,
      this.characters,
      this.projectiles,
      this.effects,
      this.hud,
    ];
  }

  /**
   * Red-flash strength for the screen edge, 0 to 1.
   *
   * @returns The current hurt strength.
   */
  public get hurtStrength(): number {
    return Math.min(1, this.hurt / HURT_SECONDS);
  }

  /**
   * Reacts to a sim event with visual effects (kill puffs, hurt flash).
   *
   * @param event - The event.
   */
  public handleEvent(event: SimEvent): void {
    if (event.type === 'enemyKilled') {
      this.particles.spawnPuff(event.x, event.y, ENEMIES[event.enemy].radius * 2.2);
      this.particles.spawnBits(event.x, event.y, BITS_PER_KILL, this.random);
    } else if (event.type === 'playerHit') {
      this.hurt = HURT_SECONDS;
    } else if (event.type === 'shockwave') {
      this.particles.spawnRing(event.x, event.y, event.radius, false);
    } else if (event.type === 'zoneStrike') {
      this.particles.spawnRing(event.x, event.y, event.radius, true);
      this.particles.spawnPuff(event.x, event.y, event.radius * 1.4);
    }
  }

  /**
   * Fills every layer for one frame.
   *
   * @param world - The simulation to draw (read-only).
   * @param alpha - Position between the last two ticks, 0 to 1.
   * @param dt - Seconds since the last frame.
   * @param bounds - The visible part of the world.
   */
  public draw(world: World, alpha: number, dt: number, bounds: Bounds): void {
    this.clock += dt;
    this.hurt = Math.max(0, this.hurt - dt);
    for (const layer of this.layers) {
      layer.begin();
    }
    this.updateFlash(world, dt);
    this.drawProps(bounds);
    this.collectCharacters(world, alpha);
    this.drawShadows();
    this.drawPickups(world, alpha);
    this.drawCharacters();
    this.drawProjectiles(world, alpha);
    this.particles.update(dt);
    this.particles.draw(this.effects, this.frames);
    this.drawHud(world, alpha);
    for (const layer of this.layers) {
      layer.end();
    }
  }

  /** Frees every layer. */
  public dispose(): void {
    for (const layer of this.layers) {
      layer.dispose();
    }
  }

  /**
   * Starts a white flash on enemies whose HP dropped since the last frame.
   *
   * @param world - The simulation.
   * @param dt - Seconds since the last frame.
   */
  private updateFlash(world: World, dt: number): void {
    const { enemies } = world;
    for (let i = 0; i < enemies.highWater; i++) {
      if (enemies.alive[i] === 0) {
        this.lastHp[i] = 0;
        this.flash[i] = 0;
        continue;
      }
      const hp = at(enemies.hp, i);
      if (hp < at(this.lastHp, i) - 1e-6) {
        this.flash[i] = FLASH_SECONDS;
      }
      this.lastHp[i] = hp;
      this.flash[i] = Math.max(0, at(this.flash, i) - dt);
    }
  }

  /**
   * Adds the props that are on screen.
   *
   * @param bounds - The visible part of the world.
   */
  private drawProps(bounds: Bounds): void {
    forEachProp(bounds.minX, bounds.maxX, bounds.minY, bounds.maxY, (kind, x, y) => {
      this.props.push(this.frames.props[kind], x, y);
    });
  }

  /**
   * Gathers every character (teammates and players) with its interpolated position, frame and
   * flash, then sorts them from the top of the screen to the bottom.
   *
   * @param world - The simulation.
   * @param alpha - Position between the last two ticks.
   */
  private collectCharacters(world: World, alpha: number): void {
    const { enemies, players } = world;
    let n = 0;
    for (let i = 0; i < enemies.highWater; i++) {
      if (enemies.alive[i] === 0) {
        continue;
      }
      const x = interpolate(at(enemies.prevX, i), at(enemies.x, i), alpha);
      const y = interpolate(at(enemies.prevY, i), at(enemies.y, i), alpha);
      const target = players[at(enemies.target, i)];
      const heading = target ? Math.atan2(target.y - y, target.x - x) : 0;
      const kind = at(enemies.kind, i);
      this.setItem(n, x, y, this.frames.enemies[kind]?.[directionIndex(heading)]);
      this.itemShadow[n] = (ENEMY_DEFS[kind]?.radius ?? 0) * SHADOW_PER_RADIUS;
      this.itemFlash[n] = at(this.flash, i) > 0 ? 1 : 0;
      n++;
    }
    for (const player of players) {
      if (!player.alive) {
        continue;
      }
      const x = interpolate(player.prevX, player.x, alpha);
      const y = interpolate(player.prevY, player.y, alpha);
      if (Math.hypot(player.x - player.prevX, player.y - player.prevY) > WALK_EPSILON) {
        this.playerHeading = Math.atan2(player.y - player.prevY, player.x - player.prevX);
      }
      this.setItem(n, x, y, this.frames.player[directionIndex(this.playerHeading)]);
      this.itemShadow[n] = PLAYER.radius * SHADOW_PER_RADIUS * 1.5;
      this.itemFlash[n] = 0;
      n++;
    }
    n = this.collectOrbitBodies(world, alpha, n);
    this.itemCount = n;
    sortByKey(this.order, n, this.itemY);
  }

  /**
   * Adds the Rubber Ducks circling each player, using the same positions the sim hits with.
   *
   * @param world - The simulation.
   * @param alpha - Position between the last two ticks.
   * @param start - Index of the next free item.
   * @returns The index of the next free item after the ducks.
   */
  private collectOrbitBodies(world: World, alpha: number, start: number): number {
    let n = start;
    for (const player of world.players) {
      if (!player.alive) {
        continue;
      }
      const cx = interpolate(player.prevX, player.x, alpha);
      const cy = interpolate(player.prevY, player.y, alpha);
      for (const slot of player.weapons) {
        const def = WEAPONS[slot.id];
        const level = def.behavior === 'orbit' ? def.levels[slot.level - 1] : undefined;
        if (!level) {
          continue;
        }
        // The phase advanced during the last tick, so step back by the unfinished part of it.
        const phase = slot.phase - level.speed * TICK_DT * (1 - alpha);
        for (let i = 0; i < level.count && n < MAX_CHARACTERS; i++) {
          orbitBodyPosition(cx, cy, phase, level, i, this.bodyPoint);
          this.setItem(n, this.bodyPoint.x, this.bodyPoint.y, this.frames.duck);
          this.itemShadow[n] = level.bodyRadius * 2.4;
          this.itemFlash[n] = 0;
          n++;
        }
      }
    }
    return n;
  }

  /**
   * Records one character in the item arrays.
   *
   * @param n - Item index.
   * @param x - World x.
   * @param y - World y.
   * @param frame - Sprite frame to draw.
   */
  private setItem(n: number, x: number, y: number, frame: Frame | undefined): void {
    this.itemX[n] = x;
    this.itemY[n] = y;
    this.itemFrame[n] = frame;
    this.order[n] = n;
  }

  /** Adds a soft shadow under every character. */
  private drawShadows(): void {
    const { shadow } = this.frames;
    for (let n = 0; n < this.itemCount; n++) {
      const scale = at(this.itemShadow, n) / shadow.width;
      this.shadows.push(shadow, at(this.itemX, n), at(this.itemY, n) + 0.08, scale, scale);
    }
  }

  /** Adds the characters in top-to-bottom order, so lower ones overlap higher ones. */
  private drawCharacters(): void {
    for (let k = 0; k < this.itemCount; k++) {
      const n = at(this.order, k);
      const frame = this.itemFrame[n];
      if (!frame) {
        continue;
      }
      const breathe = 1 + Math.sin(this.clock * 12 + n * 2) * BREATHE;
      this.characters.push(
        frame,
        at(this.itemX, n),
        at(this.itemY, n),
        breathe,
        breathe,
        0,
        1,
        at(this.itemFlash, n),
      );
    }
  }

  /**
   * Adds the story-point gems, gently pulsing.
   *
   * @param world - The simulation.
   * @param alpha - Position between the last two ticks.
   */
  private drawPickups(world: World, alpha: number): void {
    const { pickups } = world;
    for (let i = 0; i < pickups.highWater; i++) {
      if (pickups.alive[i] === 0) {
        continue;
      }
      const pulse = 1 + Math.sin(this.clock * 6 + i) * 0.08;
      this.pickups.push(
        this.frames.gem,
        interpolate(at(pickups.prevX, i), at(pickups.x, i), alpha),
        interpolate(at(pickups.prevY, i), at(pickups.y, i), alpha),
        pulse,
        pulse,
      );
    }
  }

  /**
   * Adds the flying code snippets, turned to face where they are going.
   *
   * @param world - The simulation.
   * @param alpha - Position between the last two ticks.
   */
  private drawProjectiles(world: World, alpha: number): void {
    const { projectiles } = world;
    const glyphs = this.frames.glyphs;
    for (let i = 0; i < projectiles.highWater; i++) {
      const glyph = glyphs[i % glyphs.length];
      if (projectiles.alive[i] === 0 || !glyph) {
        continue;
      }
      this.projectiles.push(
        glyph,
        interpolate(at(projectiles.prevX, i), at(projectiles.x, i), alpha),
        interpolate(at(projectiles.prevY, i), at(projectiles.y, i), alpha),
        1,
        1,
        Math.atan2(at(projectiles.vy, i), at(projectiles.vx, i)),
      );
    }
  }

  /**
   * Adds the HP capsule under the first living player.
   *
   * @param world - The simulation.
   * @param alpha - Position between the last two ticks.
   */
  private drawHud(world: World, alpha: number): void {
    const player = world.players[0];
    if (!player?.alive) {
      return;
    }
    const x = interpolate(player.prevX, player.x, alpha);
    const y = interpolate(player.prevY, player.y, alpha) + HP_BAR_OFFSET;
    const fraction = Math.max(0, Math.min(1, player.hp / player.maxHp));
    const fill = fraction < LOW_HP ? this.frames.hpLow : this.frames.hpFill;
    this.hud.push(this.frames.hpBack, x, y);
    // The fill is stretched from its left edge so it shrinks towards the left as HP drops.
    this.hud.push(fill, x - (this.frames.hpFill.width * (1 - fraction)) / 2, y, fraction, 1);
  }

  /**
   * The area the camera sees, grown by a margin.
   *
   * @param x - Camera x.
   * @param y - Camera y.
   * @param width - View width in world units.
   * @param height - View height in world units.
   * @returns The bounds to draw props within.
   */
  public static boundsAround(x: number, y: number, width: number, height: number): Bounds {
    return {
      minX: x - width / 2 - VIEW_MARGIN,
      maxX: x + width / 2 + VIEW_MARGIN,
      minY: y - height / 2 - VIEW_MARGIN,
      maxY: y + height / 2 + VIEW_MARGIN,
    };
  }
}
