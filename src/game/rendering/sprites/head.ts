import { EDGE, blob } from './paint';
import type { Shades } from './paint';

/** How a character's hair is shaped. */
export type HairStyle = 'messy' | 'neat' | 'swoop' | 'gray';

/** Everything the head painter needs to know about one character. */
export interface HeadStyle {
  readonly skin: Shades;
  readonly hair: Shades;
  readonly hairStyle: HairStyle;
  /** True for a furious teammate: brows slant down toward the nose and the mouth is a flat line. */
  readonly angry?: boolean;
  readonly glasses?: boolean;
  readonly headphones?: boolean;
}

/** Head radius in design units. */
export const HEAD_RADIUS = 15;

/**
 * Hair that sits behind the head: nothing for most styles. Drawn first.
 *
 * @param g - Canvas context, origin at the head centre.
 * @param style - The character's head style.
 */
function paintHairBack(g: CanvasRenderingContext2D, style: HeadStyle): void {
  if (style.hairStyle === 'swoop') {
    blob(g, 0, -2, HEAD_RADIUS + 1.5, HEAD_RADIUS + 0.5, style.hair, 0.9);
  }
}

/**
 * The face, kept natural: small almond eyes with an iris and a catch-light, thin brows, a soft nose
 * shadow and a relaxed mouth. No blush and no oversized eyes, so people read as people, not toys.
 *
 * @param g - Canvas context, origin at the head centre.
 * @param style - The character's head style.
 */
function paintFace(g: CanvasRenderingContext2D, style: HeadStyle): void {
  for (const side of [-1, 1]) {
    // Eye white: a flattened almond, then the iris and pupil, then a tiny highlight.
    g.fillStyle = '#F4F1EC';
    g.beginPath();
    g.ellipse(side * 5.4, 1.5, 3.1, 2.1, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#4A3526';
    g.beginPath();
    g.arc(side * 5.4, 1.6, 1.55, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#120D0B';
    g.beginPath();
    g.arc(side * 5.4, 1.6, 0.8, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.9)';
    g.beginPath();
    g.arc(side * 4.9, 1, 0.45, 0, Math.PI * 2);
    g.fill();
    // Upper lid line gives the eye weight.
    g.strokeStyle = 'rgba(40,24,18,.8)';
    g.lineWidth = 0.9;
    g.beginPath();
    g.ellipse(side * 5.4, 1.5, 3.1, 2.1, 0, Math.PI * 1.05, Math.PI * 1.95);
    g.stroke();
  }
  g.strokeStyle = style.hair[2];
  g.lineWidth = 1.2;
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    const inner = style.angry ? -2.2 : -3.6;
    const outer = style.angry ? -5.2 : -4.4;
    g.beginPath();
    g.moveTo(side * 2.6, inner);
    g.lineTo(side * 8.4, outer);
    g.stroke();
  }
  // Nose: a soft shadow on one side and a small tip, instead of a dot.
  g.strokeStyle = 'rgba(120,64,44,.55)';
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(1, 2.5);
  g.quadraticCurveTo(2.2, 6, 0.2, 6.6);
  g.stroke();
  g.strokeStyle = '#7A3A2A';
  g.lineWidth = 1.1;
  g.beginPath();
  if (style.angry) {
    g.moveTo(-3.4, 10.4);
    g.lineTo(3.4, 10);
  } else {
    g.moveTo(-3, 10);
    g.quadraticCurveTo(0, 11.3, 3, 10);
  }
  g.stroke();
}

/**
 * The hair that sits on top of the head.
 *
 * @param g - Canvas context, origin at the head centre.
 * @param style - The character's head style.
 */
function paintHairFront(g: CanvasRenderingContext2D, style: HeadStyle): void {
  const { hair } = style;
  if (style.hairStyle === 'messy') {
    blob(g, 0, -8, 15.5, 8.5, hair, 0.9);
    for (const [x, y, w] of [
      [-10, -14, 4],
      [-4, -17, 4.5],
      [3, -17, 4.5],
      [10, -14, 4],
    ] as const) {
      blob(g, x, y, w, 5, hair, 0.9);
    }
  } else if (style.hairStyle === 'neat') {
    blob(g, 0, -8, 15.5, 8, hair, 0.9);
    g.strokeStyle = 'rgba(255,255,255,.35)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(2, -6, 11, Math.PI * 1.15, Math.PI * 1.75);
    g.stroke();
  } else if (style.hairStyle === 'swoop') {
    blob(g, 0, -9, 15, 7.5, hair, 0.9);
    blob(g, 7, -14, 9, 5, hair, 0.9);
  } else {
    for (const side of [-1, 1]) {
      blob(g, side * 13, -2, 3.6, 6.5, hair, 0.8);
    }
    blob(g, 0, -13, 9, 3, hair, 0.7);
  }
}

/**
 * Over-ear headphones: a band over the head and a glowing cup on each ear.
 *
 * @param g - Canvas context, origin at the head centre.
 */
export function paintHeadphones(g: CanvasRenderingContext2D): void {
  g.strokeStyle = '#F4F6FF';
  g.lineWidth = 3.6;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(0, -1, HEAD_RADIUS + 1.5, Math.PI * 1.06, Math.PI * 1.94);
  g.stroke();
  for (const side of [-1, 1]) {
    blob(g, side * (HEAD_RADIUS + 1), 1, 4, 6, ['#FFFFFF', '#DDE2FA', '#A3ABD6'], 0.9);
    blob(g, side * (HEAD_RADIUS + 1), 1, 2, 3.4, ['#9BF5FF', '#38E1FF', '#1FA9E8'], 0);
  }
}

/**
 * Glasses or headphones, if the character has them.
 *
 * @param g - Canvas context, origin at the head centre.
 * @param style - The character's head style.
 */
function paintGear(g: CanvasRenderingContext2D, style: HeadStyle): void {
  if (style.glasses) {
    g.strokeStyle = '#1B1F4A';
    g.lineWidth = 1.4;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.arc(side * 5.6, 1.2, 5.2, 0, Math.PI * 2);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(-0.5, 0.5);
    g.lineTo(0.5, 0.5);
    g.stroke();
  }
  if (style.headphones) {
    paintHeadphones(g);
  }
}

/**
 * Paints a character's head: a face with ears, hair and a little gear. Heads are the main way
 * to tell characters apart.
 *
 * @param g - Canvas context, origin at the head centre, y down.
 * @param style - The character's head style.
 */
export function paintHead(g: CanvasRenderingContext2D, style: HeadStyle): void {
  paintHairBack(g, style);
  for (const side of [-1, 1]) {
    blob(g, side * (HEAD_RADIUS - 0.5), 2, 3.2, 4, style.skin, 0.8);
  }
  blob(g, 0, 0, HEAD_RADIUS, HEAD_RADIUS - 0.5, style.skin);
  paintFace(g, style);
  paintHairFront(g, style);
  g.lineWidth = 0.8;
  g.strokeStyle = EDGE;
  paintGear(g, style);
}
