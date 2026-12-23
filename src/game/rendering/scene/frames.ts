import { ENEMY_IDS } from '@/game/content';
import { CODE_GLYPHS, DIRECTIONS, characterKey } from '../sprites';
import type { Frame, PropKind, SpriteAtlas } from '../sprites';

/** Every frame the renderer draws, looked up once so the per-frame code only indexes arrays. */
export interface FrameTable {
  /** Teammate frames: `enemies[kindIndex][direction]`. */
  readonly enemies: readonly (readonly Frame[])[];
  readonly player: readonly Frame[];
  readonly props: Readonly<Record<PropKind, Frame>>;
  readonly glyphs: readonly Frame[];
  readonly gem: Frame;
  readonly puff: Frame;
  readonly shadow: Frame;
  readonly bit: Frame;
  readonly duck: Frame;
  readonly ringBlue: Frame;
  readonly ringOrange: Frame;
  readonly hpBack: Frame;
  readonly hpFill: Frame;
  readonly hpLow: Frame;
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
  const directions = Array.from({ length: DIRECTIONS }, (_, d) => d);
  return {
    enemies: ENEMY_IDS.map((id) => directions.map((d) => need(atlas, characterKey(id, d)))),
    player: directions.map((d) => need(atlas, characterKey('player', d))),
    props: {
      desk: need(atlas, 'prop:desk'),
      plant: need(atlas, 'prop:plant'),
      printer: need(atlas, 'prop:printer'),
      cooler: need(atlas, 'prop:cooler'),
    },
    glyphs: CODE_GLYPHS.map((_, i) => need(atlas, `glyph:${String(i)}`)),
    gem: need(atlas, 'gem'),
    puff: need(atlas, 'puff'),
    shadow: need(atlas, 'shadow'),
    bit: need(atlas, 'bit'),
    duck: need(atlas, 'duck'),
    ringBlue: need(atlas, 'ring:blue'),
    ringOrange: need(atlas, 'ring:orange'),
    hpBack: need(atlas, 'hp:back'),
    hpFill: need(atlas, 'hp:fill'),
    hpLow: need(atlas, 'hp:low'),
  };
}
