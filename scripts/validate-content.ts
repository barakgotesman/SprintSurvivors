import { ENEMIES, SPAWN_STAGES, WEAPONS } from '@/game/content';
import { teammates, upgrades } from '@/strings';
import { z } from 'zod';

const positive = z.number().positive();

const enemySchema = z
  .object({
    nameKey: z.string().min(1),
    hp: positive,
    speed: positive,
    radius: positive,
    contactDamage: positive,
    points: positive,
  })
  .strict();

const levelSchema = z
  .object({
    cooldown: positive,
    damage: positive,
    count: z.number().int().min(1),
    pierce: z.number().int().min(0),
    speed: positive,
    lifetime: positive,
    radius: positive,
    spread: z.number().min(0),
  })
  .strict();

const weaponSchema = z
  .object({
    nameKey: z.string().min(1),
    behavior: z.enum(['projectile']),
    levels: z.array(levelSchema).min(1),
  })
  .strict();

const stageSchema = z.object({
  fromSeconds: z.number().min(0),
  weights: z.record(z.string(), z.number().min(0)),
});

/**
 * Turns a Zod failure into readable lines.
 *
 * @param label - What was being checked.
 * @param result - The Zod parse result.
 * @returns Error lines, empty when the check passed.
 */
function report(label: string, result: z.ZodSafeParseResult<unknown>): string[] {
  return result.success
    ? []
    : result.error.issues.map((issue) => `${label}: ${issue.path.join('.')} ${issue.message}`);
}

/**
 * Checks every content file against its schema and checks that every id and string key it refers
 * to actually exists, so a typo fails here instead of showing up as a blank label in the game.
 *
 * @returns Process exit code: 0 when everything is valid, 1 otherwise.
 */
function main(): number {
  const errors: string[] = [];
  const enemyIds = Object.keys(ENEMIES);

  for (const [id, def] of Object.entries(ENEMIES)) {
    errors.push(...report(`enemy ${id}`, enemySchema.safeParse(def)));
    if (!(def.nameKey in teammates)) {
      errors.push(`enemy ${id}: nameKey "${def.nameKey}" is missing from strings/teammates`);
    }
  }
  for (const [id, def] of Object.entries(WEAPONS)) {
    errors.push(...report(`weapon ${id}`, weaponSchema.safeParse(def)));
    if (!(def.nameKey in upgrades)) {
      errors.push(`weapon ${id}: nameKey "${def.nameKey}" is missing from strings/upgrades`);
    }
  }
  for (const stage of SPAWN_STAGES) {
    errors.push(
      ...report(`spawn stage ${String(stage.fromSeconds)}s`, stageSchema.safeParse(stage)),
    );
    for (const id of Object.keys(stage.weights)) {
      if (!enemyIds.includes(id)) {
        errors.push(`spawn stage ${String(stage.fromSeconds)}s: unknown enemy "${id}"`);
      }
    }
  }

  if (errors.length > 0) {
    console.error(errors.join('\n'));
    return 1;
  }
  console.log(
    `Content OK: ${String(enemyIds.length)} enemies, ${String(Object.keys(WEAPONS).length)} weapons, ${String(SPAWN_STAGES.length)} spawn stages.`,
  );
  return 0;
}

process.exit(main());
