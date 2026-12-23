/** Thin dark edge tint used on every shape (never a thick black outline: docs/design.md). */
export const EDGE = 'rgba(10,12,34,.6)';

/** Light, base and dark shade of one colour, in that order. */
export type Shades = readonly [string, string, string];

/** Skin tones used by every person sprite. */
export const SKIN: Shades = ['#FFE6CF', '#F4BC93', '#C98A60'];

/** Rotation of the sprite being painted. Shading is counter-rotated so the light stays put. */
let spriteRotation = 0;

/**
 * Tells the painters how the sprite they are about to draw is rotated, so highlights keep pointing
 * at the same fixed light (top-left of the screen) in every facing direction.
 *
 * @param rotation - Rotation in radians applied to the sprite.
 */
export function setSpriteRotation(rotation: number): void {
  spriteRotation = rotation;
}

/**
 * Rotates a screen-space light vector into the sprite's own (rotated) coordinates.
 *
 * @param x - Light vector x in screen space.
 * @param y - Light vector y in screen space.
 * @returns The vector in sprite space.
 */
function toSpriteSpace(x: number, y: number): [number, number] {
  const c = Math.cos(-spriteRotation);
  const s = Math.sin(-spriteRotation);
  return [x * c - y * s, x * s + y * c];
}

/**
 * Fills a shaded ellipse lit from the top-left of the screen, with a thin dark edge.
 *
 * @param g - Canvas context, origin at the sprite centre.
 * @param cx - Centre x.
 * @param cy - Centre y.
 * @param rx - Horizontal radius.
 * @param ry - Vertical radius.
 * @param shades - Light, base and dark colours.
 * @param edgeWidth - Edge line width; 0 for no edge.
 */
export function blob(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  shades: Shades,
  edgeWidth = 1,
): void {
  const [lx, ly] = toSpriteSpace(-0.35, -0.45);
  g.save();
  g.translate(cx, cy);
  g.scale(rx, ry);
  g.beginPath();
  g.arc(0, 0, 1, 0, Math.PI * 2);
  const gradient = g.createRadialGradient(lx, ly, 0.08, 0, 0, 1.2);
  gradient.addColorStop(0, shades[0]);
  gradient.addColorStop(0.5, shades[1]);
  gradient.addColorStop(1, shades[2]);
  g.fillStyle = gradient;
  g.fill();
  g.restore();
  if (edgeWidth > 0) {
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    g.lineWidth = edgeWidth;
    g.strokeStyle = EDGE;
    g.stroke();
  }
}

/**
 * Fills a rounded rectangle with a light-to-dark gradient lit from the top-left of the screen.
 *
 * @param g - Canvas context, origin at the sprite centre.
 * @param x - Left edge.
 * @param y - Top edge.
 * @param w - Width.
 * @param h - Height.
 * @param radius - Corner radius.
 * @param shades - Light, base and dark colours.
 * @param edgeWidth - Edge line width; 0 for no edge.
 */
export function rrect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  shades: Shades,
  edgeWidth = 1,
): void {
  const [lx, ly] = toSpriteSpace(0, -1);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const reach = Math.max(w, h) / 2;
  g.beginPath();
  g.roundRect(x, y, w, h, radius);
  const gradient = g.createLinearGradient(
    cx + lx * reach,
    cy + ly * reach,
    cx - lx * reach,
    cy - ly * reach,
  );
  gradient.addColorStop(0, shades[0]);
  gradient.addColorStop(0.55, shades[1]);
  gradient.addColorStop(1, shades[2]);
  g.fillStyle = gradient;
  g.fill();
  if (edgeWidth > 0) {
    g.lineWidth = edgeWidth;
    g.strokeStyle = EDGE;
    g.stroke();
  }
}

/**
 * Paints a soft elliptical shadow with a radial gradient. (A blur filter would be simpler but is
 * not supported on iOS Safari, so shadows use gradients everywhere.)
 *
 * @param g - Canvas context, origin at the sprite centre.
 * @param cx - Centre x.
 * @param cy - Centre y.
 * @param rx - Horizontal radius.
 * @param ry - Vertical radius.
 * @param alpha - Opacity at the middle of the shadow.
 */
export function softShadow(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.38,
): void {
  g.save();
  g.translate(cx, cy);
  g.scale(rx, ry);
  const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, `rgba(4,5,22,${String(alpha)})`);
  gradient.addColorStop(0.6, `rgba(4,5,22,${String(alpha * 0.55)})`);
  gradient.addColorStop(1, 'rgba(4,5,22,0)');
  g.fillStyle = gradient;
  g.beginPath();
  g.arc(0, 0, 1, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

/**
 * Paints a soft coloured glow without a blur filter.
 *
 * @param g - Canvas context, origin at the sprite centre.
 * @param cx - Centre x.
 * @param cy - Centre y.
 * @param rx - Horizontal radius.
 * @param ry - Vertical radius.
 * @param rgb - Colour as "r,g,b".
 * @param alpha - Opacity at the middle.
 */
export function glow(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rgb: string,
  alpha: number,
): void {
  g.save();
  g.translate(cx, cy);
  g.scale(rx, ry);
  const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, `rgba(${rgb},${String(alpha)})`);
  gradient.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gradient;
  g.beginPath();
  g.arc(0, 0, 1, 0, Math.PI * 2);
  g.fill();
  g.restore();
}
