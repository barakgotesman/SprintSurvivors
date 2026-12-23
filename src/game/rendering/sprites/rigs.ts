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
import type { Shades } from './paint';
import { SKIN } from './paint';
import type { PartDef, RigDef } from './rig';

/** Everything that makes one character look different from another. */
interface PersonStyle extends HeadStyle, BodyStyle {
  /** Overall size multiplier. */
  readonly k: number;
  readonly backpack?: Shades;
}

/** What it takes to describe one part; the rest defaults to "does not move". */
interface PartSpec {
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
}

/** Walk-cycle swing of the legs, in radians. */
const LEG_SWING = 0.55;
/** How high the torso and head rise on each step, in design units. */
const BODY_BOB = 2.4;

/**
 * Builds a part at the character's overall scale.
 *
 * @param k - Size multiplier.
 * @param spec - The part, in unscaled design units.
 * @returns The part definition.
 */
function part(k: number, spec: PartSpec): PartDef {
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
    paint: (g) => {
      g.scale(k, k);
      spec.paint(g);
    },
  };
}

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
    pivotY: 12,
    x: 0,
    y: -26,
    swing: 0.07,
    bob: BODY_BOB * 1.5,
    wobble,
    paint: (g) => {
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
    parts: [...legs(k, s), torso(k, s), ...arms, head(k, s, 0.04), desk],
    width: 56 * k,
    height: 58 * k,
  };
}

/** The look of each teammate type (docs/design.md section 3). */
const TEAMMATE_STYLES: Record<EnemyId, PersonStyle> = {
  junior: {
    k: 1,
    skin: SKIN,
    hair: ['#9A6A46', '#684025', '#3C2314'],
    hairStyle: 'messy',
    shirt: ['#FFE08A', '#F2AE3D', '#B9761F'],
    pants: ['#5A6BA8', '#3E4C86', '#262F5E'],
    shoes: ['#F4F6FF', '#C9CEEA', '#8E96BF'],
    trim: '#7A4A12',
    hoodie: true,
    backpack: ['#8C7DFF', '#5546D1', '#34298F'],
  },
  pm: {
    k: 1,
    skin: ['#FFE0C8', '#EDB48C', '#C58A62'],
    hair: ['#6A5878', '#35283F', '#18111F'],
    hairStyle: 'neat',
    shirt: ['#FFB0D0', '#EE5C97', '#A92F66'],
    pants: ['#4A4F63', '#32364A', '#1F2233'],
    shoes: ['#6B3A18', '#4A2610', '#2B1408'],
    trim: '#FFD23F',
    badge: true,
    glasses: true,
  },
  sales: {
    k: 0.85,
    skin: ['#FFE6CF', '#F4BC93', '#C98A60'],
    hair: ['#FFE9A0', '#E5B24E', '#A8782A'],
    hairStyle: 'swoop',
    shirt: ['#A0F5B0', '#3FC46B', '#1E8043'],
    pants: ['#3A3F55', '#262A3E', '#161828'],
    shoes: ['#FF9A3D', '#E0701A', '#A04B0A'],
    trim: '#FFFFFF',
    tie: true,
  },
  manager: {
    k: 1.45,
    skin: ['#F2C7A5', '#D49A72', '#A8704A'],
    hair: ['#F0F0F8', '#BDBFCF', '#80839A'],
    hairStyle: 'gray',
    shirt: ['#A0A7FF', '#5560D8', '#2C318C'],
    pants: ['#2F3350', '#1E2140', '#10122A'],
    shoes: ['#2B2B33', '#16161C', '#0A0A0E'],
    trim: '#E5484D',
    tie: true,
    badge: true,
    angry: true,
  },
};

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
  headphones: true,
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
