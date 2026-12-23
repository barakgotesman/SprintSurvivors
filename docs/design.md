# Design: detailed 2D, Survivor.io-grade, office humor

Status: direction approved by the user on the strength of `prototypes/visual-slice/v3.html`. That file is the visual reference; when this document and the prototype disagree, fix whichever is wrong in the same change.

History (so nobody re-litigates it): the first idea was a flat "assembly instruction leaflet" look (thick black outlines, three inks, dark gray floor). It was rejected as gray, boring, and "AI slop". v2 (bright flat vector) was rejected for the same reason. v3 (detailed shaded sprites, glossy game UI) is approved.

## 1. Principles

1. **Detailed, shaded, hand-painted feel.** Layered gradients, a light source at the top-left, soft contact shadows, thin edges tinted a dark shade of the fill. Never thick black outlines, never flat single-color fills.
2. **Readable chaos.** Each teammate type differs by silhouette and color, the player always has a light pool and an HP capsule under them, and the swarm never hides the player for long.
3. **The joke is visible.** Faces (worried, angry), task cards with sticky notes, flavor-line speech bubbles, a gold "tasks closed" counter.
4. **Color means something.** Cyan is yours, orange task cards are incoming, gold is reward. Teammate body colors are varied so types are told apart at a glance.
5. **Game UI, not web UI.** Glossy gradient panels, hairline borders, inner highlights, chunky rounded numerals, gold accents. No thick borders, no colored glow shadows, no emoji icons.
6. **Performance is part of the design.** Detail is baked into sprites once; per frame we only draw textured quads.

## 2. World

- **Floor:** indigo corporate carpet tiles (48 unit cells) with a woven diamond motif, tone shifts per tile, bevelled seams and speckle. A soft cool light pool follows the player and a dark vignette closes the edges.
- **Props (seen from above, with soft shadows):** desk with monitor, keyboard, mouse, mug, papers and a chair; plant; printer; water cooler. Placed by a hash of the map cell so rooms feel populated without a stored map. Later props (server rack, coffee machine, chairs that slide) reuse the same sprite pipeline and become physics bodies in phase 6.
- **Camera:** straight-down orthographic, zoom about 1.7 px per world unit on a phone, per CLAUDE.md section 7.

## 3. Characters

All drawn facing up and rotated toward their target. Baked at 4 px per world unit, with a white "flash" variant baked for hit feedback.

| Type | Look | Notes |
|---|---|---|
| Player | Cyan hoodie, white headphones with cyan cups, wood desk on wheels, coffee mug, laptop with glowing code screen | Dashed rings are gone; a soft light pool and HP capsule mark the player |
| Junior Dev | Mustard hoodie, hood bump, purple backpack, brown hair, worried brows | Basic swarm |
| Product Manager | Magenta shirt, tall narrow shoulders, lanyard badge | Faster, in groups |
| Sales | Green jacket, small, speed lines behind | Very fast, low HP |
| Manager | Indigo suit, big, gray hair, angry brows, badge, bigger card | Tank, off-screen arrow indicator |
| Designer, QA, CEO, Auditor | To be drawn with the same recipe in phase 8 | CEO is 3x scale with a unique card |

Shared recipe: soft shadow, back item (pack/hood), shaded shoulders with a fold line, two arms with hands, task card (white, orange header, text lines, sticky note, soft shadow), head with ears, face on the front edge, hair cap with strands.

## 4. Effects

- **Code projectiles:** glowing cyan monospace glyphs (`=>`, `{}`, `;`, `0xFF`) baked into small sprites with a blurred glow.
- **Hits:** white flash sprite for 4 frames, floating damage number (white, crits larger and yellow), paper bits plus a puff on kill.
- **Pickups:** shiny gold story-point gems with a gentle pulse, magnetized to the player.
- **Damage feedback:** red screen-edge vignette while taking contact damage (off under reduced motion).
- **Manager arrows:** orange arrow at the screen edge for off-screen tanks.
- **Speech bubbles:** at most 3 at once, white gradient bubbles with a soft shadow, flavor lines from `strings/`.

## 5. UI (React, over the canvas)

| Area | Design |
|---|---|
| Top bar | Gold circular level badge overlapping a full-width glossy cyan XP bar, round glass pause button |
| Below | Tasks-closed chip (gold check + count), timer centered in big outlined rounded numerals |
| Build | Glass slots with the item icon and a small gold "Lv" badge |
| Toast | One-line onboarding hint that fades after 9 s |
| HP | Capsule under the player on the canvas, not in the HUD |
| Sprint Retro | Dim backdrop; glass sheet with a gold ribbon title; three cards, each with a colored icon tile, name, one line, 5 level pips, hotkey number and a NEW tag. Hover or focus lifts the card and dims the rest |
| Joystick | Translucent glass ring and knob where the thumb lands |

Tokens (Tailwind): navy glass gradient `#2A3468 to #151A40`, gold `#FFE27A to #F2A91C`, cyan `#38E1FF`, blue `#2A7CFF`, text `#EEF1FF`, muted `#AEB8EE`. Fonts: Lilita One for numerals and headings, Nunito for body, JetBrains Mono only for code glyphs. Fonts are self-hosted in `assets/fonts` in the real build (the prototype uses the Google Fonts CDN).

## 6. Motion

Short and physical: panels rise with an exponential ease-out (about 300 ms), cards lift 3 px on hover, XP bar eases, damage numbers float up and fade in 0.7 s, enemies breathe (scale 1 +/- 2.5%) and sway slightly. Reduced motion removes the slide, the damage vignette and the sway. Screen shake and damage numbers have their own toggles.

## 7. Voice

Warm and funny, never mean-spirited. UI copy is short and direct. Teammates keep the flavor lines from CLAUDE.md. All text lives in `strings/`.

## 8. Anti-slop checklist (used at review)

1. No thick black outlines, no flat single-color characters.
2. No colored glow shadows on UI; neutral elevation only. (Glow on in-game projectiles is allowed: it is VFX.)
3. No emoji or unicode icons; every icon is drawn in the icon set.
4. No default fonts; no monospace outside code glyphs.
5. Every teammate readable by silhouette and by color.
6. Every string written for a real moment, no placeholders.
7. No real brands or people.

## 9. Open decisions

1. Final icon set: the prototype uses hand-written SVG symbols; decide whether to keep authoring them or commission a set.
2. Fonts: confirm Lilita One and Nunito on a real phone; consider a custom numeral face later.
3. Player visibility inside a dense swarm: add a clearer rim or a brief clear-out ring if playtests show the player gets lost.
4. Audio identity (keyboard clacks, ticket-closed blip) designed in phase 7.
