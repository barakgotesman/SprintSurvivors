# CLAUDE.md — Sprint Survivors (working title)

A fast **top-down 2D survivors-like** (Vampire Survivors / Survivor.io genre), rendered with Three.js through a straight-down orthographic camera, with a React front end around it.

You play a **software developer** trying to survive one sprint. Teammates keep walking up to your desk to hand you "quick" tasks, and there are hundreds of them. Your laptop fires lines of code at them automatically, you only move, and every level-up lets you pick one of three upgrades for your setup. Humor-driven, mobile-first.

This file is the source of truth for the project. Read it before making architectural decisions, and update it in the same change when architecture, commands or rules change.

**Language:** the whole project is in English: UI text, code, comments, identifiers, docs, commit messages. There is no Hebrew or RTL layer. Keep UI strings in one `strings` module (not scattered in JSX) so localization stays possible later.

---

## 1. Product brief

- **Core loop (a 3-minute "sprint"):** move -> laptop auto-fires code at nearby teammates -> they drop story points -> collect them -> level up -> pick 1 of 3 upgrades -> survive escalating waves -> the CEO shows up at 2:30 -> survive until the sprint ends at 3:00.
- **Why it should feel good:** one-finger control, short runs ("one more sprint"), a different build every run, a satisfying evolution moment, readable chaos on screen.
- **Tone:** developer-life humor. Everyone who attacks you means well, which is the joke. Never mean-spirited, no real company or person names.
- **Platforms:** mobile first (portrait, touch joystick), desktop second (WASD / arrows). Target 60 fps on a mid-range phone with 300+ enemies on screen. Local 2-player co-op (desktop and tablet) is planned as a later mode, see section 15.
- **No backend, accounts or analytics in v1.** Everything runs client-side and progress is persisted locally. If a real requirement appears later (leaderboards, sync), record the decision in `docs/decisions/` first.

---

## 2. Theme and content

### The player
A developer at a desk-on-wheels (top-down sprite: shoulders, head with headphones, a laptop in front). Starting weapon: **the Laptop**, which types out lines of code as projectiles (`const`, `=>`, `{}`, `;`, `if`, `0xFF`...). Rendered as small glyph sprites that fly toward the nearest teammate.

### Enemies: teammates with "tasks"
Each enemy is a person seen from above, holding a task card, with a short speech bubble from a pool of flavor lines. Defeating one means "closing the task".

| Enemy | Role in the swarm | Flavor lines |
|---|---|---|
| Junior Dev | Basic swarm unit | "Can you review my PR?", "Quick question..." |
| Product Manager | Fast, comes in groups | "Can we add one tiny feature?", "What's the ETA?" |
| Designer | Medium, spawns in pairs | "Just one small change", "Can it pop more?" |
| QA | Leaves bug-puddle hazards that slow you | "Found a bug", "Steps to reproduce:" |
| Sales | Very fast, low HP | "The client needs it today!", "I already promised it" |
| Manager | Tank. Heavy physics body, big knockback | "Let's sync", "Got a minute?" |
| **The CEO** (boss, 2:30) | Slow, huge, summons meetings | "ASAP!", "Why isn't it done?" |
| *The Auditor* (later boss) | Spawns compliance zones | "Where is the documentation?" |

Each enemy type is data: HP, speed, contact damage, story points dropped, model, flavor-line keys.

### Weapons and upgrades (the setup around the computer)
Two kinds, both pure data in `content/`. Each has a max level.

**Weapons (active damage):**

| Weapon | Behavior |
|---|---|
| Laptop | Auto-fires lines of code at the nearest teammate. Upgrades: rate, damage, count, pierce. |
| Rubber Duck | Ducks orbiting you; they "debug" teammates on touch (damage and knockback). |
| Force Push | Periodic shockwave around you (`git push --force`). Knocks back enemies and props (uses physics). |
| Stack Overflow | Rains copy-pasted answers in an area around you. |
| CI Pipeline | A beam sweeping in a line, running "all checks" through everything in its path. |
| Server Rack | Drops a rack that blocks and crushes (physics prop). |

**Passives (stat modifiers):**

| Passive | Effect |
|---|---|
| Mechanical Keyboard | Fire rate |
| Clean Code | Damage |
| Second Monitor | +1 projectile |
| Noise-Cancelling Headphones | Damage reduction |
| Standing Desk | Move speed |
| Slack Notifications | Pickup radius (story points fly to you) |
| Espresso | Heals, raises max HP |
| Unit Tests | A shield that absorbs hits and recharges |

**Evolutions (key retention feature).** A weapon at max level plus a specific passive evolves into a stronger weapon (a special card, or a boss chest). Examples, tune freely:
- Laptop (max) + Mechanical Keyboard -> **Autocomplete**: a continuous stream with homing.
- Rubber Duck (max) + Espresso -> **Rubber Duck Army**: more ducks that also heal you on hit.
- Force Push (max) + Slack Notifications -> **Hotfix Deploy**: repeating shockwave that pulls story points and enemies inward.
- CI Pipeline (max) + Unit Tests -> **Green Build**: a beam that also shields you.

### Level-up language
The level-up screen is a "Sprint Retro": "Pick one improvement". The currency dropped by enemies is **story points**. Meta currency between runs is **equity**.

### Progression
- **In-run:** story points -> level -> pick 1 of 3. Reroll and banish can be unlocked later.
- **Meta (between runs):** equity buys permanent upgrades (HP, damage, luck) and unlocks characters with a different starting setup (Junior, Senior, DevOps, Intern). Save data is versioned and validated with Zod.
- **Win condition:** survive until 3:00. Beating the CEO gives a bonus and a chest.

---

## 3. Stack

| Concern | Choice | Notes |
|---|---|---|
| Language | TypeScript (strict) | No `any`. Isolate and explain it if unavoidable. |
| Build | Vite | |
| UI | **React** | Everything that is not the game canvas: menus, HUD, upgrade cards, results, meta shop, settings, codex. |
| Styling | **Tailwind CSS** | Utility-first, design tokens in `tailwind.config`. |
| UI components | shadcn/ui (optional) | Dialogs, sliders, toggles for settings. |
| UI state | Zustand | UI and meta state only. The simulation owns its own state. |
| UI motion | Framer Motion | Cards, modals, transitions. |
| Graphics | **Three.js** with an orthographic top-down camera | `InstancedMesh` for all mass objects. Mounted imperatively inside a React component (not React Three Fiber, see section 5). |
| Physics | Rapier 2D (`@dimforge/rapier2d-compat`) | Zero gravity, used selectively (section 6). |
| Sound | **Howler.js** | Sound effects with audio sprites, music loop, volume and mute. Procedural extras via the Web Audio API only if needed. |
| Validation | Zod | Persisted data, imports, env vars. |
| Tests | Vitest (unit), Playwright (E2E, mobile viewport) | |
| Hosting | Vercel (static) | |

**Project shape:** frontend-only, single package, no workspaces, no backend.

---

## 4. Architecture and folder structure

### 4.1 Layers (imports flow downward only)

```text
L0  lib/                  tiny shared helpers: vec2, seeded RNG, ids, assert. Imports nothing from the project.
L1  game/content/         data only, plus its types and ids.        Imports: lib
    strings/              all English text.                         Imports: nothing
L2  game/sim/             PURE simulation (the rules).              Imports: lib, content
    game/meta/            PURE meta rules (equity, unlocks, shop).  Imports: lib, content
L3  game/physics/         ADAPTERS: they implement a port or read   Imports: lib, content, sim (types and
    game/rendering/       sim state and events. They never hold     read-only state)
    audio/                authoritative game state.
    input/
L4  game/engine/          wires sim + adapters, owns the loop and the run lifecycle.   Imports: L0 to L3
L5  game/bridge/          the only thing React sees: commands in, snapshot + events out.
                          Loads the engine lazily.                                      Imports: engine (dynamic)
L6  features/ app/ components/ state/ storage/    React UI and persistence.
    Features import only: bridge, state, components, strings, assets, and the pure data modules
    game/content and game/meta. Never sim, engine, physics or rendering.
```

If a file does not clearly belong to one layer, the design is unclear: stop and decide first. These rules are enforced by tooling (section 4.5), not by memory.

### 4.2 Folder tree

```text
sprint-survivors/
├── CLAUDE.md  README.md  .env.example  index.html  vite.config.ts  tailwind.config.ts
├── eslint.config.js          includes the layer-boundary rules
├── .dependency-cruiser.cjs   layer rules, cycle check, orphan check (runs in npm run check)
├── public/                   static files served as-is (favicon, manifest, social image)
├── docs/                     architecture.md, balance.md, audio.md, decisions/ (ADR-style)
├── scripts/                  dev-only Node/TS scripts, never imported by src/
│   ├── balance/              headless bot runs of the pure sim, writes reports
│   ├── validate-content.ts   Zod-checks every content file and cross-references (ids exist)
│   └── assets/               glyph-atlas packing, audio-sprite generation
├── tests/
│   ├── e2e/                  Playwright specs (phone and desktop viewports)
│   └── fixtures/             seeds, recorded command replays, golden state hashes
└── src/
    ├── main.tsx
    ├── lib/                  vec2, rng (seeded), ids, assert
    ├── strings/              ui.ts, teammates.ts, upgrades.ts, flavor.ts (content holds keys only)
    ├── assets/               textures/, audio/, fonts/, manifest.ts (typed ids -> files; the only
    │                         place that names asset files)
    ├── app/                  shell, lazy screen routing, providers, error boundary (no game rules)
    ├── features/             one folder per screen or area; colocated components, hooks, local helpers
    │   ├── menu/             title, mode select, character select
    │   ├── lobby/            co-op join screen and device assignment (section 15)
    │   ├── run/              CanvasHost, HUD, joystick view, pause, loading overlay
    │   ├── upgrades/         Sprint Retro modal and cards (solo layout and split co-op layout)
    │   ├── results/          end-of-sprint summary
    │   ├── meta-shop/        equity shop, characters, unlocks
    │   ├── codex/            teammates and items met so far
    │   └── settings/         volume, reduced motion, screen shake, damage numbers, physics level
    ├── components/           ui/ (shadcn), common/, layout/, feedback/ (shared presentational UI)
    ├── state/                Zustand stores for UI-side state: settingsStore, profileStore, uiStore
    ├── storage/              schemas/ (Zod), repositories/ (settings, profile, runHistory),
    │                         migrations/, localStore.ts (safe localStorage wrapper)
    ├── audio/                AudioService (Howler, generic), soundMap.ts (event -> sound),
    │                         music.ts, voiceLimiter.ts
    ├── input/                keyboard.ts, gamepad.ts, touch.ts (pure joystick math), deviceAssignment.ts,
    │                         intent.ts (device events -> normalized per-player intent)
    ├── dev/                  debug panel, spawn tools; loaded only behind import.meta.env.DEV
    └── game/
        ├── content/          enemies, weapons, passives, evolutions, characters, waves, props, modes,
        │                     balance (all tunables), ids, types
        ├── sim/              see 4.3
        ├── meta/             equity.ts, unlocks.ts, shop.ts  (pure, unit-tested)
        ├── physics/          world.ts (lazy WASM init), bodies.ts (pools), playerController.ts,
        │                     props.ts, adapter.ts (implements sim's PhysicsPort)
        ├── rendering/        renderer.ts (resize, WebGL context-loss recovery), cameraRig.ts,
        │                     scene/ (floor, props, light), instancing/ (one pool per massed type),
        │                     sprites/ (glyph atlas), vfx/ (particles, flashes, floating numbers, shake),
        │                     disposal.ts (frees GPU resources on teardown)
        ├── engine/           loop.ts, lifecycle.ts, adapters.ts, index.ts
        └── bridge/           engineClient.ts, commands.ts, runStore.ts, types.ts
```

### 4.3 The simulation (`game/sim`)

```text
sim/
├── index.ts          public API only: createSim(config), step(sim, commands, dt) -> events, snapshot helpers
├── commands.ts       SimCommand union (setIntent(playerIndex, vector), chooseUpgrade(...), ...)
├── events.ts         SimEvent union (enemyKilled, levelUp, playerCrashed, bossSpawned, ...)
├── ports.ts          interfaces the sim needs from the outside (PhysicsPort); no implementations
├── nullPhysics.ts    a simple PhysicsPort for headless runs, tests and the "physics off" level
├── state/            world.ts (types + factory), pools/ (enemies, projectiles, pickups, players)
├── systems/          one file per system, each unit-tested alone
│   ├── pipeline.ts   THE ordered list of systems (single place that defines tick order)
│   ├── targeting, movement, steering, spatialHash, damage, deaths, pickups, leveling, spawning,
│   │   timeline (waves, surges, boss), revive, leash, coopScaling
│   └── weapons/      one file per behavior KIND (projectile, orbit, shockwave, zone, chain, turret)
│                     plus registry.ts; individual weapons are data in content, not code
└── camera/           frame.ts: pure "positions in, center and zoom out" used by the leash and the rig
```

Rules:
- **Tick order is explicit** in `pipeline.ts`: apply commands, targeting, steering and movement, physics sync, weapons, projectiles, damage, deaths and drops, pickups, leveling, spawning and timeline, event flush. Changing the order is a reviewed change.
- **Hot data is struct-of-arrays.** Enemies, projectiles, pickups and particles live in pooled typed arrays (`Float32Array` positions and velocities, `Uint8Array` flags) with an alive count and free list. Systems mutate them in place. This is the one deliberate exception to "immutable updates": it avoids per-entity objects and GC pauses with 300+ enemies, and it lets the renderer fill instance buffers straight from the arrays. Everything else (config, upgrade state, run summary) is plain immutable data.
- **Determinism:** seeded RNG only (never `Math.random`), no `Date.now`, fixed `dt`, stable iteration order. The same seed plus the same commands must give the same state hash.
- **Weapons are data plus a behavior kind.** `content/weapons.ts` says `behavior: "orbit"` with per-level parameters; `sim/systems/weapons/orbit.ts` implements it. A new weapon that reuses a kind is a data edit. A new kind is a new file, a registry entry, a test, and a render config.
- **Physics port.** Entities whose authority is Rapier (player controller, Managers, the CEO, props) have their transform copied into sim state once per tick at the "physics sync" step. The sim writes intents and impulses to the port, and Rapier returns contacts as events. This is the only two-way sync point in the whole engine.
- **Prev/current positions:** pools keep `prevX/prevY` so the renderer can interpolate between 60 Hz sim ticks on 120 Hz and 144 Hz displays.

### 4.4 Engine, bridge and state ownership

- **`game/engine`** is the only place that knows every adapter. `loop.ts` runs a fixed-step accumulator (1/60), caps catch-up steps to avoid a spiral of death, passes an interpolation alpha to render, and auto-pauses when the tab is hidden. `lifecycle.ts` owns `startRun`, `endRun` and an idempotent `teardown`. Each adapter implements `onEvents(events)` and `onFrame(alpha)`.
- **`game/bridge/engineClient.ts`** is the only file that dynamically imports `game/engine`, so the menu bundle never contains Three.js or Rapier. `types.ts` defines the contract React depends on (`Snapshot`, `UiEvent`, `Command`). `runStore.ts` is written only by the bridge; the UI reads it.
- **Settings reach the engine as commands** (`applySettings`), never by the engine importing a store. The engine imports no Zustand, no storage and no React.

| State | Owner | Who may read it |
|---|---|---|
| Mid-run gameplay state | `game/sim` | adapters (read-only), bridge (snapshot copy) |
| Transforms of physics-driven bodies | Rapier, copied to sim each tick | sim |
| Run snapshot for the UI (about 10 Hz) | `bridge/runStore` | features (selectors) |
| Settings and profile (equity, unlocks, bests) | `state/` stores, persisted through `storage/` | features, and the bridge (settings only, via commands) |
| Ephemeral UI (open modal, hover) | the component | the component |

### 4.5 Enforcement and conventions

- **Layer rules are lint errors:** `eslint-plugin-boundaries` (or `import/no-restricted-paths`) encodes section 4.1. `dependency-cruiser` runs in `npm run check` to catch cycles and orphan files. All checks run **locally**: `npm run check` is also the git pre-commit hook (`.githooks/pre-commit`, enabled by `npm install` through the `prepare` script). There is no hosted CI.
- **Public API per module:** each top-level module exposes an `index.ts`. Importing from another module's internals (`game/sim/systems/damage`) is a lint error. Use `@/` for cross-module imports and relative imports inside a module.
- **Colocate first.** A hook or component used by one feature stays in that feature. Promote it to `components/` only when a second feature needs it.
- **Content is data, text is strings.** `content/` holds numbers, ids and string keys. All human-readable text, including flavor lines, lives in `strings/`. Ids are derived from the content objects (`as const satisfies ...`), so a new enemy or weapon gets a type for free and `validate-content.ts` checks that every referenced id and string key exists.
- **Assets:** nothing outside `assets/manifest.ts` writes a file path. Textures, atlases and audio are loaded lazily with the run chunk, and the Rapier WASM is preloaded while the player is on character select.
- **`App.tsx` stays a composition root** (aim for < 80 lines). Constants have one owner (usually `content/balance.ts`). No magic numbers in `sim`.
- **Tests:** unit tests sit next to the code (`*.test.ts`). The sim also has a **golden-replay test**: a recorded `{ seed, mode, commandsByTick }` run headless with `nullPhysics`, comparing a state hash at fixed ticks, which catches accidental nondeterminism. Physics behavior is tested separately with Rapier running in Node. E2E lives in `tests/e2e`.
- **Failure handling:** WebGL context loss pauses the run, rebuilds GPU resources and resumes. A Rapier load failure switches to `nullPhysics`. Any engine exception shows the error boundary screen with a "back to menu" button and never leaves a running loop behind.

### 4.6 Where does X go?

| I want to add... | It goes in |
|---|---|
| A weapon using an existing behavior | `content/weapons.ts`, text in `strings/upgrades.ts`, icon in `assets/`, tests unchanged |
| A new weapon behavior | `sim/systems/weapons/<kind>.ts` + registry entry + unit test + render config in `rendering/` |
| A new teammate type | `content/enemies.ts`, text in `strings/teammates.ts`, geometry/material entry in `rendering/instancing/`, codex entry is automatic |
| A tunable number | `content/balance.ts` (or `content/modes.ts` for per-mode scaling), never inline |
| A new screen | `features/<name>/`, routed in `app/` |
| A new setting | `state/settingsStore` + `storage/schemas` + migration + an `applySettings` field handled by the engine |
| A persisted field | `storage/schemas` + a version bump + migration + test |
| A sound | file in `assets/audio`, id in `assets/manifest.ts`, mapping in `audio/soundMap.ts` |
| A debug tool | `dev/`, gated by `import.meta.env.DEV` |

---

## 5. Front-end first (how React and the game work together)

The front end is a first-class part of the product, not a thin wrapper. Most of what the player touches is React.

**React owns:** the main menu, HUD (HP, story-point bar, sprint timer, build panel listing weapons/passives with levels), the touch joystick, the level-up modal with three animated cards, pause, results, meta shop, codex, settings.

**The canvas owns:** the world: player, enemies, projectiles, pickups, props, VFX, floating damage numbers.

**Rules that keep them apart:**
1. **React never reads the sim every frame.** The bridge publishes a small, throttled snapshot (about 10 Hz) and discrete events into a Zustand store; components subscribe with selectors.
2. **React talks to the engine with commands**, not by touching sim state: `startRun(config)`, `chooseUpgrade(playerIndex, id)`, `pause()`, `setIntent(playerIndex, vector)`, `applySettings(settings)`. The bridge loads the engine lazily (section 4.4).
3. **The engine talks to React with events**: `levelUp(choices)`, `bossSpawned`, `runEnded(summary)`.
4. Three.js is mounted imperatively inside one React component (`CanvasHost`) with strict setup and teardown. **React Three Fiber is intentionally not used:** hundreds of instanced objects updated every frame are simpler and faster with direct buffer updates, and it keeps `game/rendering` independent from React.
5. Floating damage numbers and similar per-frame visuals are drawn in the canvas, never as DOM nodes.
6. The HUD is built mobile-first with Tailwind, respects safe-area insets, and uses real buttons with accessible names. Touch targets are at least 44 px.

---

## 6. Physics policy

The game is top-down, so Rapier 2D runs with **zero gravity**; floor friction is approximated with linear and angular damping. Hundreds of enemies as rigid bodies will not run on a phone, so responsibilities are split:

1. **Swarm movement is NOT physics.** Teammates use simple steering toward the player plus separation through a **spatial hash grid** in `game/sim`. This is what makes 300+ enemies cheap.
2. **Rapier is used where physics is the fun**, with a hard budget of about **60 active dynamic bodies**:
   - the player (kinematic character controller) against walls, desks and props, pushing props as they walk;
   - Managers and bosses as dynamic bodies that can be shoved, knocked back and slammed;
   - Force Push shockwaves and other knockback;
   - office props (chairs, printers, coffee machines) that slide, spin and slam into the swarm when pushed, shot or hit by a shockwave. A fast prop damages whatever it hits, so the player can use the room as a weapon;
   - the Server Rack weapon.
3. A body leaves the physics world when it dies or settles. Pool and reuse bodies and colliders.
4. Run Rapier at a fixed timestep (1/60) in lockstep with the sim. Never step physics from the render loop with a variable dt.
5. A `physicsLevel` setting (off / light / full) lets low-end devices degrade gracefully; the default comes from a quick startup benchmark.
6. Load the Rapier WASM lazily behind a loading screen, and degrade to "no physics extras" if it fails to load.
7. The sim talks to Rapier only through the `PhysicsPort` interface (section 4.3). With `nullPhysics` the sim runs headless in Node for tests and the balance bot.

---

## 7. Rendering rules

- **Camera: fixed orthographic camera straight above the arena** (up vector = -Z, so screen-up is -Z and screen-right is +X), smooth follow, slight zoom-out as the swarm grows. No perspective and no tilt.
- **Art direction: detailed, shaded 2D mobile-game art in the style of Survivor.io, not flat vector.** Source of truth is `docs/design.md`; the reference build is `prototypes/visual-slice/v3.html`. Thin dark-tint edges (never thick black outlines), layered gradients, soft contact shadows, glossy game UI. No flat "AI sticker" look.
- Art is designed for a top-down view. People are drawn from above (shoulders, hair, a face cheated onto the front edge, hands holding a task card); desks, chairs, printers and monitors are seen from above. Every character, prop and glyph is painted once into an offscreen sprite and drawn as an instanced textured quad (a baked atlas), so detailed art still costs one draw call per type. Readability beats detail: the player must always be visible in a swarm.
- **Palette:** indigo patterned office carpet, a cyan accent for the player and their code, saturated warm and varied colors per teammate type so threats read instantly, gold for story points. Colors carry meaning (cyan yours, orange task cards incoming, gold reward).
- **Code projectiles:** a small texture atlas of glyph snippets drawn onto instanced quads, so thousands of "lines of code" cost one draw call.
- Everything massed is instanced, one draw call per render layer (floor, props, shadows, pickups, characters, projectiles, VFX, text). All character types share one atlas mesh, Y-sorted on the CPU each frame; shadows are their own unrotated layer; light stays fixed (directional bakes, not rotated quads). Sprites are baked at build time by `scripts/assets/bake-atlas.ts`. Details in `docs/plan.md` section 0. Update instance data in one pass per frame.
- Particles, hit flashes and floating numbers use pooled objects. No per-frame allocations in hot paths (reuse vectors and matrices).
- Respect `prefers-reduced-motion`; provide a screen-shake toggle and a damage-numbers toggle.
- Dispose geometries, materials and textures on teardown. No leaked listeners or timers.

---

## 8. Sound

- **Library:** Howler.js behind a small `audio/` wrapper, so the rest of the code calls `audio.play('level-up')` and never imports Howler directly.
- **Unlock on first input** (mobile browsers block audio until a user gesture), and respect mute and volume from settings.
- Use **audio sprites** (one file, many sounds) to keep loading small, and a hard cap on concurrent voices so a big swarm doesn't turn into noise.
- **Sound design ideas:** each shot is a soft keyboard clack with random pitch variation; a kill is a short "ticket closed" blip; story points collect with a rising tick; level-up is a Slack-style notification; healing is a coffee sip; the CEO arrives with a calendar-alarm jingle; Force Push is a deep server-room thump; a quiet office ambience and a looping lo-fi track underneath.
- Sound reacts to sim **events** (not polling), through an event-to-sound map in `audio/`.
- Document the sound map in `docs/audio.md`.

---

## 9. Starting balance

| Value | Start |
|---|---|
| Run length | 180 s |
| Player HP | 100; contact damage per hit 5 to 18 depending on enemy; ~0.4 s invulnerability |
| Player speed | 7 units/s |
| Laptop | fires every 0.55 s, damage 15, projectile speed 22 units/s |
| XP to next level | `3 + level * 2.2` story points; basic enemies give 1, Managers 3, boss 6 per drop |
| Spawn interval | `max(0.1, 0.62 - t * 0.0034)` seconds |
| Enemy scaling | HP x `(1 + t / 90)`, speed x `(0.92 + t / 480)` |
| Surges | ring of enemies at 0:35 and 1:10 |
| Boss | 900 HP, slow, spawns at 2:30 in the full game |

Expect to retune everything for the new theme. Keep `scripts/balance/` (headless bot runs of the pure sim) to check that a reasonable build can win and a careless one cannot. Record changes in `docs/balance.md`.

---

## 10. Data, validation and persistence

- Validate with Zod at every boundary: save data, imports, query flags, env vars.
- Persisted data (equity, unlocks, settings, best runs) lives behind repositories in `storage/`. Each stored shape has a version and a migration. Never silently change a stored shape.
- The sim receives a seed per run. The seed is shown on the results screen so runs can be shared and replayed.

---

## 11. Code documentation rules

- Every function (components, hooks and handlers included) has a JSDoc comment: a one-line purpose plus `@param`, `@returns`, `@throws` where they apply.
- Every non-trivial block (steering, spatial hash, coordinate math, physics sync, instancing updates, balance formulas) has an inline comment explaining **why**, not only what.
- Exported types get a short comment; non-obvious fields get their own.
- Keep comments accurate, and update them in the same change as the code.

---

## 12. Git rules

- Never commit or push unless explicitly asked. Staging, committing and pushing each need a direct request.
- **No AI attribution anywhere:** no `Co-Authored-By` trailers, no "Generated with" lines, no session URLs in commits, PR descriptions or branch names.
- Every commit is detailed: a concise summary line, then a body explaining what changed, why, which areas are affected, and any behavior or dependency impact.
- Never force-push, rewrite history or skip hooks unless explicitly asked.
- Never commit secrets, `.env` files or build output.

---

## 13. Working agreement

1. Read this file and inspect existing code before creating files. Do not overwrite working code you do not understand.
2. Work in small verifiable phases (section 14). Do not build everything in one pass.
3. Strict typing, simple solutions over premature abstraction, tests alongside logic.
4. Do not add dependencies without a clear reason, and explain meaningful additions.
5. After meaningful changes run typecheck, lint, unit tests and build, and report any that were not run.
6. Ask before adding product-level behavior that conflicts with this brief.

### Definition of done for a feature
Behavior matches the design; works at mobile and desktop sizes; loading, empty, error and success states handled; keyboard, focus, contrast and reduced-motion basics covered; persisted data validated; types and tests included; docs updated; no console errors; no leaked listeners, timers, audio nodes or GPU resources; sustained 60 fps on the target device with the standard stress scenario.

---

## 14. Phased plan

0. **Render spike (go/no-go):** prove the v3 art runs at 60 fps on real phones through the planned Three.js path before building on it. Throwaway code in `prototypes/spike/`. How each phase is built and verified: `docs/plan.md`.
1. **Foundation:** Vite + React + TypeScript strict + Tailwind, lint with the layer-boundary rules, dependency-cruiser, Vitest, folder skeleton with an `index.ts` per module, `strings` and `assets/manifest.ts`, `.env.example`, bundle-size budget for the menu chunk. (No README until the project is finished; it is written in phase 11.)
2. **Pure sim core:** headless fixed-step runner, seeded RNG, `players[]` array (length 1 now, 2 later, see section 15), struct-of-arrays pools, the system pipeline, `PhysicsPort` + `nullPhysics`, player movement, spatial hash, enemies chasing, the Laptop weapon, damage and death. Unit tests, a headless run and the first golden-replay test.
3. **Three.js rendering:** orthographic top-down scene, follow camera, instanced enemies, glyph-sprite projectiles, pickups, joystick input. First playable on a phone.
4. **Engine, React shell and bridge:** `game/engine` (loop with interpolation, lifecycle, auto-pause), `engineClient` lazy loading, `CanvasHost`, Zustand bridge, HUD, pause, menu, results screen.
5. **Progression loop:** story points, levels, the Sprint Retro modal with 3 animated cards, 6 to 8 weapons and passives, win and lose.
6. **Rapier 2D:** wrapper, kinematic player, knockback and Force Push, Managers and the CEO as bodies, pushable props, `physicsLevel` fallback, performance pass.
7. **Sound:** Howler wrapper, audio sprites, event-to-sound map, music, settings (volume, mute).
8. **Content and juice:** evolutions, boss chests, all teammate types with flavor lines, wave events, VFX, screen shake, codex.
9. **Meta progression:** equity, permanent upgrades, characters, versioned save.
10. **Local co-op (section 15):** join screen, second player input, shared camera, revive, co-op scaling and synergies.
11. **Polish and release:** balance with the headless bot, onboarding hint, accessibility pass, Playwright mobile E2E, Vercel deploy, and the README (written only now, once the project is finished).

Open product questions to settle before phase 1 (co-op questions are in section 15.7): the final project name (working title: Sprint Survivors) and which starting character comes first. Camera, language (English only) and stack are decided.

---

## 15. Local co-op: "Pair Programming" mode (exactly 2 players)

**Decision:** two players on the **same device and the same screen**, in the same map, in one shared run. The maximum is 2 players. No online or LAN play in this feature. The sim is deterministic and driven by per-player commands, so a network layer could be added later; if that ever becomes a requirement, record it in `docs/decisions/` first.

**Platforms:** desktop and tablet (landscape) only. The mode is hidden on phones, because two thumbs on one small screen is not a good experience. Solo mode is unchanged and stays the default.

### 15.1 Rules of the mode

- **Shared run:** one 3-minute sprint, one timer, one CEO boss. If both players are down at the same time, the sprint ends.
- **Separate builds:** each player has their own laptop, weapons and passives (a full set of slots each). Each laptop fires at the enemy nearest to *its own* player.
- **Shared progression:** story points go into one shared pool and one shared level. On level-up, *both* players get a Sprint Retro pick at the same time (two card sets side by side, each controlled with that player's input). The sim stays paused until both confirm, with a 10 s auto-pick so nobody can stall the run.
- **No friendly fire.** Players do not block each other: they overlap softly, so nobody can trap or grief the partner. Props and Managers can still be pushed by either player.
- **Down and revive:** at 0 HP a player is *Crashed* (not dead). The partner stands next to them for 3 s to *Reboot* them (revive at 40% HP, 2 s of invulnerability). A crashed player has a 15 s bleed-out timer; at 0 they are out for the rest of the run (spectate through the shared camera). Both crashed or out = sprint failed.
- **Co-op scaling (starting numbers):** enemy spawn rate x1.5, enemy HP x1.25, CEO HP x1.8, story points per kill x1.0 (shared pool, so each player levels slower individually but the team faster).
- **Co-op synergies (content):**
  - Passive **Pair Programming:** +15% damage and +10% fire rate for both players while they are within 6 units of each other. This is the reason to stay together.
  - Weapon **Code Review:** a beam between the two players that damages every enemy it crosses. Only appears in the upgrade pool in co-op.
  - Evolution **Merge Conflict:** needs the Force Push of one player and the Rubber Duck of the other.
  - Revive reward: the rebooted player drops a small shockwave (reuses Force Push).

### 15.2 Camera and map

- **One shared orthographic top-down camera** (no split screen: it would double the render cost and break the readable-chaos goal). It follows the midpoint between the two players.
- **Zoom to fit:** when the players move apart, the view size grows smoothly up to a limit (about 1.6x the solo view height).
- **Leash:** beyond that limit the players are softly clamped inside the visible area, so the pair can never lose each other. The one who is "behind" is not dragged; the one who is "ahead" simply stops at the edge.
- **Spawn ring** is computed around the shared view (the union of both players' surroundings), so enemies never pop in inside the view.
- The arena size is the same as solo. If the arena is bounded, the clamp also respects the walls.

### 15.3 Input and joining

- **Join screen** (`features/lobby`): "Press any key or gamepad button to join". The first device to press becomes P1, the second becomes P2. Both must be present before Start is enabled. Devices can be re-assigned from this screen.
- **Default keyboard split:** P1 = WASD, P2 = arrow keys. Pause = Esc, either player. Level-up cards: P1 uses 1-2-3, P2 uses 8-9-0 (or the gamepad d-pad and A).
- **Gamepads:** Gamepad API, one pad per player, with a dead zone. Keyboard plus one pad is a valid pair.
- **Disconnects:** if a pad disconnects, the sim pauses with a "Reconnect controller" overlay.
- The input module maps raw devices to `setIntent(playerIndex, vector)` commands. Nothing outside `input/` knows about keys or pads.

### 15.4 Architecture changes

| Area | Change |
|---|---|
| `game/sim` | `state.players: PlayerState[]` (length 1 or 2) from the start; `MAX_PLAYERS = 2` is a constant in `game/content`. Systems loop over players. Enemy target = nearest *living* player. New pure modules: `revive.ts`, `coopScaling.ts`, `camera-framing.ts` (pure function: positions in, center and zoom out). |
| `game/content` | Co-op scaling numbers live in `content/modes.ts`. Co-op-only items flagged `coopOnly: true` in the upgrade definitions; the offer-picker filters on the run's mode. Per-player upgrade state. |
| `game/physics` | A second kinematic character controller. Player-vs-player collisions are disabled by collision groups; revive uses a sensor, not a body. The ~60-body budget is unchanged. |
| `game/rendering` | Per-player material tint and an accent ring under each player; the camera uses `camera-framing`; damage numbers are tinted per player. |
| `game/bridge` | Commands take `playerIndex`. Snapshot has `players[]` (HP, state, build summary) plus shared timer and XP. New events: `playerCrashed`, `playerRebooted`, `levelUp(choicesByPlayer)`. |
| `features/run` | HUD shows two panels (P1 top-left, P2 top-right), one shared XP bar and timer. The level-up modal becomes a split modal in co-op. |
| `features/lobby` | New: join screen and device assignment. |
| `input` | Device adapters (keyboard scheme A/B, gamepad) behind one interface. |
| `storage` | Run summaries get `mode: "solo" | "coop"`. Best times and unlocks are tracked per mode. Equity earned in co-op is credited once to the single local profile. Bump the save version with a migration. |
| `audio` | Per-event voice limits matter more with two laptops: cap concurrent keyboard-click sounds, and give P2 a slightly different pitch so shots are distinguishable. |

### 15.5 Tests

- Pure unit tests: nearest-living-target selection, revive timing and cancel when the partner moves away, both-down ends the run, bleed-out, co-op scaling numbers, `camera-framing` (center, zoom limit, clamp), `coopOnly` filtering, per-player upgrade state, "both pick, auto-pick after 10 s".
- Headless bot run with 2 simulated players for a full sprint, checking determinism with the same seed and no NaN or runaway entity counts.
- Playwright (desktop viewport): join with two keyboard schemes, move both players at once, trigger a revive, finish a run, check the results screen shows both players.
- Performance check: 300+ enemies with 2 players and the zoomed-out camera at 60 fps on the target desktop, and at least 45 fps on a mid-range tablet.

### 15.6 Out of scope for this feature

Online or LAN play, more than 2 players, split screen, a separate co-op meta-progression tree, and a phone layout for co-op.

### 15.7 Open questions

1. Should the second player be a different character (different starting weapon) or the same developer with a color change? Suggested default: pick any two unlocked characters, duplicates allowed.
2. Should crashed players be allowed to keep moving slowly (crawl), or stay put? Suggested default: stay put, for clearer revive rules.
