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
}

/** Numbers for one level of a projectile weapon. */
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

/** A weapon is data plus a behavior kind; the kind decides which sim system runs it. */
export interface WeaponDef {
  /** Key into `strings/upgrades` for the display name. */
  readonly nameKey: string;
  readonly behavior: 'projectile';
  /** One entry per level, starting at level 1. */
  readonly levels: readonly ProjectileLevel[];
}

/** One step of the spawn table: from this time on, enemies are drawn with these weights. */
export interface SpawnStage {
  readonly fromSeconds: number;
  readonly weights: Readonly<Record<string, number>>;
}
