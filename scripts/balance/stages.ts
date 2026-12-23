import { RUN_TIME_BUDGET, SIM_HZ } from '@/game/content';
import { runHeadless } from '@/game/sim';
import { sensibleBot } from './bot';

/** How many seeds to play. */
const SEED_COUNT = Number(process.env.BALANCE_SEEDS ?? 12);

/**
 * Prints where the sensible bot ends each run (stage reached, level, outcome), to show which stage
 * is the wall.
 */
function main(): void {
  const reached = new Map<number, number>();
  for (let seed = 1; seed <= SEED_COUNT; seed++) {
    const result = runHeadless({ seed, ticks: RUN_TIME_BUDGET * SIM_HZ, policy: sensibleBot });
    const { world } = result.sim;
    const key = world.outcome === 'won' ? 99 : world.stage + 1;
    reached.set(key, (reached.get(key) ?? 0) + 1);
    console.log(
      `seed ${String(seed)}: ${world.outcome} stage ${String(world.stage + 1)} t=${world.time.toFixed(0)}s level ${String(world.level)}`,
    );
  }
  console.log([...reached.entries()].sort((a, b) => a[0] - b[0]));
}

main();
