# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + React + TypeScript (strict) + Tailwind for UI; Three.js orthographic top-down camera for the game canvas; Rapier 2D; Howler. Frontend-only, Vercel static. (Source: CLAUDE.md section 3.)

## Users

Casual-to-mid-core mobile players (portrait, one thumb, short sessions, "one more sprint") who know the survivors-like genre (Vampire Survivors, Survivor.io). Secondary: desktop players (WASD) and, later, two players on one desktop/tablet (co-op). Many are people who work in or around software and recognize the office jokes.

## Product Purpose

A 3-minute survivors-like. You are a software developer surviving one sprint: teammates keep arriving at your desk with "quick" tasks, your laptop auto-fires code at them, you only move, each level-up is a "Sprint Retro" pick of 1 of 3 upgrades. Success: a readable, funny, replayable run with a different build each time, and a satisfying evolution moment.

## Positioning

The enemies are colleagues who mean well; the horde is workplace requests, not monsters. The weapons are developer tooling reinterpreted as gear (rubber duck, force push, CI pipeline, server rack). The joke is the product: humor-driven developer-life survivors-like, never mean-spirited.

## Operating Context

Phone in portrait, played with one thumb on a virtual joystick; HUD and level-up modal are React DOM over a Three.js canvas. Runs last 180 s. Art direction fixed by the engine: straight-down orthographic camera, people and furniture seen from above, 300+ enemies on screen at 60 fps, everything massed is instanced.

## Capabilities and Constraints

- Language English only; all UI text in one `strings` module.
- No real company or person names. No backend, accounts or analytics in v1.
- Art is produced procedurally: code-drawn flat shapes, glyph atlases for code projectiles, simple low-poly meshes. No sprite-sheet pipeline in v1. (Confirmed by user.)
- Terms: story points (in-run currency), equity (meta currency), Sprint Retro (level-up screen), Crashed / Reboot (co-op down and revive).
- Roster per CLAUDE.md section 2 (Junior Dev, Product Manager, Designer, QA, Sales, Manager, CEO boss, later Auditor); weapons and passives per section 2.
- Undecided: final product name (working title kept: Sprint Survivors, confirmed), starting character order (Junior first).

## Brand Commitments

Working title "Sprint Survivors" (kept by user). Tone: developer-life humor, affectionate toward the enemies. No real companies or people.

## Evidence on Hand

CLAUDE.md only. No art, audio, screenshots, or existing code. Nothing about retention, audience size or performance is measured yet; do not invent.

## Product Principles

1. Readable chaos: the player and the threats must read instantly in a 300-enemy swarm.
2. The joke carries through everything: copy, enemy design, upgrade names, even loading states.
3. One thumb, one glance: every interface moment is operable and legible at phone size.
4. Everyone who attacks you means well; never mean-spirited.
5. Performance is design: no effect or style that breaks 60 fps on a mid-range phone.

## Accessibility & Inclusion

Respect prefers-reduced-motion, screen-shake toggle, damage-numbers toggle, 44 px touch targets, contrast and keyboard/focus basics; threat vs. friendly must not rely on color alone.
