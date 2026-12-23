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
 * The face: big shiny eyes, brows, a small mouth, a nose dot and rosy cheeks.
 *
 * @param g - Canvas context, origin at the head centre.
 * @param style - The character's head style.
 */
function paintFace(g: CanvasRenderingContext2D, style: HeadStyle): void {
  g.fillStyle = 'rgba(255,110,120,.28)';
  for (const side of [-1, 1]) {
    g.beginPath();
    g.ellipse(side * 9, 6, 3.2, 2.2, 0, 0, Math.PI * 2);
    g.fill();
  }
  for (const side of [-1, 1]) {
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.ellipse(side * 5.6, 1, 3.7, 4.6, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(10,12,34,.45)';
    g.lineWidth = 0.7;
    g.stroke();
    g.fillStyle = '#1B1F4A';
    g.beginPath();
    g.ellipse(side * 5.6, 1.8, 2.5, 3.2, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.arc(side * 4.8, 0.2, 1.1, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = '#3A2A24';
  g.lineWidth = 1.5;
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    const inner = style.angry ? -3.5 : -8.5;
    const outer = style.angry ? -8.5 : -5.5;
    g.beginPath();
    g.moveTo(side * 2.2, inner);
    g.lineTo(side * 9, outer);
    g.stroke();
  }
  g.strokeStyle = '#7A3A2A';
  g.lineWidth = 1.3;
  g.beginPath();
  if (style.angry) {
    g.moveTo(-3.5, 9.5);
    g.lineTo(3.5, 9.5);
  } else {
    g.moveTo(-3, 9);
    g.quadraticCurveTo(0, 11.5, 3, 9);
  }
  g.stroke();
  g.fillStyle = 'rgba(160,80,60,.5)';
  g.beginPath();
  g.arc(0, 5.5, 0.9, 0, Math.PI * 2);
  g.fill();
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
}

/**
 * Paints a character's head: a big round face with ears, hair and a little gear. Heads are the
 * main way to tell characters apart, and the big eyes give each one a personality.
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
