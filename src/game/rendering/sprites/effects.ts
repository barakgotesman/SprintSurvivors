import { glow, softShadow } from './paint';

/** Code snippets shown on the Laptop's projectiles. */
export const CODE_GLYPHS = ['=>', '{}', ';', 'if', '0xFF', '()', '&&', '++'] as const;

/** Canvas size of a glyph sprite in design units. */
export const GLYPH_SIZE = { w: 26, h: 14 } as const;

/** Canvas size of the gem sprite (story point) in design units. */
export const GEM_SIZE = 16;

/** Canvas size of the kill puff in design units. */
export const PUFF_SIZE = 40;

/** Canvas size of the ground shadow sprite in design units. */
export const SHADOW_SIZE = 64;

/** Canvas size of the player's HP capsule parts in design units. */
export const HP_BAR_SIZE = { w: 64, h: 12 } as const;

/** Canvas size of the orbiting Rubber Duck in design units. */
export const DUCK_SIZE = 32;

/** Canvas size of a shockwave or strike ring in design units. */
export const RING_SIZE = 64;

/** Canvas size of one damage-number digit in design units. */
export const DIGIT_SIZE = { w: 18, h: 24 } as const;

/** Canvas size of a paper-bit particle in design units. */
export const BIT_SIZE = { w: 8, h: 6 } as const;

/** Colours of one gem tier: bigger gems are worth more story points. */
export interface GemLook {
  readonly glow: string;
  readonly light: string;
  readonly mid: string;
  readonly dark: string;
  readonly edge: string;
}

/** The three gem tiers: gold (1 to 2 points), cyan (3 to 7) and pink (8 and up). */
export const GEM_LOOKS = {
  gold: {
    glow: '255,214,90',
    light: '#FFF6B8',
    mid: '#FFD23F',
    dark: '#E58E12',
    edge: 'rgba(110,60,5,.8)',
  },
  cyan: {
    glow: '90,220,255',
    light: '#D8FBFF',
    mid: '#46D6F5',
    dark: '#1478C8',
    edge: 'rgba(5,40,110,.8)',
  },
  pink: {
    glow: '255,120,200',
    light: '#FFE0F2',
    mid: '#FF63B8',
    dark: '#B8197A',
    edge: 'rgba(100,5,60,.8)',
  },
} as const satisfies Record<string, GemLook>;

/**
 * A shiny gem (story points) with a soft glow.
 *
 * @param g - Canvas context, origin at the sprite centre.
 * @param look - The tier colours.
 */
export function paintGem(g: CanvasRenderingContext2D, look: GemLook = GEM_LOOKS.gold): void {
  glow(g, 0, 0, 7.5, 7.5, look.glow, 0.6);
  g.beginPath();
  g.moveTo(0, -6);
  g.lineTo(5.2, 0);
  g.lineTo(0, 6);
  g.lineTo(-5.2, 0);
  g.closePath();
  const gradient = g.createLinearGradient(-5, -6, 5, 6);
  gradient.addColorStop(0, look.light);
  gradient.addColorStop(0.5, look.mid);
  gradient.addColorStop(1, look.dark);
  g.fillStyle = gradient;
  g.fill();
  g.lineWidth = 0.8;
  g.strokeStyle = look.edge;
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,.85)';
  g.beginPath();
  g.moveTo(-1, -4.6);
  g.lineTo(2.2, -1.4);
  g.lineTo(-1.2, -1);
  g.closePath();
  g.fill();
}

/**
 * One code glyph with a cyan glow, drawn with stacked strokes instead of a blur filter.
 *
 * @param g - Canvas context, origin at the sprite centre.
 * @param text - The snippet to draw.
 */
export function paintGlyph(g: CanvasRenderingContext2D, text: string): void {
  g.font = '800 11px "JetBrains Mono", monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  for (const [width, alpha] of [
    [7, 0.1],
    [5, 0.16],
    [3.5, 0.3],
  ] as const) {
    g.lineWidth = width;
    g.strokeStyle = `rgba(56,225,255,${String(alpha)})`;
    g.strokeText(text, 0, 0);
  }
  g.lineWidth = 2.4;
  g.strokeStyle = 'rgba(10,40,90,.9)';
  g.strokeText(text, 0, 0);
  const gradient = g.createLinearGradient(0, -6, 0, 6);
  gradient.addColorStop(0, '#FFFFFF');
  gradient.addColorStop(1, '#7FEFFF');
  g.fillStyle = gradient;
  g.fillText(text, 0, 0);
}

/**
 * A soft white puff shown when a teammate's task is closed.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
export function paintPuff(g: CanvasRenderingContext2D): void {
  const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 18);
  gradient.addColorStop(0, 'rgba(255,255,255,.85)');
  gradient.addColorStop(0.6, 'rgba(230,235,255,.35)');
  gradient.addColorStop(1, 'rgba(230,235,255,0)');
  g.fillStyle = gradient;
  g.beginPath();
  g.arc(0, 0, 18, 0, Math.PI * 2);
  g.fill();
}

/**
 * A round ground shadow. It is its own layer so it never rotates with a character.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
export function paintShadow(g: CanvasRenderingContext2D): void {
  softShadow(g, 0, 0, SHADOW_SIZE / 2 - 2, SHADOW_SIZE / 2 - 2, 0.42);
}

/**
 * The dark capsule behind the player's HP bar.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
export function paintHpBack(g: CanvasRenderingContext2D): void {
  g.beginPath();
  g.roundRect(
    -HP_BAR_SIZE.w / 2 + 1,
    -HP_BAR_SIZE.h / 2 + 1,
    HP_BAR_SIZE.w - 2,
    HP_BAR_SIZE.h - 2,
    5,
  );
  g.fillStyle = 'rgba(6,8,30,.78)';
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = 'rgba(255,255,255,.35)';
  g.stroke();
}

/**
 * The coloured fill of the HP bar; the renderer stretches it to the current HP.
 *
 * @param g - Canvas context, origin at the sprite centre.
 * @param low - True for the orange "low HP" colour, false for green.
 */
export function paintHpFill(g: CanvasRenderingContext2D, low: boolean): void {
  const w = HP_BAR_SIZE.w - 6;
  const h = HP_BAR_SIZE.h - 6;
  g.beginPath();
  g.roundRect(-w / 2, -h / 2, w, h, 3);
  const gradient = g.createLinearGradient(0, -h / 2, 0, h / 2);
  gradient.addColorStop(0, low ? '#FFB08A' : '#9BFF9B');
  gradient.addColorStop(1, low ? '#E5442F' : '#2FBF4E');
  g.fillStyle = gradient;
  g.fill();
}

/**
 * A small white scrap of paper that flies out when a task is closed.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
export function paintBit(g: CanvasRenderingContext2D): void {
  g.fillStyle = '#FFFFFF';
  g.fillRect(-BIT_SIZE.w / 2 + 1, -BIT_SIZE.h / 2 + 1, BIT_SIZE.w - 2, BIT_SIZE.h - 2);
  g.strokeStyle = 'rgba(10,12,34,.4)';
  g.lineWidth = 0.6;
  g.strokeRect(-BIT_SIZE.w / 2 + 1, -BIT_SIZE.h / 2 + 1, BIT_SIZE.w - 2, BIT_SIZE.h - 2);
}

/**
 * The orbiting Rubber Duck seen from above: a yellow body, orange beak and a glint.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
export function paintDuck(g: CanvasRenderingContext2D): void {
  g.beginPath();
  g.ellipse(0, 0, 9.5, 11.5, 0, 0, Math.PI * 2);
  const body = g.createRadialGradient(-3, -4, 1, 0, 0, 13);
  body.addColorStop(0, '#FFF6B0');
  body.addColorStop(0.6, '#FFD23F');
  body.addColorStop(1, '#D98E12');
  g.fillStyle = body;
  g.fill();
  g.lineWidth = 0.9;
  g.strokeStyle = 'rgba(10,12,34,.6)';
  g.stroke();
  g.beginPath();
  g.moveTo(-4, -10.5);
  g.lineTo(0, -17);
  g.lineTo(4, -10.5);
  g.closePath();
  g.fillStyle = '#FF8A2E';
  g.fill();
  g.stroke();
  g.fillStyle = '#1B1B3A';
  g.beginPath();
  g.arc(-3, -4, 1.2, 0, Math.PI * 2);
  g.arc(3, -4, 1.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)';
  g.beginPath();
  g.ellipse(-3.5, 3, 3, 2, -0.5, 0, Math.PI * 2);
  g.fill();
}

/**
 * A soft expanding ring for shockwaves and strikes: bright near the edge, clear in the middle.
 *
 * @param g - Canvas context, origin at the sprite centre.
 * @param rgb - Ring colour as "r,g,b".
 */
export function paintRing(g: CanvasRenderingContext2D, rgb: string): void {
  const radius = RING_SIZE / 2 - 2;
  const gradient = g.createRadialGradient(0, 0, radius * 0.55, 0, 0, radius);
  gradient.addColorStop(0, `rgba(${rgb},0)`);
  gradient.addColorStop(0.75, `rgba(${rgb},.55)`);
  gradient.addColorStop(0.9, `rgba(${rgb},.95)`);
  gradient.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gradient;
  g.beginPath();
  g.arc(0, 0, radius, 0, Math.PI * 2);
  g.fill();
}

/**
 * One digit for floating damage numbers: chunky rounded numeral with a dark outline.
 *
 * @param g - Canvas context, origin at the sprite centre.
 * @param digit - The digit to draw, 0 to 9.
 * @param gold - True for the gold colour used on heavy hits.
 */
export function paintDigit(g: CanvasRenderingContext2D, digit: number, gold: boolean): void {
  g.font = '22px "Lilita One", "Arial Rounded MT Bold", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 4.5;
  g.strokeStyle = 'rgba(14,16,48,.95)';
  g.strokeText(String(digit), 0, 1);
  const gradient = g.createLinearGradient(0, -10, 0, 10);
  gradient.addColorStop(0, gold ? '#FFF6B8' : '#FFFFFF');
  gradient.addColorStop(1, gold ? '#FFC21F' : '#D6DEFF');
  g.fillStyle = gradient;
  g.fillText(String(digit), 0, 1);
}

/** Canvas size of the coffee, magnet and chest pickups in design units. */
export const LOOT_SIZE = 28;

/**
 * A takeaway coffee cup seen from above-ish: white lid, brown sleeve, a heart of steam.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
export function paintCoffee(g: CanvasRenderingContext2D): void {
  glow(g, 0, 0, 13, 13, '120,255,160', 0.5);
  g.beginPath();
  g.roundRect(-7, -9, 14, 18, 4);
  const cup = g.createLinearGradient(-7, 0, 7, 0);
  cup.addColorStop(0, '#FFFFFF');
  cup.addColorStop(1, '#D9DEF2');
  g.fillStyle = cup;
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = 'rgba(10,12,34,.6)';
  g.stroke();
  g.fillStyle = '#B5733A';
  g.fillRect(-7, -2, 14, 7);
  g.fillStyle = '#6B3A18';
  g.beginPath();
  g.roundRect(-8, -11, 16, 4, 2);
  g.fill();
  g.fillStyle = '#3FD16B';
  g.fillRect(-1.2, -6, 2.4, 6);
  g.fillRect(-3.6, -3.6, 7.2, 2.4);
}

/**
 * A red-and-silver horseshoe magnet.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
export function paintMagnet(g: CanvasRenderingContext2D): void {
  glow(g, 0, 0, 13, 13, '255,90,110', 0.5);
  g.lineCap = 'butt';
  g.lineWidth = 7;
  g.strokeStyle = '#E5484D';
  g.beginPath();
  g.arc(0, 0, 7, Math.PI, 0, false);
  g.lineTo(7, 8);
  g.moveTo(-7, 0);
  g.lineTo(-7, 8);
  g.stroke();
  g.lineWidth = 7;
  g.strokeStyle = '#F2F5FF';
  g.beginPath();
  g.moveTo(-7, 5);
  g.lineTo(-7, 9);
  g.moveTo(7, 5);
  g.lineTo(7, 9);
  g.stroke();
}

/**
 * A golden treasure chest: dropped by bosses, holds a free upgrade.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
export function paintChest(g: CanvasRenderingContext2D): void {
  glow(g, 0, 0, 14, 14, '255,214,90', 0.7);
  g.beginPath();
  g.roundRect(-11, -7, 22, 15, 3);
  const body = g.createLinearGradient(0, -7, 0, 8);
  body.addColorStop(0, '#C9822F');
  body.addColorStop(1, '#7A4614');
  g.fillStyle = body;
  g.fill();
  g.lineWidth = 1.2;
  g.strokeStyle = 'rgba(40,18,4,.9)';
  g.stroke();
  g.fillStyle = '#FFD23F';
  g.fillRect(-11, -1, 22, 3);
  g.fillRect(-2, -7, 4, 15);
  g.fillStyle = '#FFF6B8';
  g.beginPath();
  g.arc(0, 1, 2.2, 0, Math.PI * 2);
  g.fill();
}
