import { CAPACITY, ENEMIES, PICKUP_KIND, TICK_DT, stageDef } from '@/game/content';
import type { SimEvent, World } from '@/game/sim';
import { at } from '@/lib';
import type { CanvasTexture } from 'three';
import { SpriteLayer } from '../instancing/spriteLayer';
import { FloatingNumbers } from '../vfx/numbers';
import { ParticlePool } from '../vfx/particles';
import { interpolate } from './camera';
import { CHARACTER_SPRITES, CharacterBatch, MAX_CHARACTERS } from './characterBatch';
import type { FrameTable } from './frames';
import { forEachProp } from './props';

/** Back-to-front draw order of every layer; the floor (0) and vignette (7) are drawn elsewhere. */
export const LAYER_ORDER = {
  props: 1,
  shadows: 2,
  pickups: 3,
  characters: 4,
  projectiles: 5,
  effects: 6,
  hud: 8,
  numbers: 9,
} as const;

const MAX_PROPS = 160;
const MAX_PLAYERS = 2;
const MAX_PARTICLES = 384;
/** Floating damage numbers shown at once. */
const MAX_NUMBERS = 48;
/** A projectile is drawn once plus this many fading copies behind it, to give it a trail. */
const TRAIL_COPIES = 2;
/** Seconds the red hurt flash lasts after the player is hit. */
const HURT_SECONDS = 0.3;
/** Paper scraps thrown out per closed task. */
const BITS_PER_KILL = 5;
/** How far below the player the HP bar sits, in world units. */
const HP_BAR_OFFSET = 1.7;
/** HP fraction below which the bar turns orange. */
const LOW_HP = 0.35;
/** A hit this big is shown larger and in gold. */
const BIG_HIT = 30;
/** Seconds between dust puffs behind the walking player. */
const DUST_INTERVAL = 0.09;
/** The player has to be this fast (world units per second) to kick up dust. */
const DUST_MIN_SPEED = 1.5;
/** Gems worth this many story points or more are drawn as the cyan and pink tiers. */
const MID_GEM = 3;
const BIG_GEM = 8;
/** Props keep this far from the wall, in world units. */
const PROP_WALL_GAP = 2;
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
 * Turns simulation state into sprites: props, shadows, pickups, characters, projectiles (with
 * trails), effects, damage numbers and the HP bar. It only reads the sim.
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
  private readonly numbers: SpriteLayer;
  private readonly particles = new ParticlePool(MAX_PARTICLES);
  private readonly floating = new FloatingNumbers(MAX_NUMBERS);
  private readonly batch: CharacterBatch;
  private hurt = 0;
  private clock = 0;
  private dustTimer = 0;
  private showNumbers = true;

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
    this.characters = new SpriteLayer(CHARACTER_SPRITES, texture, LAYER_ORDER.characters);
    this.projectiles = new SpriteLayer(
      CAPACITY.projectiles * (1 + TRAIL_COPIES),
      texture,
      LAYER_ORDER.projectiles,
    );
    this.effects = new SpriteLayer(MAX_PARTICLES, texture, LAYER_ORDER.effects);
    this.hud = new SpriteLayer(MAX_PLAYERS * 2, texture, LAYER_ORDER.hud);
    // Each number is up to a handful of digits, so give the layer room for them all.
    this.numbers = new SpriteLayer(MAX_NUMBERS * 6, texture, LAYER_ORDER.numbers);
    this.layers = [
      this.props,
      this.shadows,
      this.pickups,
      this.characters,
      this.projectiles,
      this.effects,
      this.hud,
      this.numbers,
    ];
    this.batch = new CharacterBatch(frames, (x, y, amount) => {
      this.floating.spawn(x, y - 0.4, amount, amount >= BIG_HIT);
    });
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
   * Turns floating damage numbers on or off.
   *
   * @param visible - True to show them.
   */
  public setDamageNumbers(visible: boolean): void {
    this.showNumbers = visible;
  }

  /**
   * Reacts to a sim event with visual effects (kill puffs, rings, hurt flash).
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
    this.batch.update(world, dt);
    this.drawProps(bounds, stageDef(world.stage).arenaHalf, world.stage);
    this.batch.collect(world, alpha, dt);
    this.batch.drawShadows(this.shadows);
    this.drawPickups(world, alpha);
    this.batch.draw(this.characters, this.clock);
    this.drawProjectiles(world, alpha);
    this.kickUpDust(world, alpha, dt);
    this.particles.update(dt);
    this.particles.draw(this.effects, this.frames);
    this.floating.update(dt);
    if (this.showNumbers) {
      this.floating.draw(this.numbers, this.frames.digits);
    }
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
   * Adds the props that are on screen.
   *
   * @param bounds - The visible part of the world.
   * @param half - Half the room size.
   * @param stage - Stage index, which rearranges the furniture.
   */
  private drawProps(bounds: Bounds, half: number, stage: number): void {
    forEachProp(
      bounds.minX,
      bounds.maxX,
      bounds.minY,
      bounds.maxY,
      (kind, x, y) => {
        // Furniture only stands inside the room, a little way from the wall.
        if (Math.abs(x) < half - PROP_WALL_GAP && Math.abs(y) < half - PROP_WALL_GAP) {
          this.props.push(this.frames.props[kind], x, y);
        }
      },
      stage,
    );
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
      const kind = at(pickups.kind, i);
      const value = at(pickups.value, i);
      let frame = this.frames.gems[value >= BIG_GEM ? 2 : value >= MID_GEM ? 1 : 0];
      let size = pulse;
      if (kind === PICKUP_KIND.coffee) {
        frame = this.frames.coffee;
      } else if (kind === PICKUP_KIND.magnet) {
        frame = this.frames.magnet;
      } else if (kind === PICKUP_KIND.chest) {
        frame = this.frames.chest;
        size = 1.5 * pulse;
      }
      this.pickups.push(
        frame,
        interpolate(at(pickups.prevX, i), at(pickups.x, i), alpha),
        interpolate(at(pickups.prevY, i), at(pickups.y, i), alpha),
        size,
        size,
      );
    }
  }

  /**
   * Adds the flying code snippets, turned to face where they are going, each with two fading
   * copies behind it so a fast shot leaves a streak.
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
      const x = interpolate(at(projectiles.prevX, i), at(projectiles.x, i), alpha);
      const y = interpolate(at(projectiles.prevY, i), at(projectiles.y, i), alpha);
      const vx = at(projectiles.vx, i);
      const vy = at(projectiles.vy, i);
      const angle = Math.atan2(vy, vx);
      for (let t = TRAIL_COPIES; t >= 1; t--) {
        const behind = t * 1.6 * TICK_DT;
        const fade = 0.34 / t;
        this.projectiles.push(
          glyph,
          x - vx * behind,
          y - vy * behind,
          1 - t * 0.12,
          1 - t * 0.12,
          angle,
          fade,
        );
      }
      this.projectiles.push(glyph, x, y, 1, 1, angle);
    }
  }

  /**
   * Kicks up small puffs of dust behind the player while they walk.
   *
   * @param world - The simulation.
   * @param alpha - Position between the last two ticks.
   * @param dt - Seconds since the last frame.
   */
  private kickUpDust(world: World, alpha: number, dt: number): void {
    const player = world.players[0];
    const speed = CharacterBatch.playerSpeed(world);
    if (!player || speed < DUST_MIN_SPEED) {
      this.dustTimer = 0;
      return;
    }
    this.dustTimer -= dt;
    if (this.dustTimer > 0) {
      return;
    }
    this.dustTimer = DUST_INTERVAL;
    const dx = (player.x - player.prevX) / (speed * TICK_DT);
    const dy = (player.y - player.prevY) / (speed * TICK_DT);
    this.particles.spawnDust(
      interpolate(player.prevX, player.x, alpha) - dx * 0.5,
      interpolate(player.prevY, player.y, alpha) - dy * 0.5 + 0.3,
      0.55,
    );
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
