import { RUN_TIME_BUDGET, SIM_HZ } from '@/game/content';
import { runHeadless, stateHash } from '@/game/sim';
import type { Policy } from '@/game/sim';
import { carelessBot, sensibleBot } from './bot';

/** How many different seeds to play (the Phase 5 exit criterion uses 50). */
const SEED_COUNT = Number(process.env.BALANCE_SEEDS ?? 50);
/** The sensible bot must win at least this share of runs, the careless one at most the other. */
const SENSIBLE_MIN_WIN_RATE = 0.7;
const CARELESS_MAX_WIN_RATE = 0.1;

/** One row of the report. */
interface Row {
  readonly name: string;
  readonly policy: Policy;
}

/**
 * Plays full sprints headless with each bot and prints how each did plus how long the simulation
 * took. Exits with a failure when the balance targets from docs/plan.md phase 5 are not met.
 *
 * @returns Process exit code: 0 when both targets are met, 1 otherwise.
 */
function main(): number {
  const ticks = RUN_TIME_BUDGET * SIM_HZ;
  const rows: Row[] = [
    { name: 'sensible', policy: sensibleBot },
    { name: 'careless', policy: carelessBot },
  ];
  const rates = new Map<string, number>();
  for (const row of rows) {
    let wins = 0;
    let seconds = 0;
    let kills = 0;
    let levels = 0;
    let wall = 0;
    for (let seed = 1; seed <= SEED_COUNT; seed++) {
      const started = performance.now();
      const result = runHeadless({ seed, ticks, policy: row.policy });
      wall += performance.now() - started;
      wins += result.sim.world.outcome === 'won' ? 1 : 0;
      seconds += result.sim.world.time;
      kills += result.stats.kills;
      levels += result.sim.world.level;
    }
    rates.set(row.name, wins / SEED_COUNT);
    console.log(
      `${row.name.padEnd(9)} wins ${String(wins)}/${String(SEED_COUNT)}  ` +
        `avg survived ${(seconds / SEED_COUNT).toFixed(1)}s  avg kills ${(kills / SEED_COUNT).toFixed(0)}  ` +
        `avg level ${(levels / SEED_COUNT).toFixed(1)}  avg wall ${(wall / SEED_COUNT).toFixed(0)}ms/run`,
    );
  }
  // Printed so two separate processes can be compared to prove cross-process determinism.
  const check = runHeadless({ seed: 1, ticks, policy: sensibleBot });
  console.log(
    `state hash (seed 1, sensible bot, end of run): ${String(stateHash(check.sim.world))}`,
  );
  const sensible = rates.get('sensible') ?? 0;
  const careless = rates.get('careless') ?? 0;
  const ok = sensible >= SENSIBLE_MIN_WIN_RATE && careless <= CARELESS_MAX_WIN_RATE;
  console.log(
    ok
      ? 'Balance targets met.'
      : `Balance targets NOT met (sensible needs >= ${String(SENSIBLE_MIN_WIN_RATE * 100)}%, careless <= ${String(CARELESS_MAX_WIN_RATE * 100)}%).`,
  );
  return ok ? 0 : 1;
}

process.exit(main());
