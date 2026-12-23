/**
 * A character is a small puppet: a few parts (head, torso, legs, card...) drawn separately and moved
 * every frame, which is what makes it walk instead of slide. Each part is painted once into the
 * atlas; the renderer positions, rotates and squashes it per character per frame.
 *
 * All measurements are in design units (24 per world unit). The origin is the character's feet, x to
 * the right, y DOWN (so parts above the ground have negative y).
 */

import type { PassiveId } from '@/game/content';

/** How one part of a character is built and how it moves while walking. */
export interface PartDef {
  /** Unique within the rig; also the sprite's atlas key suffix. */
  readonly key: string;
  /** Size of the part's sprite. */
  readonly w: number;
  readonly h: number;
  /** The pivot (joint) relative to the sprite's centre. The part turns around this point. */
  readonly pivotX: number;
  readonly pivotY: number;
  /** Where the pivot sits on the character, relative to the feet. */
  readonly x: number;
  readonly y: number;
  /** How far the part turns while walking, in radians (zero for parts that do not swing). */
  readonly swing: number;
  /** 0 swings with the left leg, 1 swings against it (the opposite phase). */
  readonly phase: 0 | 1;
  /** How far the part bobs up and down while walking, in design units. */
  readonly bob: number;
  /** Extra sideways wobble at rest or while pestering, in radians (the flapping task card). */
  readonly wobble: number;
  /** When set, the part is only drawn once the player's passive reaches this level. */
  readonly gear?: { readonly id: PassiveId; readonly minLevel: number };
  /** Paints the part into a canvas whose origin is the sprite's centre. */
  readonly paint: (g: CanvasRenderingContext2D) => void;
}

/** A whole character: its parts in drawing order (back to front). */
export interface RigDef {
  readonly key: string;
  readonly parts: readonly PartDef[];
  /** Overall size in design units, for the shadow and hit feedback. */
  readonly width: number;
  readonly height: number;
}

/** How a character is moving right now. */
export interface Motion {
  /** Walk-cycle angle in radians; it advances while the character moves. */
  readonly phase: number;
  /** 0 standing still, 1 walking at full stride. */
  readonly walk: number;
  /** Seconds-based clock for idle and pestering motion. */
  readonly clock: number;
  /** 0 to 1: how hard the character is pestering the player (shakes the card). */
  readonly pester: number;
}

/** Where a part ends up this frame. */
export interface PartPose {
  /** Sprite centre relative to the character's feet, in design units (before facing and scale). */
  x: number;
  y: number;
  /** Rotation of the sprite in radians (before facing). */
  rotation: number;
  /** Vertical squash and stretch of the sprite (1 = none). */
  stretch: number;
}

/** Faster wobble while pestering, in radians per second. */
const PESTER_RATE = 22;
/** Idle wobble speed in radians per second. */
const IDLE_RATE = 3;
/** How much the whole body squashes and stretches in step with the stride. */
const STRIDE_STRETCH = 0.06;

/**
 * Works out where one part is and how it is turned, for the current motion. Legs and arms swing
 * around their joints, the body bobs with each step, and the held card flaps.
 *
 * @param part - The part.
 * @param motion - How the character is moving.
 * @param out - Receives the pose; reused so nothing is allocated.
 * @returns `out`.
 */
export function posePart(part: PartDef, motion: Motion, out: PartPose): PartPose {
  const stride = Math.sin(motion.phase + (part.phase === 1 ? Math.PI : 0));
  let angle = stride * part.swing * motion.walk;
  if (part.wobble > 0) {
    const rate = IDLE_RATE + (PESTER_RATE - IDLE_RATE) * motion.pester;
    angle += Math.sin(motion.clock * rate + part.x) * part.wobble * (0.4 + motion.pester);
  }
  // Each footfall lifts the body: a bounce twice per full stride cycle.
  const bounce = Math.abs(Math.sin(motion.phase)) * part.bob * motion.walk;
  const pivotX = part.x;
  const pivotY = part.y - bounce;
  // The sprite's centre is offset from the pivot; swing that offset around the joint.
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const offsetX = -part.pivotX;
  const offsetY = -part.pivotY;
  out.x = pivotX + offsetX * cos - offsetY * sin;
  out.y = pivotY + offsetX * sin + offsetY * cos;
  out.rotation = angle;
  out.stretch = 1 + Math.sin(motion.phase * 2) * STRIDE_STRETCH * motion.walk;
  return out;
}
