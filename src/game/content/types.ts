/** A teammate type. Pure data: the sim reads it, the renderer picks a look by id. */
export interface EnemyDef {
  /** Key into `strings/teammates` for the display name. */
  readonly nameKey: string;
  readonly hp: number;
  /** World units per second at the start of the run. */
  readonly speed: number;
  /** Body radius in world units. */
  readonly radius: number;
  /** Damage dealt to a player on contact. */
  readonly contactDamage: number;
  /** Story points dropped when the task is closed. */
  readonly points: number;
  /** True for a stage boss: it walks in once the stage timer runs out, and closing it clears the stage. */
  readonly boss?: boolean;
}

/** One stage of the sprint: its own room, its own teammates, a boss at the end and a bigger payout. */
export interface StageDef {
  /** Key into `strings/ui` stages for the display name. */
  readonly nameKey: string;
  /** Seconds of regular waves before the boss walks in. */
  readonly seconds: number;
  /** Half the width (and height) of the square room, in world units. */
  readonly arenaHalf: number;
  /** Relative spawn weights by teammate id. */
  readonly weights: Readonly<Record<string, number>>;
  /** Multiplier on the spawn interval (below 1 means more teammates). */
  readonly spawnScale: number;
  /** Multipliers that make this stage's teammates tougher than the last stage's. */
  readonly hpMul: number;
  readonly speedMul: number;
  readonly damageMul: number;
  /** Multiplier on story points dropped, so deeper stages pay more. */
  readonly lootMul: number;
  /** The stage boss, a key of `ENEMIES`. */
  readonly boss: string;
  /** Stage-local times at which a ring of teammates drops around the player. */
  readonly surgeTimes: readonly number[];
  /** Floor tint (a multiplier per colour channel) and the colour of the wall edge line, 0 to 1. */
  readonly tint: readonly [number, number, number];
  readonly accent: readonly [number, number, number];
}

/** Numbers for one level of a projectile weapon (the Laptop). */
export interface ProjectileLevel {
  /** Seconds between volleys. */
  readonly cooldown: number;
  readonly damage: number;
  /** Projectiles per volley. */
  readonly count: number;
  /** Extra enemies a projectile passes through before it stops. */
  readonly pierce: number;
  /** World units per second. */
  readonly speed: number;
  /** Seconds a projectile lives. */
  readonly lifetime: number;
  /** Collision radius in world units. */
  readonly radius: number;
  /** Angle in radians between neighbouring projectiles in one volley. */
  readonly spread: number;
}

/** Numbers for one level of an orbiting weapon (the Rubber Duck). */
export interface OrbitLevel {
  /** How many bodies circle the player. */
  readonly count: number;
  /** Distance from the player in world units. */
  readonly radius: number;
  /** Turn speed in radians per second. */
  readonly speed: number;
  readonly damage: number;
  /** Radius of each orbiting body. */
  readonly bodyRadius: number;
  /** Units a touched teammate is shoved away. */
  readonly knockback: number;
}

/** Numbers for one level of a periodic shockwave (Force Push). */
export interface ShockwaveLevel {
  readonly cooldown: number;
  /** Reach of the blast in world units. */
  readonly radius: number;
  readonly damage: number;
  /** Units a teammate is shoved away. */
  readonly knockback: number;
}

/** Numbers for one level of an area weapon (Stack Overflow). */
export interface ZoneLevel {
  readonly cooldown: number;
  /** How many strikes land per volley. */
  readonly strikes: number;
  /** Radius of one strike. */
  readonly strikeRadius: number;
  /** Strikes pick targets within this distance of the player. */
  readonly range: number;
  readonly damage: number;
}

/** Fields every weapon shares. */
interface WeaponBase {
  /** Key into `strings/upgrades` for the display name and description. */
  readonly nameKey: string;
  /** True for weapons that only appear in two-player co-op. */
  readonly coopOnly?: boolean;
}

/** Auto-fires lines of code at the nearest teammate. */
export interface ProjectileWeaponDef extends WeaponBase {
  readonly behavior: 'projectile';
  /** One entry per level, starting at level 1. */
  readonly levels: readonly ProjectileLevel[];
}

/** Bodies that circle the player and hurt what they touch. */
export interface OrbitWeaponDef extends WeaponBase {
  readonly behavior: 'orbit';
  readonly levels: readonly OrbitLevel[];
}

/** A blast around the player at a steady rhythm. */
export interface ShockwaveWeaponDef extends WeaponBase {
  readonly behavior: 'shockwave';
  readonly levels: readonly ShockwaveLevel[];
}

/** Strikes that rain down on teammates around the player. */
export interface ZoneWeaponDef extends WeaponBase {
  readonly behavior: 'zone';
  readonly levels: readonly ZoneLevel[];
}

/**
 * A weapon is data plus a behavior kind; the kind decides which sim system runs it. Adding a weapon
 * that reuses a kind is a data edit.
 */
export type WeaponDef = ProjectileWeaponDef | OrbitWeaponDef | ShockwaveWeaponDef | ZoneWeaponDef;

/** The behavior kinds a weapon can have. */
export type WeaponBehavior = WeaponDef['behavior'];

/** What a passive changes. */
export type PassiveEffect =
  | 'fireRate'
  | 'damage'
  | 'projectiles'
  | 'damageReduction'
  | 'speed'
  | 'pickupRadius'
  | 'maxHp'
  | 'shield';

/** A passive: a permanent stat boost that grows with its level. */
export interface PassiveDef {
  /** Key into `strings/upgrades`. */
  readonly nameKey: string;
  readonly maxLevel: number;
  readonly effect: PassiveEffect;
  /** How much each level adds (a fraction for most effects, a count or amount for the others). */
  readonly perLevel: number;
  /** True for passives that only appear in two-player co-op. */
  readonly coopOnly?: boolean;
}
