import { RUN_SECONDS, SIM_HZ } from '@/game/content';
import { runHeadless, stateHash } from '@/game/sim';
import { crowdAvoider } from './bot';

/** How many different seeds to play. */
const SEED_COUNT = 20;

/**
 * Plays full sprints headless with the crowd-avoiding bot and with a stationary player, and prints
 * how each did plus how long the simulation took. Balance numbers are recorded in
 * `docs/balance.md` once the progression phase makes them meaningful.
 *
 * @returns Process exit code: always 0; this is a report, not a gate.
 */
function main(): number {
  const ticks = RUN_SECONDS * SIM_HZ;
  const rows = [
    { name: 'bot', policy: crowdAvoider },
    { name: 'idle', policy: undefined },
  ];
  for (const row of rows) {
    let wins = 0;
    let seconds = 0;
    let kills = 0;
    let peak = 0;
    let wall = 0;
    for (let seed = 1; seed <= SEED_COUNT; seed++) {
      const started = performance.now();
      const result = runHeadless({ seed, ticks, policy: row.policy });
      wall += performance.now() - started;
      wins += result.sim.world.outcome === 'won' ? 1 : 0;
      seconds += result.sim.world.time;
      kills += result.stats.kills;
      peak = Math.max(peak, result.stats.peakEnemies);
    }
    console.log(
      `${row.name.padEnd(5)} wins ${String(wins)}/${String(SEED_COUNT)}  ` +
        `avg survived ${(seconds / SEED_COUNT).toFixed(1)}s  avg kills ${(kills / SEED_COUNT).toFixed(0)}  ` +
        `peak enemies ${String(peak)}  avg wall ${(wall / SEED_COUNT).toFixed(0)}ms/run`,
    );
  }
  // Printed so two separate processes can be compared to prove cross-process determinism.
  const check = runHeadless({ seed: 1, ticks, policy: crowdAvoider });
  console.log(`state hash (seed 1, bot, end of run): ${String(stateHash(check.sim.world))}`);
  return 0;
}

process.exit(main());
