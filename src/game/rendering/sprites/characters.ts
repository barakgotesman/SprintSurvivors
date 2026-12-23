import type { EnemyId } from '@/game/content';
import { blob, EDGE, rrect, SKIN } from './paint';
import type { Shades } from './paint';

/** Everything that makes one teammate look different from another. */
export interface PersonRecipe {
  /** Body radius in design units (24 design units = 1 world unit). */
  readonly r: number;
  /** Shoulder width and depth as fractions of `r`. */
  readonly sx: number;
  readonly sy: number;
  /** Task card size multiplier and tilt in radians. */
  readonly card: number;
  readonly tilt: number;
  readonly shirt: Shades;
  readonly hair: Shades;
  readonly pack?: Shades;
  readonly hood?: boolean;
  readonly badge?: boolean;
  readonly angry?: boolean;
  /** Speed lines behind the figure. */
  readonly chev?: boolean;
}

/** Design units per world unit: the v3 prototype was drawn at this scale. */
export const DESIGN_UNITS_PER_WORLD_UNIT = 24;

/** Colour and silhouette recipe per teammate type (docs/design.md section 3). */
export const PERSON_RECIPES: Record<EnemyId, PersonRecipe> = {
  junior: {
    r: 12,
    sx: 1.15,
    sy: 0.8,
    card: 1,
    tilt: -0.08,
    shirt: ['#FFE08A', '#F2AE3D', '#B9761F'],
    hair: ['#9A6A46', '#684025', '#3C2314'],
    pack: ['#8C7DFF', '#5546D1', '#34298F'],
    hood: true,
  },
  pm: {
    r: 11,
    sx: 0.86,
    sy: 1,
    card: 1,
    tilt: 0.1,
    shirt: ['#FFB0D0', '#EE5C97', '#A92F66'],
    hair: ['#6A5878', '#35283F', '#18111F'],
    badge: true,
  },
  sales: {
    r: 9,
    sx: 1.05,
    sy: 0.82,
    card: 0.82,
    tilt: -0.12,
    shirt: ['#A0F5B0', '#3FC46B', '#1E8043'],
    hair: ['#FFE9A0', '#E5B24E', '#A8782A'],
    chev: true,
  },
  manager: {
    r: 19,
    sx: 1.25,
    sy: 0.86,
    card: 1.15,
    tilt: 0.05,
    shirt: ['#A0A7FF', '#5560D8', '#2C318C'],
    hair: ['#F0F0F8', '#BDBFCF', '#80839A'],
    badge: true,
    angry: true,
  },
};

/**
 * Side length of the square a person sprite is painted into. It is large enough that the task
 * card still fits when the figure is rotated to any direction.
 *
 * @param recipe - The person's recipe.
 * @returns Side length in design units.
 */
export function personSpriteSize(recipe: PersonRecipe): number {
  return recipe.r * 5;
}

/**
 * Speed lines trailing behind a fast teammate.
 *
 * @param g - Canvas context, origin at the figure centre, facing up.
 * @param recipe - The person's recipe.
 */
function paintSpeedLines(g: CanvasRenderingContext2D, recipe: PersonRecipe): void {
  g.lineCap = 'round';
  g.lineWidth = 1.6;
  for (const [x, alpha] of [
    [-5, 0.5],
    [0, 0.75],
    [5, 0.5],
  ] as const) {
    g.strokeStyle = `rgba(255,255,255,${String(alpha)})`;
    g.beginPath();
    g.moveTo(x, recipe.r * recipe.sy + 3);
    g.lineTo(x, recipe.r * recipe.sy + 3 + recipe.r * (0.9 + alpha));
    g.stroke();
  }
}

/**
 * Backpack, hood, shoulders and the fold line across them.
 *
 * @param g - Canvas context, origin at the figure centre, facing up.
 * @param recipe - The person's recipe.
 */
function paintBody(g: CanvasRenderingContext2D, recipe: PersonRecipe): void {
  const { r, sx, sy, shirt } = recipe;
  if (recipe.pack) {
    blob(g, 0, r * 0.5, r * 0.72, r * 0.5, recipe.pack);
  }
  if (recipe.hood) {
    blob(g, 0, r * 0.3, r * 0.55, r * 0.42, [shirt[1], shirt[2], shirt[2]]);
  }
  blob(g, 0, 0, r * sx, r * sy, shirt);
  g.strokeStyle = 'rgba(255,255,255,.2)';
  g.lineWidth = 0.9;
  g.beginPath();
  g.arc(0, r * 0.15, r * sx * 0.62, Math.PI * 1.12, Math.PI * 1.88);
  g.stroke();
}

/**
 * Two arms reaching forward with hands, ready to hold the task card.
 *
 * @param g - Canvas context, origin at the figure centre, facing up.
 * @param recipe - The person's recipe.
 */
function paintArms(g: CanvasRenderingContext2D, recipe: PersonRecipe): void {
  const { r, sx, sy, shirt } = recipe;
  for (const side of [-1, 1]) {
    const fromX = side * r * sx * 0.8;
    const toX = side * r * 0.42;
    const toY = -r * sy - r * 0.5;
    g.lineCap = 'round';
    g.strokeStyle = EDGE;
    g.lineWidth = r * 0.46;
    g.beginPath();
    g.moveTo(fromX, -r * 0.1);
    g.lineTo(toX, toY);
    g.stroke();
    g.strokeStyle = shirt[1];
    g.lineWidth = r * 0.38;
    g.beginPath();
    g.moveTo(fromX, -r * 0.1);
    g.lineTo(toX, toY);
    g.stroke();
    blob(g, toX, toY - r * 0.05, r * 0.2, r * 0.2, SKIN, 0.9);
  }
}

/**
 * The task card each teammate hands over: white paper, orange header, text lines, a sticky note.
 *
 * @param g - Canvas context, origin at the figure centre, facing up.
 * @param recipe - The person's recipe.
 */
function paintCard(g: CanvasRenderingContext2D, recipe: PersonRecipe): void {
  const { r, sy, card, tilt } = recipe;
  const w = r * 1.55 * card;
  const h = r * 1.15 * card;
  g.save();
  g.translate(0, -r * sy - r * 0.95);
  g.rotate(tilt);
  g.fillStyle = 'rgba(4,5,22,.3)';
  g.beginPath();
  g.roundRect(-w / 2 + 1.2, -h / 2 + 1.8, w, h, 1.6);
  g.fill();
  rrect(g, -w / 2, -h / 2, w, h, 1.6, ['#FFFFFF', '#F4F2FA', '#D9D6EA'], 0.8);
  rrect(g, -w / 2, -h / 2, w, h * 0.28, 1.6, ['#FF9A62', '#FF6B3D', '#D8451F'], 0);
  g.strokeStyle = '#8D88AA';
  g.lineWidth = 0.8;
  g.lineCap = 'round';
  for (const [y, width] of [
    [0.1, 0.7],
    [0.3, 0.55],
    [0.48, 0.62],
  ] as const) {
    g.beginPath();
    g.moveTo(-w * 0.38, h * (y - 0.02));
    g.lineTo(-w * 0.38 + w * width, h * (y - 0.02));
    g.stroke();
  }
  g.fillStyle = '#FFE66B';
  g.save();
  g.translate(w * 0.28, h * 0.22);
  g.rotate(0.25);
  g.fillRect(-w * 0.12, -w * 0.12, w * 0.24, w * 0.24);
  g.restore();
  g.restore();
}

/**
 * The face: ears, skin, eyes and brows near the front edge (so it still reads from above), and a
 * hair cap over the back of the head.
 *
 * @param g - Canvas context, origin at the figure centre, facing up.
 * @param recipe - The person's recipe.
 */
function paintHead(g: CanvasRenderingContext2D, recipe: PersonRecipe): void {
  const hr = recipe.r * 0.64;
  const hy = -recipe.r * 0.02;
  blob(g, -hr, hy, hr * 0.2, hr * 0.26, SKIN, 0.8);
  blob(g, hr, hy, hr * 0.2, hr * 0.26, SKIN, 0.8);
  blob(g, 0, hy, hr, hr, SKIN);
  for (const side of [-1, 1]) {
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.ellipse(side * hr * 0.36, hy - hr * 0.42, hr * 0.19, hr * 0.22, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1B1B3A';
    g.beginPath();
    g.arc(side * hr * 0.36, hy - hr * 0.5, hr * 0.1, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = '#3A2A24';
  g.lineWidth = hr * 0.12;
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    const inner = recipe.angry ? hy - hr * 0.68 : hy - hr * 0.96;
    const outer = recipe.angry ? hy - hr * 0.92 : hy - hr * 0.74;
    g.beginPath();
    g.moveTo(side * hr * 0.12, inner);
    g.lineTo(side * hr * 0.62, outer);
    g.stroke();
  }
  paintHair(g, recipe.hair, hr, hy);
}

/**
 * Hair cap with a curved front edge, plus a few light strands.
 *
 * @param g - Canvas context, origin at the figure centre, facing up.
 * @param hair - Hair colours.
 * @param hr - Head radius.
 * @param hy - Head centre y.
 */
function paintHair(g: CanvasRenderingContext2D, hair: Shades, hr: number, hy: number): void {
  const angle = 0.34;
  const ax = Math.cos(angle) * hr;
  const ay = hy + Math.sin(angle) * hr;
  g.beginPath();
  g.moveTo(ax, ay);
  g.arc(0, hy, hr * 1.02, angle, Math.PI - angle);
  g.quadraticCurveTo(0, hy - hr * 0.05, ax, ay);
  g.closePath();
  const gradient = g.createRadialGradient(-hr * 0.3, hy - hr * 0.1, 1, 0, hy + hr * 0.3, hr * 1.1);
  gradient.addColorStop(0, hair[0]);
  gradient.addColorStop(0.5, hair[1]);
  gradient.addColorStop(1, hair[2]);
  g.fillStyle = gradient;
  g.fill();
  g.lineWidth = 0.9;
  g.strokeStyle = EDGE;
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.28)';
  g.lineWidth = 0.7;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.arc(0, hy + hr * 0.1, hr * (0.35 + i * 0.15), Math.PI * 0.22, Math.PI * 0.78);
    g.stroke();
  }
}

/**
 * Paints one teammate facing up (towards -y). The atlas builder rotates the canvas to bake each
 * facing direction; the shadow is a separate layer and is not painted here.
 *
 * @param g - Canvas context, origin at the figure centre.
 * @param recipe - Which teammate to paint.
 */
export function paintPerson(g: CanvasRenderingContext2D, recipe: PersonRecipe): void {
  if (recipe.chev) {
    paintSpeedLines(g, recipe);
  }
  paintBody(g, recipe);
  paintArms(g, recipe);
  paintCard(g, recipe);
  if (recipe.badge) {
    g.strokeStyle = '#E5484D';
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(-recipe.r * 0.25, -recipe.r * 0.2);
    g.lineTo(-recipe.r * 0.05, recipe.r * 0.5);
    g.stroke();
    rrect(
      g,
      -recipe.r * 0.27,
      recipe.r * 0.38,
      recipe.r * 0.34,
      recipe.r * 0.42,
      1,
      ['#fff', '#fff', '#CFD3EE'],
      0.6,
    );
  }
  paintHead(g, recipe);
}
