import { ENEMIES, PASSIVES, STAGES, WEAPONS } from '@/game/content';
import { teammates, ui, upgrades } from '@/strings';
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
    boss: z.boolean().optional(),
  })
  .strict();

/** Every level of every weapon is a bag of positive numbers; the sim reads them by name. */
const anyLevelSchema = z.record(z.string(), z.number().nonnegative());

const weaponSchema = z.object({
  nameKey: z.string().min(1),
  behavior: z.enum(['projectile', 'orbit', 'shockwave', 'zone']),
  levels: z.array(anyLevelSchema).min(1),
});

const stageSchema = z.object({
  nameKey: z.string(),
  seconds: z.number().positive(),
  arenaHalf: z.number().positive(),
  weights: z.record(z.string(), z.number().min(0)),
  boss: z.string(),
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
    if (!(id in upgrades)) {
      errors.push(`weapon ${id}: missing from strings/upgrades`);
    }
  }
  for (const [id, def] of Object.entries(PASSIVES)) {
    if (def.maxLevel < 1 || def.perLevel <= 0) {
      errors.push(`passive ${id}: needs maxLevel >= 1 and perLevel > 0`);
    }
    if (!(id in upgrades)) {
      errors.push(`passive ${id}: missing from strings/upgrades`);
    }
  }
  for (const stage of STAGES) {
    errors.push(...report(`stage ${stage.nameKey}`, stageSchema.safeParse(stage)));
    for (const id of Object.keys(stage.weights)) {
      if (!enemyIds.includes(id)) {
        errors.push(`stage ${stage.nameKey}: unknown enemy "${id}"`);
      }
    }
    if (!enemyIds.includes(stage.boss)) {
      errors.push(`stage ${stage.nameKey}: unknown boss "${stage.boss}"`);
    }
    if (!(stage.nameKey in ui.stages)) {
      errors.push(`stage ${stage.nameKey}: missing from strings/ui stages`);
    }
  }

  if (errors.length > 0) {
    console.error(errors.join('\n'));
    return 1;
  }
  console.log(
    `Content OK: ${String(enemyIds.length)} enemies, ${String(Object.keys(WEAPONS).length)} weapons, ${String(STAGES.length)} stages.`,
  );
  return 0;
}

process.exit(main());
