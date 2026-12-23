import { CAPACITY, RUN_TIME_BUDGET, SIM_HZ } from '@/game/content';
import { circlePolicy, runHeadless } from '@/game/sim';
import type { HeadlessResult, Policy } from '@/game/sim';
import { hasNonFinite } from '@/lib';

/** Seeds to simulate. Each is a full 180 second sprint. */
const SEEDS = [1, 2, 3];
/** A player that cannot die, so the sprint keeps going against the biggest possible swarm. */
const GOD_HP = 1e9;
/** Generous ceiling for one full run (about 8 simulated minutes), only to catch an accidental O(n squared). */
const MAX_SECONDS_PER_SPRINT = 25;
const MS_PER_SECOND = 1000;

/**
 * The circling policy with an immortal player. HP is topped up before every tick rather than set
 * once, because picking Espresso at a level-up clamps HP back to a normal maximum.
 *
 * @param sim - The simulation being played.
 * @param tick - Ticks run so far.
 * @returns The circling policy's commands.
 */
const immortalCircle: Policy = (sim, tick) => {
  const player = sim.world.players[0];
  if (player) {
    player.hp = GOD_HP;
    player.maxHp = GOD_HP;
  }
  return circlePolicy(sim, tick);
};

/**
 * Plays one full sprint with an immortal, circling player.
 *
 * @param seed - The run seed.
 * @returns The run result.
 */
function play(seed: number): HeadlessResult {
  const ticks = RUN_TIME_BUDGET * SIM_HZ;
  return runHeadless({ seed, ticks, checkpoints: [ticks], policy: immortalCircle });
}

/**
 * Lists everything wrong with a finished run: wrong outcome, pools over capacity, NaN or infinity.
 *
 * @param seed - The run seed (for the message).
 * @param result - The finished run.
 * @returns Problem descriptions, empty when the run is healthy.
 */
function problems(seed: number, result: HeadlessResult): string[] {
  const { world } = result.sim;
  const out: string[] = [];
  // The circling player never aims at a boss on purpose, so neither a win nor a cleared stage is
  // required here (the balance bots cover that); the run just has to stay healthy and finish.
  if (world.outcome === 'lost') {
    out.push(`seed ${String(seed)}: the immortal player was lost`);
  }
  if (result.stats.peakEnemies > CAPACITY.enemies) {
    out.push(`seed ${String(seed)}: enemy pool over capacity`);
  }
  if (result.stats.peakProjectiles > CAPACITY.projectiles) {
    out.push(`seed ${String(seed)}: projectile pool over capacity`);
  }
  const arrays = [world.enemies.x, world.enemies.y, world.pickups.x, world.pickups.y];
  const counts = [
    world.enemies.highWater,
    world.enemies.highWater,
    world.pickups.highWater,
    world.pickups.highWater,
  ];
  arrays.forEach((values, i) => {
    if (hasNonFinite(values, counts[i] ?? 0)) {
      out.push(`seed ${String(seed)}: NaN or infinity in simulation state`);
    }
  });
  return out;
}

/**
 * Soak test: full sprints must finish, stay finite and inside the pools, repeat exactly for the same
 * seed, and run in a sane amount of time. It lives in a script, not in Vitest, because Vitest's
 * module wrapper slows tight simulation loops by about ten times.
 *
 * @returns Process exit code: 0 when every sprint is healthy, 1 otherwise.
 */
function main(): number {
  const ticks = RUN_TIME_BUDGET * SIM_HZ;
  const failures: string[] = [];
  for (const seed of SEEDS) {
    const started = performance.now();
    const first = play(seed);
    const seconds = (performance.now() - started) / MS_PER_SECOND;
    failures.push(...problems(seed, first));
    if (play(seed).hashes[ticks] !== first.hashes[ticks]) {
      failures.push(`seed ${String(seed)}: two runs with the same seed ended differently`);
    }
    if (seconds > MAX_SECONDS_PER_SPRINT) {
      failures.push(
        `seed ${String(seed)}: took ${seconds.toFixed(1)}s (limit ${String(MAX_SECONDS_PER_SPRINT)}s)`,
      );
    }
    console.log(
      `seed ${String(seed)}: ${seconds.toFixed(2)}s for ${String(ticks)} ticks ` +
        `(${((seconds / ticks) * MS_PER_SECOND).toFixed(3)} ms/tick), peak enemies ${String(first.stats.peakEnemies)}, ` +
        `hash ${String(first.hashes[ticks])}`,
    );
  }
  if (failures.length > 0) {
    console.error(failures.join('\n'));
    return 1;
  }
  console.log('Soak OK');
  return 0;
}

process.exit(main());
