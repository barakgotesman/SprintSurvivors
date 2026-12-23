import { CAPACITY, ENEMY_DEFS, ENEMY_IDS, PASSIVE_IDS, TICK_DT, WEAPONS } from '@/game/content';
import { orbitBodyPosition } from '@/game/sim';
import type { World } from '@/game/sim';
import { at } from '@/lib';
import type { SpriteLayer } from '../instancing/spriteLayer';
import { DESIGN_UNITS_PER_WORLD_UNIT, posePart } from '../sprites';
import type { Frame, Motion, PartDef, PartPose } from '../sprites';
import { interpolate } from './camera';
import type { FrameTable, RigFrames } from './frames';
import { sortByKey } from './sort';

const MAX_PLAYERS = 2;
/** Most orbiting bodies drawn at once (three per weapon at its top level, per player). */
const MAX_ORBIT_BODIES = 12;
/** Most characters drawn at once: teammates, players and orbiting ducks. */
export const MAX_CHARACTERS = CAPACITY.enemies + MAX_PLAYERS + MAX_ORBIT_BODIES;
/** Most sprites a teammate puppet is made of (legs, pack, torso, card, head). */
export const MAX_TEAMMATE_PARTS = 8;
/** Most sprites the player puppet is made of: the body plus every upgrade shown on the desk. */
export const MAX_PLAYER_PARTS = 24;
/** Capacity of the character sprite layer. */
export const CHARACTER_SPRITES =
  CAPACITY.enemies * MAX_TEAMMATE_PARTS + MAX_PLAYERS * MAX_PLAYER_PARTS + MAX_ORBIT_BODIES;
/** Position of each passive in `PlayerState.passives`, for looking up gear levels by id. */
const PASSIVE_INDEX: ReadonlyMap<string, number> = new Map(PASSIVE_IDS.map((id, i) => [id, i]));

/** Seconds a teammate flashes white (and pops bigger) after being hit. */
const FLASH_SECONDS = 0.08;
/** How much bigger a teammate gets at the moment of a hit. */
const HIT_POP = 0.2;
/** Seconds a new teammate takes to pop into the world. */
const SPAWN_SECONDS = 0.28;
/** Walk-cycle speed per unit of movement speed, in radians per second per world unit per second. */
const STRIDE_PER_SPEED = 3.4;
/** The slowest and fastest a stride cycle runs, in radians per second. */
const MIN_STRIDE = 4;
const MAX_STRIDE = 16;
/** Minimum movement per tick that counts as "the player is walking". */
const WALK_EPSILON = 1e-4;
/** How quickly the walk amount eases toward its target, per second. */
const WALK_EASE = 10;
/** A teammate this close to its target stops walking and pesters instead (world units). */
const PESTER_RANGE = 1.6;
/** How far below the logical position the feet are drawn, so the hit circle sits at body height. */
const FEET_DROP = 0.95;
/** The player is a little taller than a teammate, so their feet sit a touch lower. */
const PLAYER_FEET_DROP = 1.05;
/** Sideways distance before a character turns around, so it does not flicker when lined up. */
const TURN_MARGIN = 0.12;
/** Hits smaller than this are not worth a number. */
const MIN_NUMBER = 0.5;

/** Called when a teammate loses HP, so the drawer can show a damage number. */
export type DamageListener = (x: number, y: number, amount: number) => void;

/**
 * Everything about drawing characters. Each character is a puppet of a few sprites (legs, torso,
 * card, head...) that are posed again every frame: legs step in a walk cycle, the body bobs, the
 * card flaps, and the whole figure turns to face where it is going. The batch also notices hits,
 * ages new teammates, sorts everyone from the top of the screen to the bottom so lower figures
 * overlap higher ones, and draws a soft shadow under each.
 */
export class CharacterBatch {
  /** Last seen HP per enemy slot, to notice hits without any help from the sim. */
  private readonly lastHp = new Float32Array(CAPACITY.enemies);
  private readonly flash = new Float32Array(CAPACITY.enemies);
  /** Seconds since each teammate appeared. */
  private readonly age = new Float32Array(CAPACITY.enemies);
  /** Each teammate's walk-cycle angle, how far it is walking, and which way it faces. */
  private readonly stride = new Float32Array(CAPACITY.enemies);
  private readonly walkAmount = new Float32Array(CAPACITY.enemies);
  private readonly pester = new Float32Array(CAPACITY.enemies);
  private readonly facing = new Float32Array(CAPACITY.enemies);
  private readonly itemX = new Float32Array(MAX_CHARACTERS);
  private readonly itemY = new Float32Array(MAX_CHARACTERS);
  private readonly itemShadow = new Float32Array(MAX_CHARACTERS);
  private readonly itemFlash = new Float32Array(MAX_CHARACTERS);
  private readonly itemScale = new Float32Array(MAX_CHARACTERS);
  private readonly itemFacing = new Float32Array(MAX_CHARACTERS);
  /** Each item's passive levels, MAX_CHARACTERS rows of one slot per passive (players only). */
  private readonly itemGear = new Uint8Array(MAX_CHARACTERS * PASSIVE_IDS.length);
  private readonly itemPhase = new Float32Array(MAX_CHARACTERS);
  private readonly itemWalk = new Float32Array(MAX_CHARACTERS);
  private readonly itemPester = new Float32Array(MAX_CHARACTERS);
  private readonly itemRig: (RigFrames | undefined)[] = new Array<RigFrames | undefined>(
    MAX_CHARACTERS,
  );
  private readonly itemFrame: (Frame | undefined)[] = new Array<Frame | undefined>(MAX_CHARACTERS);
  private readonly order = new Int32Array(MAX_CHARACTERS);
  private readonly bodyPoint = { x: 0, y: 0 };
  private readonly pose: PartPose = { x: 0, y: 0, rotation: 0, stretch: 1 };
  private readonly motion = { phase: 0, walk: 0, clock: 0, pester: 0 };
  private itemCount = 0;
  private playerStride = 0;
  private playerWalk = 0;
  private playerFacing = 1;

  /**
   * Creates the batch.
   *
   * @param frames - Every frame the renderer uses.
   * @param onDamage - Called with the position and size of every hit on a teammate.
   */
  public constructor(
    private readonly frames: FrameTable,
    private readonly onDamage: DamageListener,
  ) {}

  /**
   * How fast the first player is moving, for dust and similar effects.
   *
   * @param world - The simulation.
   * @returns Speed in world units per second.
   */
  public static playerSpeed(world: World): number {
    const player = world.players[0];
    if (!player?.alive) {
      return 0;
    }
    return Math.hypot(player.x - player.prevX, player.y - player.prevY) / TICK_DT;
  }

  /**
   * Notices hits and new teammates, and advances every teammate's walk cycle and timers.
   *
   * @param world - The simulation.
   * @param dt - Seconds since the last frame.
   */
  public update(world: World, dt: number): void {
    const { enemies } = world;
    for (let i = 0; i < enemies.highWater; i++) {
      if (enemies.alive[i] === 0) {
        this.lastHp[i] = 0;
        this.flash[i] = 0;
        continue;
      }
      this.trackHealth(world, i);
      this.trackMotion(world, i, dt);
      this.flash[i] = Math.max(0, at(this.flash, i) - dt);
      this.age[i] = at(this.age, i) + dt;
    }
  }

  /**
   * Starts the pop-in for a new teammate and the flash (and a damage number) for a hit one.
   *
   * @param world - The simulation.
   * @param i - The enemy slot.
   */
  private trackHealth(world: World, i: number): void {
    const { enemies } = world;
    const hp = at(enemies.hp, i);
    const before = at(this.lastHp, i);
    if (before === 0) {
      // A slot that was empty last frame: a new teammate, so start its pop-in and spread the walk
      // cycles out so the crowd does not step in unison.
      this.age[i] = 0;
      this.stride[i] = i * 1.37;
      this.facing[i] = 1;
    } else if (hp < before - 1e-6) {
      this.flash[i] = FLASH_SECONDS;
      if (before - hp >= MIN_NUMBER) {
        this.onDamage(at(enemies.x, i), at(enemies.y, i), before - hp);
      }
    }
    this.lastHp[i] = hp;
  }

  /**
   * Advances one teammate's walk cycle, and decides whether it is walking or pestering the player.
   *
   * @param world - The simulation.
   * @param i - The enemy slot.
   * @param dt - Seconds since the last frame.
   */
  private trackMotion(world: World, i: number, dt: number): void {
    const { enemies } = world;
    const target = world.players[at(enemies.target, i)];
    const speed = ENEMY_DEFS[at(enemies.kind, i)]?.speed ?? 0;
    const dx = (target?.x ?? 0) - at(enemies.x, i);
    const dy = (target?.y ?? 0) - at(enemies.y, i);
    const near = target ? Math.hypot(dx, dy) < PESTER_RANGE : false;
    const ease = Math.min(1, WALK_EASE * dt);
    this.walkAmount[i] =
      at(this.walkAmount, i) + ((near ? 0.2 : 1) - at(this.walkAmount, i)) * ease;
    this.pester[i] = at(this.pester, i) + ((near ? 1 : 0) - at(this.pester, i)) * ease;
    const rate = Math.min(MAX_STRIDE, Math.max(MIN_STRIDE, speed * STRIDE_PER_SPEED));
    this.stride[i] = at(this.stride, i) + rate * dt;
    if (Math.abs(dx) > TURN_MARGIN) {
      this.facing[i] = dx > 0 ? 1 : -1;
    }
  }

  /**
   * Gathers every character with its interpolated position, pose inputs and size, then sorts them.
   *
   * @param world - The simulation.
   * @param alpha - Position between the last two ticks.
   * @param dt - Seconds since the last frame (advances the player's walk cycle).
   */
  public collect(world: World, alpha: number, dt: number): void {
    let n = this.collectTeammates(world, alpha);
    n = this.collectPlayers(world, alpha, dt, n);
    n = this.collectOrbitBodies(world, alpha, n);
    this.itemCount = n;
    sortByKey(this.order, n, this.itemY);
  }

  /**
   * Adds a soft shadow under every character.
   *
   * @param layer - The shadow layer.
   */
  public drawShadows(layer: SpriteLayer): void {
    const { shadow } = this.frames;
    for (let n = 0; n < this.itemCount; n++) {
      const scale = at(this.itemShadow, n) / shadow.width;
      layer.push(
        shadow,
        at(this.itemX, n),
        at(this.itemY, n) + this.feetDrop(n),
        scale,
        scale * 0.8,
      );
    }
  }

  /**
   * Adds the characters in top-to-bottom order, each as its posed parts.
   *
   * @param layer - The character layer.
   * @param clock - Seconds since the run started (drives idle and pestering motion).
   */
  public draw(layer: SpriteLayer, clock: number): void {
    for (let k = 0; k < this.itemCount; k++) {
      const n = at(this.order, k);
      const rig = this.itemRig[n];
      if (rig) {
        this.drawPuppet(layer, rig, n, clock);
        continue;
      }
      const frame = this.itemFrame[n];
      if (frame) {
        layer.push(frame, at(this.itemX, n), at(this.itemY, n), 1, 1, 0, 1, at(this.itemFlash, n));
      }
    }
  }

  /**
   * Draws one puppet: every part is posed for the walk cycle and drawn back to front, mirrored when
   * the character faces left.
   *
   * @param layer - The character layer.
   * @param rig - The puppet's parts and frames.
   * @param n - The item index.
   * @param clock - Seconds since the run started.
   */
  private drawPuppet(layer: SpriteLayer, rig: RigFrames, n: number, clock: number): void {
    const facing = at(this.itemFacing, n);
    const size = at(this.itemScale, n);
    const feetX = at(this.itemX, n);
    const feetY = at(this.itemY, n) + this.feetDrop(n);
    const flash = at(this.itemFlash, n);
    this.motion.phase = at(this.itemPhase, n);
    this.motion.walk = at(this.itemWalk, n);
    this.motion.pester = at(this.itemPester, n);
    this.motion.clock = clock + n * 0.7;
    const unit = size / DESIGN_UNITS_PER_WORLD_UNIT;
    for (let i = 0; i < rig.def.parts.length; i++) {
      const part = rig.def.parts[i];
      const frame = rig.frames[i];
      if (!part || !frame || !this.isWorn(n, part)) {
        continue;
      }
      posePart(part, this.motion, this.pose);
      layer.push(
        frame,
        feetX + facing * this.pose.x * unit,
        feetY + this.pose.y * unit,
        facing * size,
        size * this.pose.stretch,
        facing * this.pose.rotation,
        1,
        flash,
      );
    }
  }

  /**
   * Whether a part is visible right now: ordinary parts always are, gear only once the player's
   * matching passive has reached the level it shows at.
   *
   * @param n - The item index.
   * @param part - The part.
   * @returns True when the part should be drawn.
   */
  private isWorn(n: number, part: PartDef): boolean {
    if (!part.gear) {
      return true;
    }
    const slot = PASSIVE_INDEX.get(part.gear.id) ?? 0;
    return at(this.itemGear, n * PASSIVE_IDS.length + slot) >= part.gear.minLevel;
  }

  /**
   * How far below its logical position a character's feet are drawn.
   *
   * @param n - The item index.
   * @returns World units (zero for items that are not puppets, such as ducks).
   */
  private feetDrop(n: number): number {
    const rig = this.itemRig[n];
    if (!rig) {
      return 0.08;
    }
    return rig.def.key === 'player' ? PLAYER_FEET_DROP : FEET_DROP;
  }

  /**
   * Gathers the teammates, with a pop-in while new and a squash while hit.
   *
   * @param world - The simulation.
   * @param alpha - Position between the last two ticks.
   * @returns How many items are filled.
   */
  private collectTeammates(world: World, alpha: number): number {
    const { enemies } = world;
    let n = 0;
    for (let i = 0; i < enemies.highWater; i++) {
      if (enemies.alive[i] === 0) {
        continue;
      }
      const kind = at(enemies.kind, i);
      const rig = this.frames.rigs[ENEMY_IDS[kind] ?? ''];
      const flash = at(this.flash, i);
      this.itemRig[n] = rig;
      this.itemFrame[n] = undefined;
      this.itemX[n] = interpolate(at(enemies.prevX, i), at(enemies.x, i), alpha);
      this.itemY[n] = interpolate(at(enemies.prevY, i), at(enemies.y, i), alpha);
      this.itemShadow[n] = ((rig?.def.width ?? 0) / DESIGN_UNITS_PER_WORLD_UNIT) * 1.1;
      this.itemFlash[n] = flash > 0 ? 1 : 0;
      this.itemScale[n] =
        popIn(at(this.age, i) / SPAWN_SECONDS) * (1 + HIT_POP * (flash / FLASH_SECONDS));
      this.itemFacing[n] = at(this.facing, i) || 1;
      this.itemPhase[n] = at(this.stride, i);
      this.itemWalk[n] = at(this.walkAmount, i);
      this.itemPester[n] = at(this.pester, i);
      this.order[n] = n;
      n++;
    }
    return n;
  }

  /**
   * Gathers the players. The player's stride runs while they move and eases to a stop when they do not.
   *
   * @param world - The simulation.
   * @param alpha - Position between the last two ticks.
   * @param dt - Seconds since the last frame.
   * @param start - Index of the next free item.
   * @returns The index of the next free item.
   */
  private collectPlayers(world: World, alpha: number, dt: number, start: number): number {
    let n = start;
    for (const player of world.players) {
      if (!player.alive) {
        continue;
      }
      const moved = Math.hypot(player.x - player.prevX, player.y - player.prevY);
      const moving = moved > WALK_EPSILON;
      const ease = Math.min(1, WALK_EASE * dt);
      this.playerWalk += ((moving ? 1 : 0) - this.playerWalk) * ease;
      this.playerStride +=
        Math.min(MAX_STRIDE, (moved / TICK_DT) * 1.8 + 1.5) * dt * this.playerWalk;
      if (moving && Math.abs(player.x - player.prevX) > WALK_EPSILON) {
        this.playerFacing = player.x > player.prevX ? 1 : -1;
      }
      this.itemRig[n] = this.frames.rigs.player;
      this.itemFrame[n] = undefined;
      this.itemX[n] = interpolate(player.prevX, player.x, alpha);
      this.itemY[n] = interpolate(player.prevY, player.y, alpha);
      this.itemShadow[n] =
        ((this.frames.rigs.player?.def.width ?? 0) / DESIGN_UNITS_PER_WORLD_UNIT) * 1.05;
      this.itemFlash[n] = 0;
      this.itemScale[n] = 1;
      this.itemFacing[n] = this.playerFacing;
      this.itemPhase[n] = this.playerStride;
      this.itemWalk[n] = this.playerWalk;
      this.itemPester[n] = 0;
      for (let i = 0; i < PASSIVE_IDS.length; i++) {
        this.itemGear[n * PASSIVE_IDS.length + i] = player.passives[i] ?? 0;
      }
      this.order[n] = n;
      n++;
    }
    return n;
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
          this.itemRig[n] = undefined;
          this.itemFrame[n] = this.frames.duck;
          this.itemX[n] = this.bodyPoint.x;
          this.itemY[n] = this.bodyPoint.y;
          this.itemShadow[n] = level.bodyRadius * 2.4;
          this.itemFlash[n] = 0;
          this.order[n] = n;
          n++;
        }
      }
    }
    return n;
  }
}

/**
 * Ease-out-back: a new character grows from nothing, overshoots a little, and settles at full size.
 *
 * @param progress - How far through the pop-in, 0 to 1 (values above 1 mean "done").
 * @returns A scale factor, 0 at the start and 1 once finished.
 */
export function popIn(progress: number): number {
  if (progress >= 1) {
    return 1;
  }
  const t = Math.max(0, progress) - 1;
  return 1 + 2.70158 * t * t * t + 1.70158 * t * t;
}

/** A pose type re-exported so callers can build motions without reaching into the sprite internals. */
export type { Motion };
