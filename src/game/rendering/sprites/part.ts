import type { PassiveId } from '@/game/content';
import type { PartDef } from './rig';

/** What it takes to describe one part; the rest defaults to "does not move". */
export interface PartSpec {
  readonly key: string;
  readonly w: number;
  readonly h: number;
  /** Where the joint sits on the character, relative to the feet (y is negative above the ground). */
  readonly x: number;
  readonly y: number;
  readonly paint: (g: CanvasRenderingContext2D) => void;
  /** Joint position relative to the sprite centre. */
  readonly pivotY?: number;
  readonly swing?: number;
  readonly phase?: 0 | 1;
  readonly bob?: number;
  readonly wobble?: number;
  /** The part is only drawn once this passive reaches this level (player upgrades made visible). */
  readonly gear?: { readonly id: PassiveId; readonly minLevel: number };
}

/**
 * Builds a part at the character's overall scale.
 *
 * @param k - Size multiplier.
 * @param spec - The part, in unscaled design units.
 * @returns The part definition.
 */
export function part(k: number, spec: PartSpec): PartDef {
  return {
    key: spec.key,
    w: spec.w * k,
    h: spec.h * k,
    pivotX: 0,
    pivotY: (spec.pivotY ?? 0) * k,
    x: spec.x * k,
    y: spec.y * k,
    swing: spec.swing ?? 0,
    phase: spec.phase ?? 0,
    bob: (spec.bob ?? 0) * k,
    wobble: spec.wobble ?? 0,
    gear: spec.gear,
    paint: (g) => {
      g.scale(k, k);
      spec.paint(g);
    },
  };
}
