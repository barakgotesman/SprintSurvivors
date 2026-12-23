# Balance log

Numbers live in `src/game/content/` (`balance.ts`, `enemies.ts`, `weapons.ts`, `passives.ts`, `waves.ts`). This file records what was tuned, why, and what the headless bots measured. Re-run the measurement with `npm run balance` (50 seeds, about a minute; `BALANCE_SEEDS=12 npm run balance` for a quick look).

## How it is measured

Two scripted players play full 180 second sprints headless (`scripts/balance/bot.ts`):

- **Sensible bot:** walks away from crowds, drifts toward nearby story points, and at every level-up takes the best card from a fixed priority list (Rubber Duck, Clean Code, Force Push, Laptop upgrades, Mechanical Keyboard, then the rest).
- **Careless bot:** never moves and always takes the first card.

Phase 5 target: the sensible bot wins at least 70% of 50 seeds, the careless bot at most 10%. `npm run balance` exits with an error when either is missed.

## Phase 5 results (50 seeds)

| Bot | Wins | Avg survived | Avg kills | Avg level |
|---|---|---|---|---|
| Sensible | 41 / 50 (82%) | 177.6 s | 416 | 15.2 |
| Careless | 0 / 50 (0%) | 21.8 s | 21 | 2.3 |

Seed 1 with the sensible bot ends on state hash 3825660874 in separate processes (the sim is deterministic).

## What was tuned in phase 5, and why

The first pass (Laptop only, old numbers) gave the sensible bot 0 wins: it reached level 4.7 and died near the end. Changes, each aimed at a measured problem:

- **Story points were not being collected.** The bot closed 123 tasks but reached only level 4.7, so most gems lay uncollected. Base pickup radius 3 to 5 units. (Level 15 on average now.)
- **Late-game teammates were too tanky.** Enemy HP scaling `1 + t/90` (x3 at 180 s) became `1 + t/150` (x2.2). Junior and PM HP 30 to 24, Manager 140 to 110.
- **Harness bug, not a balance problem:** the headless runner counted paused Sprint Retro steps against the tick budget, so runs stopped just short of 180 s and read as not won. It now counts simulated ticks.

## Known limits

- The sensible bot never builds for synergy and ignores weapon-specific positioning, so 82% is a floor for a thoughtful human, not a ceiling. A human will likely win more often; difficulty tuning for new players is a later pass.
- Evolutions, the CEO boss and surges beyond the two scheduled ones are not in yet (phase 8), so late game is easier than the final design.
- Knockback is a simple decaying velocity, not physics. Phase 6 replaces it for Managers.
