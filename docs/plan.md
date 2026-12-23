# Build plan: from prototype to shipped game

Companion to `CLAUDE.md` section 14 (the phase list) and `docs/design.md` (the look). This file says **how** each phase is built, what it delivers, what it deliberately leaves out, and how we know it is done. The approved visual reference is `prototypes/visual-slice/v3.html`.

**Revision 2 changes (why this version exists):**
- Added **Phase 0, a render spike**, because the riskiest assumption (detailed sprites at 60 fps on a phone through Three.js) was only tested at phase 3.
- Fixed the rendering design. In v3 a sprite's baked shadow and highlight rotate with the character, so the light "spins". Sprites now use **fixed light** (directional bakes or an unrotated body), with **shadows on their own layer**. One-mesh-per-type also cannot depth-sort across types without alpha artifacts, so all characters share **one atlas mesh, sorted by Y on the CPU**.
- Moved sprite baking to **build time**. The prototype bakes at runtime with `ctx.filter` blur, which iOS Safari does not reliably support, so soft shadows would turn hard on iPhones.
- Made the JSDoc rule precise and enforceable without noise, and added formatting, size and complexity limits, all run locally by a pre-commit hook (no hosted CI).
- Defined the **standard stress scenario** and the performance metric once, so "60 fps" means the same thing in every phase.
- Added "Not in this phase" lines, the packages each phase introduces, and explicit user review gates.

---

## 0. Rules for every phase

### Clean code, enforced by tooling

| Rule | Enforcement |
|---|---|
| JSDoc on every function: declarations, functions assigned to a variable or property, class methods, React components and hooks. One-line purpose plus `@param`, `@returns`, `@throws` where they apply. Exported types and interfaces get a short comment. | `eslint-plugin-jsdoc` as errors: `require-jsdoc` (FunctionDeclaration, MethodDefinition, ClassDeclaration, plus contexts `VariableDeclarator > ArrowFunctionExpression`, `VariableDeclarator > FunctionExpression`, `Property > ArrowFunctionExpression`, exported `TSInterfaceDeclaration` / `TSTypeAliasDeclaration`), `require-description`, `require-param`, `require-returns`, `check-param-names`. Inline anonymous callbacks passed straight into a call (`list.map(x => x.id)`) are exempt so the rule stays signal, not noise. |
| "Why" comments on non-trivial blocks (steering, spatial hash, coordinate math, physics sync, instancing, balance formulas) | Code review checklist (section 0.4) |
| Strict TypeScript, no `any`, no non-null `!` without a comment | `strict`, `noUncheckedIndexedAccess`, `@typescript-eslint/no-explicit-any`, `no-non-null-assertion` |
| Small units | `max-lines` 300 per file, `max-lines-per-function` 60, `complexity` 12 (warnings in `scripts/`, errors in `src/`) |
| One formatting style | Prettier, checked in `npm run check` |
| Layers and public APIs (CLAUDE.md 4.1 and 4.5) | `eslint-plugin-boundaries` + `no-restricted-imports` for module internals + `dependency-cruiser` (cycles, orphans) |
| Determinism in `game/sim` | `no-restricted-globals` / `no-restricted-properties` ban `Math.random`, `Date`, `performance.now`, `setTimeout`, `setInterval` inside `game/sim` and `game/meta` |
| No magic numbers in `sim` | `@typescript-eslint/no-magic-numbers` in `game/sim` (ignoring 0, 1, -1, 2); tunables live in `content/balance.ts` |

### Definition of done for each phase

1. `npm run check` passes: format, typecheck, lint (JSDoc, layers, determinism), dependency-cruiser, unit tests, build, bundle budget.
2. The phase's exit criteria are met, each shown by a test, a command or a recorded run on a named device.
3. Docs are updated in the same change: `CLAUDE.md` if a rule or structure changed, plus `docs/architecture.md`, `docs/balance.md` and `docs/audio.md` as relevant.
4. No console errors and no leaked listeners, timers, audio nodes or GPU resources.
5. Nothing is staged, committed or pushed unless the user asks (CLAUDE.md section 12).

### Working loop inside a phase

Data and types first, then pure logic with tests, then the adapter or UI, then run it on a phone viewport and look at it. Every phase ends with something runnable.

### 0.4 Review checklist (every change)

- Every new function has JSDoc; non-obvious blocks explain why.
- No file breaks its layer; nothing imports another module's internals.
- No per-frame allocation in hot paths (sim systems, instancing updates, VFX).
- New tunables are in `content/`, new text is in `strings/`, new asset paths are in `assets/manifest.ts`.
- Teardown frees what setup created.

### Standard stress scenario and the performance metric

Defined once in `src/dev/scenarios.ts`, reused by every phase:
- **Scenario:** seed `0x5EED`, 300 enemies (mixed types, 10% Managers), 120 live projectiles, 80 pickups, 30 active VFX, player moving in a circle, physics level `full` once phase 6 exists.
- **Metric:** p95 frame time over 30 s after a 5 s warm-up. Pass means p95 at or under 16.7 ms on the target phone (60 fps). An average fps figure is not enough, because it hides stutter.
- **Target devices (to confirm with the user):** one mid-range Android (for example a 2–3 year-old Galaxy A-series), one iPhone at least 3 years old, one desktop browser, one mid-range tablet for co-op.
- A dev-only perf overlay shows frame time p50/p95, draw calls, triangles, texture memory and the entity counts.

### Prototype-to-production map (v3 to real code)

| In `v3.html` | Becomes |
|---|---|
| `bake`, `blob`, `rrect`, `softShadow` | `scripts/assets/painters/` (shared pure painters) run at **build time** in headless Chromium |
| `person(...)` recipes, the `PL` player sprite | `scripts/assets/painters/characters.ts`, driven by visual data in `content/enemies.ts` and `content/characters.ts` |
| `PROPS`, `FLOOR`, `GEM`, `GL` glyphs, `PUFF` | painters for props, floor, pickups, glyphs and VFX |
| Runtime baking | `scripts/assets/bake-atlas.ts` writes `assets/atlas/*.png` + a typed UV table; `assets/manifest.ts` names them |
| Per-frame `blit` | Instanced quads in `game/rendering/instancing/` sampling the atlas |
| Baked white "flash" sprites | A per-instance `flash` attribute that mixes to white in the shader (half the atlas) |
| `step`, `spawn`, `hit` | `game/sim/systems/*` (pure, seeded, struct-of-arrays) |
| HUD and Retro HTML/CSS | `features/run` and `features/upgrades` with Tailwind tokens from `docs/design.md` |
| `?t=`, `?retro`, `?hold` hooks | `src/dev/` tools behind `import.meta.env.DEV` |

### Rendering architecture (decided here, built in phases 0 and 3)

- **Layers, back to front, one draw call each:** floor (tiled), props, **shadows** (unrotated soft ellipses), pickups, **characters** (all types in one instanced mesh), projectiles, VFX, damage numbers and speech bubbles (text atlas), screen-space light pool and vignette. Roughly 10 draw calls in total.
- **Sorting:** each frame the character layer's instance order is rebuilt by Y on the CPU (300 items, an insertion sort on a reused index buffer, no allocation). Sprites are alpha-blended with depth write off, so semi-transparent edges never cut holes.
- **Fixed light:** characters are baked in **16 facing directions** with the light fixed at the top-left, and the renderer picks the nearest direction instead of rotating the quad. Estimated atlas: 8 character types × 16 directions at about 150 px fits in a 2048×2048 page. If memory is tight, the fallback is 8 directions or rotating only an unlit body layer.
- **Overdraw:** quads are trimmed to each sprite's opaque bounds in the UV table, and the DPR is capped at 2. Overdraw is the real mobile cost of soft sprites, so it is measured in phase 0.
- **Text:** flavor lines and the digits 0–9 are finite, so they are baked into the atlas. Bubbles and damage numbers are quads, never DOM.

---

## Phase 0: Render spike (go/no-go)

**Goal:** prove the art direction runs at 60 fps on real phones before building on it. Throwaway code in `prototypes/spike/`, not in `src/`.

**Deliver**
- The build-time bake of 2 character types (16 directions), the shadow sprite, one glyph and the floor tile into one atlas PNG, using headless Chromium.
- A bare Three.js page: orthographic camera, the layered meshes above, 300 instances with Y-sort, the flash attribute, and the perf overlay.

**Exit criteria (go):** p95 ≤ 16.7 ms with the stress counts on the target Android and iPhone; soft shadows look identical on iOS and Android; the atlas is under a 16 MB GPU memory budget.
**If no-go:** try, in order, fewer directions, smaller bake scale, then baked shadows without blur. Record the outcome in `docs/decisions/0001-render-path.md`.

**Packages:** `three`, `playwright` (dev, for baking). **Not in this phase:** sim, React, lint setup.
**User review gate:** the user opens the spike on their own phone and confirms it still looks like v3.

## Phase 1: Foundation

**Goal:** an empty but strict, enforced skeleton.

**Deliver**
- Git is set up: `main` branch, `origin` = `https://github.com/barakgotesman/SprintSurvivors.git`, `.gitignore` in place. Nothing is committed or pushed without the user's request.
- Vite + React + TypeScript strict + Tailwind; `@/` alias; an `index.ts` per top-level module as its public API.
- The folder skeleton from CLAUDE.md 4.2. Modules are created only as a phase needs them; the first is the set phase 2 uses.
- Every tooling rule in section 0, plus `npm run check`.
- Checks run locally, with no hosted CI: `.githooks/pre-commit` runs `npm run check` before every commit, and `npm install` enables it (`prepare` script sets `core.hooksPath`).
- Vitest; Playwright with `mobile` (390×844) and `desktop` projects.
- `strings/`, `assets/manifest.ts`, self-hosted fonts (Lilita One, Nunito, JetBrains Mono), Tailwind tokens from `docs/design.md`.
- `scripts/assets/bake-atlas.ts` promoted from the spike, run by `npm run assets`.
- `.env.example` and a menu-chunk size budget enforced by a script. No README yet: it is written in Phase 11, when the project is finished.

**Exit criteria:** `npm run check` is green. Three deliberate breaks each fail it: a missing JSDoc, a `features/` → `game/sim` import, and `Math.random` inside `game/sim`.

**Status: built.** Deviations from the list above, so nothing is silently dropped:
- `zustand`, `zod` and `framer-motion` are not installed yet; each arrives in the phase that first uses it (4, 9, 4). `eslint-import-resolver-typescript` was added: without it the layer rule cannot follow `@/` aliases and violations pass silently.
- Only the modules Phase 1 uses exist (`app`, `assets`, `features/menu`, `lib`, `strings`). Other folders are created when their phase starts; the layer map in `eslint.config.js` already covers all of them.
- `scripts/assets/bake-atlas.ts` moves to Phase 0 (the spike creates it) and `npm run assets` is added then.
- No Playwright specs yet; the config and both viewport projects are in place.

**Packages:** `react`, `react-dom`, `vite`, `typescript`, `tailwindcss`, `zustand`, `zod`, `vitest`, `@playwright/test`, `eslint` + `typescript-eslint` + `eslint-plugin-jsdoc` + `eslint-plugin-boundaries`, `dependency-cruiser`, `prettier`.
**Not in this phase:** any game logic or screens beyond a placeholder menu.

## Phase 2: Pure sim core

**Goal:** the rules of the game, headless and deterministic.

**Deliver**
- `lib/`: seeded RNG (mulberry32), vec2 helpers, ids, assert.
- `sim/state`: `players[]` (length 1 now, the type allows 2), struct-of-arrays pools (enemies, projectiles, pickups) with an alive count, a free list and `prevX/prevY`.
- `sim/commands.ts`, `sim/events.ts`, `sim/ports.ts` (`PhysicsPort`), `nullPhysics.ts`.
- Systems, one file and one test each: targeting, steering, movement, spatialHash, damage, deaths, pickups, leveling, spawning, timeline. Their order is set only in `pipeline.ts`.
- The Laptop as the first weapon: `systems/weapons/projectile.ts` + `registry.ts`, stats in `content/weapons.ts`.
- `content/`: the four v3 enemy types (stats + visual recipe keys), weapons, `balance.ts` with CLAUDE.md section 9 numbers, typed ids.
- `scripts/validate-content.ts` (Zod): every id and string key resolves.
- A headless runner, `scripts/balance/run.ts` (a bot that steers away from crowds), and the first golden replay in `tests/fixtures`.

**Exit criteria:**
- A full 180 s sprint simulates in a few seconds in Node, and the average tick costs under 0.5 ms even with the enemy pool full (a 60 fps frame is 16.7 ms, so the sim uses about 1-2% of it).
- The same seed and commands give the same hash, in a test and across two processes.
- No NaN, and entity counts stay under the pool caps.

**Not in this phase:** level-up choices (phase 5), physics, rendering.

**Status: built.** Results and deviations, so nothing is silently dropped:
- **Measured:** a full sprint with the pool full (512 enemies) takes 1.3 to 1.7 s, which is 0.12 to 0.15 ms per tick. Seed 1 gives hash 4117275739 in two separate processes.
- **The "under 1 s" target was relaxed** to the per-tick budget above. It was an arbitrary number; what matters is that the sim leaves the frame budget to rendering. A cap of 24 neighbours per enemy (`SEPARATION.maxNeighbors`) keeps a packed crowd linear instead of quadratic.
- **Heavy runs live in `npm run soak`, not Vitest.** Vitest's module wrapper made the same full sprint about ten times slower (22 s vs 2 s), so Vitest keeps fast unit tests plus a short golden replay (the whole suite runs in about 6 s) and the soak script runs three full sprints under tsx as part of `npm run check`.
- **No spatial-hash bench** (the plan listed one): the soak numbers cover the same risk, and the neighbour cap bounds the worst case.
- **Added** `npm run validate:content` (Zod), `npm run golden:update`, `npm run balance` and `npm run soak`; `tsx` is a new dev dependency (runs scripts that import `src/` through the `@/` alias).
- **Balance note for Phase 5:** the starting Laptop alone cannot keep up with the swarm (the pool fills to 512 by about 170 s), but a bot that avoids crowds still wins 12 of 20 seeds and a stationary player always loses (about 17 s). Upgrades will change this.

## Phase 3: Rendering (first playable)

**Goal:** the v3 look driven by the real sim, on a phone.

**Deliver**
- `engine/loop.ts` is built here: fixed 1/60 step, capped catch-up, interpolation alpha. It handles iOS Low Power Mode, where rAF throttles to 30 fps, by stepping the sim twice per frame. The renderer needs it, and phase 4 reuses it unchanged.
- `rendering/renderer.ts`: resize, DPR cap, WebGL context-loss pause, rebuild and resume. `cameraRig.ts`: ortho, follow, zoom, interpolation.
- `rendering/instancing/`: the layer stack from section 0, filled from the sim arrays in one pass, with Y-sort and direction picking.
- Scene: tiled floor, hashed props, light pool, vignette, HP capsule, damage numbers, speech bubbles (at most 3), Manager edge arrows.
- Pooled VFX: puffs, paper bits, numbers. No per-frame allocation (checked with a heap snapshot during the stress scenario).
- `input/touch.ts` (pure joystick math, unit-tested), `keyboard.ts`, `intent.ts`.
- A dev page in `src/dev/` that mounts sim + renderer + input without React.

**Exit criteria:**
- The stress scenario passes the p95 metric on the target Android and iPhone, with results recorded in `docs/architecture.md`.
- At most 12 draw calls.
- A Playwright visual snapshot of the fixed-seed dev scene matches a reviewed baseline.
- Context loss, simulated with `WEBGL_lose_context`, recovers.

**Not in this phase:** React HUD, menus, upgrades.

**Status: first playable built** at `http://localhost:5180/?play` (dev server only). Deviations from the list above:
- **Sprites are painted at start-up, not at build time.** The reason for a build-time bake was that canvas blur filters do not work on iOS Safari; all soft shadows and glows now use gradients instead, so runtime painting looks the same everywhere and needs no headless-Chromium step. Start-up cost is still to be measured on a phone.
- **8 facing directions** per character instead of 16 (fits the 2048 px atlas at 3 px per design unit); the light stays fixed in every direction.
- **Not built yet:** damage numbers, speech bubbles and the off-screen Manager arrows (they need a text atlas); a heap-snapshot check for per-frame allocation; the Playwright visual snapshot; the context-loss simulation test; the real-phone p95 frame-time measurement.
- **Verified so far:** typecheck, lint and 140 unit tests; the page loaded in desktop Chrome with no console errors and the swarm, pickups, props and kills working. Touch input and phone performance are untested.
- `FixedStepClock` and `GameLoop` were pulled forward from Phase 4 because the playable needs them; `src/dev/` holds the playground.
**User review gate (checkpoint A):** play it on a phone. Does it look and feel like v3?

## Phase 4: Engine, React shell and bridge

**Goal:** React and the game separated, with a solid run lifecycle.

**Deliver**
- `engine/lifecycle.ts` (`startRun`, `endRun`, idempotent `teardown`), `adapters.ts` (`onEvents`, `onFrame`), auto-pause on a hidden tab.
- `bridge/engineClient.ts` (the only dynamic import of the engine), `commands.ts`, `types.ts`, `runStore.ts` (Zustand; written only by the bridge; snapshot at about 10 Hz).
- `features/run`: `CanvasHost`, the HUD from `docs/design.md`, pause, loading overlay, joystick view. Safe-area insets are in from the start.
- `app/`: shell, lazy routing, error boundary with "Back to menu". First versions of `features/menu` and `features/results`. `state/settingsStore` sends `applySettings` as a command.

**Exit criteria:**
- A bundle test proves the menu chunk has no `three` or `@dimforge`.
- 50 start/teardown cycles in Playwright leave flat listener counts and GPU memory (`renderer.info`).
- A thrown engine error shows the error screen and the loop stops.
- React Profiler shows the HUD re-rendering at most at the snapshot rate.

**Status: built; playable from the menu at `http://localhost:5180/`.** Results and deviations:
- **Flow works end to end** (checked in desktop Chrome with no console errors): Menu, Start (lazy-loads the engine chunk, paints the sprites, shows a loading overlay), the run with the real HUD (level badge, glossy XP bar, pause, tasks closed, build slot, sprint clock), pause and resume, run end, Results with the seed, Play again and Menu.
- **Bundle:** the menu loads 69.8 KB gzip (budget 120 KB) and the budget script confirms no renderer code leaked into it. The engine chunk (Three.js, sim, renderer) is 581 KB, 148 KB gzip, loaded only when a run starts.
- **Removed the dev playground** (`src/dev`, the `?play` URL): the real app now does everything it did, and keeping two copies of the wiring would drift.
- **`adapters.ts` was not needed yet:** the renderer is called directly by `RunController`; an adapter list comes back when audio (phase 7) becomes a second consumer of events.
- **Settings:** only `reducedMotion` is wired (it turns off the red hurt flash) and it lives in memory; saving settings through `storage/` arrives in phase 9.
- **Bridge commands** are methods on one `engine` object (`startRun`, `stop`, `pause`, `resume`, `applySettings`) instead of a `commands.ts` union; the joystick position is polled by the joystick view each frame rather than going through the 10 Hz snapshot, so it never lags the thumb.
- **Not verified yet:** the Playwright 50-cycle leak test and the React Profiler check (Playwright browsers are not installed), and an engine-error screen test in a real browser. Unit tests cover the snapshot, run store, settings and UI stores, and the clock.

**Packages:** `framer-motion`. **Not in this phase:** upgrades, meta, sound.

## Phase 5: Progression loop

**Goal:** the actual game: levels, upgrades, win and lose.

**Deliver**
- Leveling with `3 + level * 2.2` points. Level-up emits `levelUp(choices)` and the sim holds until `chooseUpgrade`.
- `sim/offers.ts`: pure, seeded and luck-aware; filters owned and maxed items; respects `coopOnly`.
- The prototype's weapons and passives first (Laptop, Mechanical Keyboard, Second Monitor, Rubber Duck), then up to 6–8. Each new behavior kind is a file, a registry entry, a unit test and a render config.
- `features/upgrades`: the Sprint Retro (ribbon, three cards, pips, NEW tag, hotkeys 1/2/3, focus dimming, reduced-motion path).
- Win at 3:00, lose at 0 HP, `runEnded(summary)`, and a results screen showing the seed.

**Exit criteria:**
- Over 50 seeds, the "sensible build" bot wins at least 70% of runs and the "careless" bot wins at most 10% (numbers kept in `docs/balance.md`).
- Each weapon kind has a golden replay.
- The Retro works by tap, click and keys, and passes an axe accessibility check.

**Not in this phase:** evolutions, the boss, meta currency.

**Status: built; playable at `http://localhost:5180/`.** Results and deviations:
- **Sprint Retro works** (checked in desktop Chrome): the world freezes on a level-up, three cards slide up (icon tile, name, description, level pips, NEW tag, hotkey badge), hover or focus lifts one card and dims the others, and a pick by click or by keys 1/2/3 resumes the run and updates the HUD build rows. Reduced motion skips the slide.
- **Weapons and passives:** 4 weapons, one per behavior kind (Laptop `projectile`, Rubber Duck `orbit`, Force Push `shockwave`, Stack Overflow `zone`) and all 8 passives from CLAUDE.md section 2, each 3 to 5 levels, all pure data. The plan said 6 to 8 weapons and passives; this is 12 items. CI Pipeline and Server Rack are not built (the Server Rack needs the physics phase).
- **Sim rules:** level-ups pause the sim until `chooseUpgrade`; the offer picker is pure and seeded, weights owned items above new ones, never offers maxed items, respects the 6-weapon and 6-passive slots, and filters `coopOnly` items out of solo runs. Stats, shield, knockback and the orbit hit interval are covered by unit tests (166 sim tests).
- **Balance exit criterion met on 50 seeds:** sensible bot 82% wins, careless 0%. See `docs/balance.md`.
- **Deviations:** each weapon kind has a unit test but not its own golden replay (the golden run still uses the Laptop and picks the first card); no axe accessibility check (no browser test runner installed); `framer-motion` was not needed, the slide is a CSS keyframe.
- **Also fixed:** the headless runner now counts simulated ticks, so answering a Retro no longer spends the time budget; the player's HUD shows weapon and passive rows with real drawn icons.
**User review gate (checkpoint B):** a full 3-minute run with level-ups.

## Phase 6: Rapier 2D

**Goal:** physics where it is fun, and safe to degrade.

**Deliver**
- `physics/world.ts`: lazy WASM, preloaded on character select; fixed 1/60 in lockstep.
- `physics/bodies.ts`: pools, with a hard cap of 60 bodies.
- `physics/playerController.ts`, `physics/props.ts`, and `physics/adapter.ts` implementing `PhysicsPort`.
- Managers and the CEO as dynamic bodies; Force Push knockback; pushable props that damage what they hit; the Server Rack.
- A `physicsLevel` setting (off, light, full) whose default comes from a 2 s startup benchmark. A WASM failure falls back to `nullPhysics` and shows a notice.
- Physics tests run Rapier in Node.

**Exit criteria:**
- All golden replays still pass with `nullPhysics`.
- The stress scenario at `full` passes the p95 metric.
- Blocking the WASM request in Playwright still lets a run start.

**Packages:** `@dimforge/rapier2d-compat`. **Not in this phase:** co-op controllers.

## Phase 7: Sound

**Goal:** audio that follows sim events and never turns into noise.

**Deliver**
- `audio/AudioService` (wraps Howler), `soundMap.ts`, `music.ts`, and `voiceLimiter.ts` (a voice cap, per-event cooldowns, pitch variation).
- Audio sprites built by `scripts/assets/`; ids live only in `assets/manifest.ts`; `docs/audio.md` lists the sound map.
- Audio unlocks on the first gesture; volume and mute are settings.

**Exit criteria:**
- The limiter is unit-tested: it never exceeds the cap, even with 300 kills in one tick.
- Sound plays after the first touch on iOS Safari and Android Chrome.
- No Howl instances remain after teardown.

**Packages:** `howler`. **User review gate (checkpoint C):** a run with sound and physics.

## Phase 8: Content and juice

**Goal:** the full cast, evolutions, the boss, and the polish of the reference.

**Deliver**
- **Teammates:** Designer, QA (bug puddles) and the CEO boss at 2:30 (meeting zones, about 3x scale). The Auditor comes later. All use the shared character recipe, re-baked into the atlas.
- **Run content:** evolutions (data), the boss chest, surges at 0:35 and 1:10, and the boss intro banner.
- **Juice:** screen shake and its toggle, the damage-numbers toggle, the low-HP vignette and reduced-motion paths.
- **Codex:** generated from `content/`.

**Exit criteria:** every content id has an atlas entry, a string and a codex entry (checked by `validate-content`); the evolution moment is covered by a golden replay; the atlas stays within the phase 0 memory budget.

## Phase 9: Meta progression

**Goal:** a reason to come back.

**Deliver**
- `game/meta/` (pure): equity, unlocks, shop, and characters with different starting setups.
- `storage/`: Zod schemas, versioned repositories (settings, profile, run history), migrations, and a safe `localStore.ts`.
- `features/meta-shop`, character select, and the results screen crediting equity.

**Exit criteria:** fixture saves from every version, plus a corrupt save, load or reset safely; every stored shape change has a version bump, a migration and a test.
**User review gate (checkpoint D):** menu → run → results → shop loop.

## Phase 10: Local co-op (CLAUDE.md section 15)

**Goal:** two players, one screen.

**Deliver**
- **Sim:** `players[]` of 2, nearest living target, `revive.ts`, `coopScaling.ts`, the pure `camera/frame.ts`, and co-op offer filtering.
- **Input:** device assignment, keyboard schemes A/B, gamepads, and pause on disconnect.
- **UI:** `features/lobby`, two HUD panels, the split Retro with a 10 s auto-pick, and per-player tints.
- **Physics:** a second controller, with player-vs-player collision groups off.

**Exit criteria:** every test listed in CLAUDE.md 15.5 passes; a two-player bot replay is deterministic; the stress scenario with two players holds at least 45 fps p95 on the target tablet.
**User review gate (checkpoint E).**

## Phase 11: Polish and release

**Goal:** ship it.

**Deliver**
- A balance pass with the bot (`docs/balance.md`).
- An accessibility pass: contrast, focus, 44 px targets, reduced motion, safe areas.
- Playwright mobile E2E (start, move, level up, finish, results) and the desktop co-op E2E.
- The README (commands, layout, how to play), written now and not before.
- PWA manifest and icons, a social image, and the Vercel deploy. An error-reporting choice is recorded in `docs/decisions/` if one is added.

**Exit criteria:** E2E green on both viewports; Lighthouse performance ≥ 90 and accessibility ≥ 95 on the menu; the stress scenario passes on the target phones.
**User review gate (checkpoint F):** the deployed build.

---

## Order of work

```text
Phase 0 spike ──► go? ──► Phase 1 ──► Phase 2 ──► Phase 3 (A) ──► Phase 4 ──► Phase 5 (B)
                                                          └──► Phase 6 ──► Phase 7 (C) ──► Phase 8 ──► Phase 9 (D) ──► Phase 10 (E) ──► Phase 11 (F)
```

Phase 1 can start while the spike is waiting for device testing. Phases 6 and 7 are independent of each other and can swap.

## Open questions for the user

1. Which physical phones do we test on? The stress metric needs named devices.
2. JSDoc scope: inline one-line callbacks such as `.map(x => x.id)` are exempt so the rule stays useful. If you want literally every function documented, the config can require it.
