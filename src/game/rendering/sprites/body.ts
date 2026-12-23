import { EDGE, blob, rrect } from './paint';
import type { Shades } from './paint';

/** What the body painters need to know about one character's clothes. */
export interface BodyStyle {
  readonly skin: Shades;
  readonly shirt: Shades;
  readonly pants: Shades;
  readonly shoes: Shades;
  /** Accent colour for drawstrings, ties and trims. */
  readonly trim: string;
  readonly hoodie?: boolean;
  readonly tie?: boolean;
  readonly badge?: boolean;
}

/** Torso sprite size in design units. */
export const TORSO = { w: 32, h: 22 } as const;
/** Leg sprite size in design units. */
export const LEG = { w: 12, h: 15 } as const;
/** Card-and-forearms sprite size in design units. */
export const CARD = { w: 38, h: 30 } as const;
/** Backpack sprite size in design units. */
export const PACK = { w: 34, h: 24 } as const;
/** Arm sprite size in design units (the player's typing arms). */
export const ARM = { w: 12, h: 20 } as const;

/**
 * One leg: trousers with a shoe at the bottom. The joint is at the top.
 *
 * @param g - Canvas context, origin at the sprite centre.
 * @param style - The character's clothes.
 */
export function paintLeg(g: CanvasRenderingContext2D, style: BodyStyle): void {
  rrect(g, -4.8, -7.5, 9.6, 10, 3, style.pants, 0.9);
  rrect(g, -6.2, 1, 12.4, 6.2, 3, style.shoes, 0.9);
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.fillRect(-4.5, 2, 5, 1);
}

/**
 * The torso: shirt, collar, neck and the little details that say who the character is.
 *
 * @param g - Canvas context, origin at the sprite centre.
 * @param style - The character's clothes.
 */
export function paintTorso(g: CanvasRenderingContext2D, style: BodyStyle): void {
  rrect(g, -14.5, -9.5, 29, 20, 9, style.shirt, 1);
  blob(g, 0, -10.5, 5.2, 3.6, style.skin, 0.7);
  g.strokeStyle = 'rgba(255,255,255,.22)';
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(-10, -4);
  g.quadraticCurveTo(0, 0, 10, -4);
  g.stroke();
  if (style.hoodie) {
    blob(g, 0, -9, 9, 4.2, [style.shirt[1], style.shirt[2], style.shirt[2]], 0.8);
    g.strokeStyle = style.trim;
    g.lineWidth = 1.2;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(side * 3, -6);
      g.lineTo(side * 4, 3);
      g.stroke();
    }
    rrect(g, -7, 4, 14, 6, 2.5, [style.shirt[1], style.shirt[2], style.shirt[2]], 0.7);
  }
  if (style.tie) {
    g.fillStyle = style.trim;
    g.beginPath();
    g.moveTo(-2.4, -8);
    g.lineTo(2.4, -8);
    g.lineTo(3.2, 7);
    g.lineTo(0, 10);
    g.lineTo(-3.2, 7);
    g.closePath();
    g.fill();
    g.strokeStyle = EDGE;
    g.lineWidth = 0.7;
    g.stroke();
  }
  if (style.badge) {
    g.strokeStyle = '#E5484D';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-3, -9);
    g.lineTo(-5, 4);
    g.stroke();
    rrect(g, -9, 3, 8, 6, 1, ['#FFFFFF', '#F4F2FA', '#D9D6EA'], 0.6);
  }
}

/**
 * The backpack seen from the front: two shoulders' worth of strap and a bulge behind each side.
 *
 * @param g - Canvas context, origin at the sprite centre.
 * @param shades - The backpack colours.
 */
export function paintPack(g: CanvasRenderingContext2D, shades: Shades): void {
  rrect(g, -16, -10, 32, 20, 8, shades, 1);
  g.strokeStyle = 'rgba(255,255,255,.25)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(-12, -4);
  g.lineTo(12, -4);
  g.stroke();
}

/**
 * The task card held in both hands in front of the chest: sleeves, hands, and a white card with an
 * orange header, text lines and a sticky note.
 *
 * @param g - Canvas context, origin at the sprite centre.
 * @param style - The character's clothes.
 */
export function paintCardAndArms(g: CanvasRenderingContext2D, style: BodyStyle): void {
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    g.strokeStyle = EDGE;
    g.lineWidth = 7.2;
    g.beginPath();
    g.moveTo(side * 15, -11);
    g.lineTo(side * 9, 3);
    g.stroke();
    g.strokeStyle = style.shirt[1];
    g.lineWidth = 5.8;
    g.beginPath();
    g.moveTo(side * 15, -11);
    g.lineTo(side * 9, 3);
    g.stroke();
  }
  g.fillStyle = 'rgba(4,5,22,.3)';
  g.beginPath();
  g.roundRect(-9, -5, 20, 17, 2);
  g.fill();
  rrect(g, -10, -7, 20, 17, 2, ['#FFFFFF', '#F4F2FA', '#D9D6EA'], 0.9);
  rrect(g, -10, -7, 20, 5, 2, ['#FF9A62', '#FF6B3D', '#D8451F'], 0);
  g.strokeStyle = '#8D88AA';
  g.lineWidth = 1;
  for (const [y, w] of [
    [0, 13],
    [3.5, 9],
    [7, 11],
  ] as const) {
    g.beginPath();
    g.moveTo(-7, y);
    g.lineTo(-7 + w, y);
    g.stroke();
  }
  g.save();
  g.translate(6, 5);
  g.rotate(0.25);
  g.fillStyle = '#FFE66B';
  g.fillRect(-3, -3, 6, 6);
  g.restore();
  for (const side of [-1, 1]) {
    blob(g, side * 9.5, 3.2, 3.4, 3.4, style.skin, 0.8);
  }
}

/**
 * One typing arm for the player: a sleeve with a hand at the end. The joint is at the shoulder.
 *
 * @param g - Canvas context, origin at the sprite centre.
 * @param style - The character's clothes.
 */
export function paintArm(g: CanvasRenderingContext2D, style: BodyStyle): void {
  rrect(g, -4.6, -9.5, 9.2, 14, 4.4, style.shirt, 0.9);
  blob(g, 0, 7, 3.8, 3.8, style.skin, 0.8);
}
