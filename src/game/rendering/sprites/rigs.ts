import type { EnemyId } from '@/game/content';
import {
  ARM,
  CARD,
  LEG,
  PACK,
  TORSO,
  paintArm,
  paintCardAndArms,
  paintLeg,
  paintPack,
  paintTorso,
} from './body';
import type { BodyStyle } from './body';
import { DESK, paintDesk } from './desk';
import { HEAD_RADIUS, paintHead } from './head';
import type { HeadStyle } from './head';
import { SKIN } from './paint';
import { DESK_GEAR, HEAD_GEAR, OVERLAY_GEAR, UNDER_DESK_GEAR } from './gear';
import { part } from './part';
import { TEAMMATE_STYLES } from './teammateStyles';
import type { PersonStyle } from './teammateStyles';
import type { PartDef, RigDef } from './rig';

/** Walk-cycle swing of the legs, in radians. */
const LEG_SWING = 0.55;
/** Head size relative to the body: closer to real proportions than a big-headed cartoon. */
const HEAD_SCALE = 0.8;
/** How high the torso and head rise on each step, in design units. */
const BODY_BOB = 2.4;

/**
 * The two legs: they swing against each other around the hips as the character walks.
 *
 * @param k - Size multiplier.
 * @param style - The character's clothes.
 * @returns The left and right leg.
 */
function legs(k: number, style: BodyStyle): PartDef[] {
  return [-1, 1].map((side) =>
    part(k, {
      key: side < 0 ? 'legL' : 'legR',
      w: LEG.w,
      h: LEG.h,
      pivotY: -6.5,
      x: side * 5,
      y: -12,
      swing: LEG_SWING,
      phase: side < 0 ? 0 : 1,
      paint: (g) => {
        paintLeg(g, style);
      },
    }),
  );
}

/**
 * The torso: it rises a little on every step.
 *
 * @param k - Size multiplier.
 * @param style - The character's clothes.
 * @returns The torso part.
 */
function torso(k: number, style: BodyStyle): PartDef {
  return part(k, {
    key: 'torso',
    w: TORSO.w,
    h: TORSO.h,
    x: 0,
    y: -21,
    bob: BODY_BOB,
    paint: (g) => {
      paintTorso(g, style);
    },
  });
}

/**
 * The head: it bobs higher than the body and tilts slightly with each step, around the neck.
 *
 * @param k - Size multiplier.
 * @param style - The character's head style.
 * @param wobble - Extra idle sway in radians.
 * @returns The head part.
 */
function head(k: number, style: HeadStyle, wobble = 0): PartDef {
  return part(k, {
    key: 'head',
    w: 46,
    h: 46,
    pivotY: 10,
    x: 0,
    y: -25,
    swing: 0.07,
    bob: BODY_BOB * 1.5,
    wobble,
    paint: (g) => {
      // A head at natural proportions (smaller than the toy-like version) sits better on the body.
      g.scale(HEAD_SCALE, HEAD_SCALE);
      paintHead(g, style);
    },
  });
}

/**
 * Builds the puppet for one teammate: legs, an optional backpack, torso, the held card, and the head.
 *
 * @param key - The rig's key.
 * @param s - The character's look.
 * @returns The rig.
 */
function teammateRig(key: string, s: PersonStyle): RigDef {
  const k = s.k;
  const parts: PartDef[] = legs(k, s);
  const backpack = s.backpack;
  if (backpack) {
    parts.push(
      part(k, {
        key: 'pack',
        w: PACK.w,
        h: PACK.h,
        x: 0,
        y: -23,
        bob: BODY_BOB,
        paint: (g) => {
          paintPack(g, backpack);
        },
      }),
    );
  }
  parts.push(
    torso(k, s),
    part(k, {
      key: 'card',
      w: CARD.w,
      h: CARD.h,
      x: 0,
      y: -20,
      bob: BODY_BOB * 1.2,
      wobble: 0.13,
      paint: (g) => {
        paintCardAndArms(g, s);
      },
    }),
    head(k, s),
  );
  return { key, parts, width: 34 * k, height: (36 + HEAD_RADIUS + 3) * k };
}

/**
 * Builds the puppet for the player: legs behind a wheeled desk, a hooded torso, typing arms, a head
 * with headphones, and the desk drawn in front.
 *
 * @param s - The player's look.
 * @returns The rig.
 */
function playerRig(s: PersonStyle): RigDef {
  const k = s.k;
  const arms = [-1, 1].map((side) =>
    part(k, {
      key: side < 0 ? 'armL' : 'armR',
      w: ARM.w,
      h: ARM.h,
      pivotY: -8,
      x: side * 13,
      y: -28,
      phase: side < 0 ? 0 : 1,
      bob: BODY_BOB,
      wobble: 0.32,
      paint: (g) => {
        paintArm(g, s);
      },
    }),
  );
  const desk = part(k, {
    key: 'desk',
    w: DESK.w,
    h: DESK.h,
    x: 0,
    y: -18,
    bob: BODY_BOB * 0.5,
    paint: (g) => {
      paintDesk(g);
    },
  });
  return {
    key: 'player',
    // Back to front. Gear is gated by the player's passives (see PartDef.gear), so every upgrade
    // adds something to look at without changing how the character is built.
    parts: [
      ...legs(k, s),
      torso(k, s),
      ...arms,
      head(k, s, 0.04),
      ...HEAD_GEAR.map((spec) => part(k, spec)),
      ...UNDER_DESK_GEAR.map((spec) => part(k, spec)),
      desk,
      ...DESK_GEAR.map((spec) => part(k, spec)),
      ...OVERLAY_GEAR.map((spec) => part(k, spec)),
    ],
    width: 56 * k,
    height: 58 * k,
  };
}

/** The player's look: a dev in a cyan hoodie with headphones. */
const PLAYER_STYLE: PersonStyle = {
  k: 1.15,
  skin: SKIN,
  hair: ['#6D4A8A', '#3E2A5E', '#1D1236'],
  hairStyle: 'messy',
  shirt: ['#9BFFF0', '#29D3C2', '#0E8E92'],
  pants: ['#4F5B93', '#343F70', '#1F2748'],
  shoes: ['#FFFFFF', '#DDE2FA', '#A3ABD6'],
  trim: '#FFFFFF',
  hoodie: true,
};

/**
 * Every character rig in the game, keyed by teammate id and "player".
 *
 * @returns The rigs in a fixed order.
 */
export function buildRigs(): Record<string, RigDef> {
  const rigs: Record<string, RigDef> = { player: playerRig(PLAYER_STYLE) };
  for (const id of Object.keys(TEAMMATE_STYLES) as EnemyId[]) {
    rigs[id] = teammateRig(id, TEAMMATE_STYLES[id]);
  }
  return rigs;
}

/** The built rigs, shared by the atlas (which paints their parts) and the renderer (which poses them). */
export const RIGS: Record<string, RigDef> = buildRigs();
