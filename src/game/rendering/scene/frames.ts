import { CODE_GLYPHS, RIGS, partKey } from '../sprites';
import type { Frame, PropKind, RigDef, SpriteAtlas } from '../sprites';

/** A character puppet with the atlas frame of each of its parts, in the same order. */
export interface RigFrames {
  readonly def: RigDef;
  readonly frames: readonly Frame[];
}

/** Every frame the renderer draws, looked up once so the per-frame code only indexes arrays. */
export interface FrameTable {
  /** Character puppets by rig key: "player" and every teammate id. */
  readonly rigs: Readonly<Record<string, RigFrames>>;
  readonly props: Readonly<Record<PropKind, Frame>>;
  readonly glyphs: readonly Frame[];
  /** Gem tiers by value (gold, cyan, pink), plus the other pickups. */
  readonly gems: readonly [Frame, Frame, Frame];
  readonly coffee: Frame;
  readonly magnet: Frame;
  readonly chest: Frame;
  readonly puff: Frame;
  readonly shadow: Frame;
  readonly bit: Frame;
  readonly duck: Frame;
  readonly ringBlue: Frame;
  readonly ringOrange: Frame;
  readonly hpBack: Frame;
  readonly hpFill: Frame;
  readonly hpLow: Frame;
  /** Damage-number digits: normal (white) and big (gold), indexed 0 to 9. */
  readonly digits: { readonly normal: readonly Frame[]; readonly big: readonly Frame[] };
}

/**
 * Looks up one frame and fails loudly if it is missing, so a renamed sprite is caught at start-up
 * instead of drawing nothing.
 *
 * @param atlas - The built atlas.
 * @param key - The sprite key.
 * @returns The frame.
 * @throws {Error} When the atlas has no such sprite.
 */
function need(atlas: SpriteAtlas, key: string): Frame {
  const frame = atlas.frames.get(key);
  if (!frame) {
    throw new Error(`Atlas is missing sprite "${key}"`);
  }
  return frame;
}

/**
 * Looks up every frame the renderer needs.
 *
 * @param atlas - The built atlas.
 * @returns The resolved frame table.
 * @throws {Error} When any sprite is missing.
 */
export function resolveFrames(atlas: SpriteAtlas): FrameTable {
  const rigs: Record<string, RigFrames> = {};
  for (const [key, def] of Object.entries(RIGS)) {
    rigs[key] = { def, frames: def.parts.map((part) => need(atlas, partKey(key, part.key))) };
  }
  return {
    rigs,
    props: {
      desk: need(atlas, 'prop:desk'),
      plant: need(atlas, 'prop:plant'),
      printer: need(atlas, 'prop:printer'),
      cooler: need(atlas, 'prop:cooler'),
    },
    glyphs: CODE_GLYPHS.map((_, i) => need(atlas, `glyph:${String(i)}`)),
    gems: [need(atlas, 'gem'), need(atlas, 'gem:cyan'), need(atlas, 'gem:pink')],
    coffee: need(atlas, 'coffee'),
    magnet: need(atlas, 'magnet'),
    chest: need(atlas, 'chest'),
    puff: need(atlas, 'puff'),
    shadow: need(atlas, 'shadow'),
    bit: need(atlas, 'bit'),
    duck: need(atlas, 'duck'),
    ringBlue: need(atlas, 'ring:blue'),
    ringOrange: need(atlas, 'ring:orange'),
    hpBack: need(atlas, 'hp:back'),
    hpFill: need(atlas, 'hp:fill'),
    hpLow: need(atlas, 'hp:low'),
    digits: {
      normal: directions10().map((d) => need(atlas, `digit:${String(d)}`)),
      big: directions10().map((d) => need(atlas, `digitGold:${String(d)}`)),
    },
  };
}

/**
 * The digits 0 to 9.
 *
 * @returns An array of the ten digits.
 */
function directions10(): number[] {
  return Array.from({ length: 10 }, (_, d) => d);
}
