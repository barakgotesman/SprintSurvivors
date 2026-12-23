import { writeFileSync } from 'node:fs';
import { GOLDEN_SCENARIO, runHeadless } from '@/game/sim';

const FIXTURE_PATH = 'tests/fixtures/golden-sim.json';

/**
 * Re-records the golden replay: runs the scripted scenario and writes the state hash at each
 * checkpoint. Run this (`npm run golden:update`) only when a change to the sim is meant to alter
 * its behavior, and review the diff of the fixture like any other behavior change.
 *
 * @returns Process exit code: 0 on success, 1 if the run ended before reaching every checkpoint.
 */
function main(): number {
  const { seed, ticks, checkpoints, policy } = GOLDEN_SCENARIO;
  const result = runHeadless({ seed, ticks, checkpoints, policy });
  const missing = checkpoints.filter((tick) => result.hashes[tick] === undefined);
  if (missing.length > 0) {
    console.error(
      `The run ended at tick ${String(result.ticksRun)} before checkpoints ${missing.join(', ')}.`,
    );
    return 1;
  }
  const fixture = { seed, ticks, hashes: result.hashes };
  writeFileSync(FIXTURE_PATH, `${JSON.stringify(fixture, null, 2)}\n`);
  console.log(`Wrote ${FIXTURE_PATH}`, fixture.hashes);
  return 0;
}

process.exit(main());
