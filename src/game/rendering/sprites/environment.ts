import { Rng } from '@/lib';
import { blob, rrect, softShadow } from './paint';

/** Edge of one carpet tile in design units. The floor texture is a 2x2 block of tiles. */
export const CARPET_CELL = 48;
/** Edge of the repeating floor texture in design units. */
export const FLOOR_TEXTURE_SIZE = CARPET_CELL * 2;

/** The kinds of office props scattered around the map. */
export type PropKind = 'desk' | 'plant' | 'printer' | 'cooler';

/** Canvas size of each prop sprite, in design units. */
export const PROP_SIZES: Record<PropKind, { readonly w: number; readonly h: number }> = {
  desk: { w: 120, h: 110 },
  plant: { w: 60, h: 60 },
  printer: { w: 70, h: 60 },
  cooler: { w: 50, h: 50 },
};

/**
 * Paints the repeating floor: corporate carpet tiles with tone shifts, a woven diamond motif,
 * bevelled seams and speckle. The origin is the top-left corner (it is tiled, not rotated).
 *
 * @param g - Canvas context scaled to design units.
 */
export function paintFloorTexture(g: CanvasRenderingContext2D): void {
  const rng = new Rng(7);
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const x = tx * CARPET_CELL;
      const y = ty * CARPET_CELL;
      const v = Math.floor((rng.next() - 0.5) * 10);
      const gradient = g.createLinearGradient(x, y, x + CARPET_CELL, y + CARPET_CELL);
      gradient.addColorStop(0, `rgb(${String(58 + v)},${String(60 + v)},${String(116 + v)})`);
      gradient.addColorStop(1, `rgb(${String(46 + v)},${String(48 + v)},${String(98 + v)})`);
      g.fillStyle = gradient;
      g.fillRect(x, y, CARPET_CELL, CARPET_CELL);
      paintWeave(g, x, y);
      g.fillStyle = 'rgba(255,255,255,.07)';
      g.fillRect(x, y, CARPET_CELL, 1);
      g.fillRect(x, y, 1, CARPET_CELL);
      g.fillStyle = 'rgba(0,0,12,.35)';
      g.fillRect(x, y + CARPET_CELL - 1.2, CARPET_CELL, 1.2);
      g.fillRect(x + CARPET_CELL - 1.2, y, 1.2, CARPET_CELL);
    }
  }
  for (let i = 0; i < 900; i++) {
    const light = rng.next() < 0.5;
    g.fillStyle = `rgba(${light ? '255,255,255' : '0,0,20'},${String(0.03 + rng.next() * 0.05)})`;
    g.fillRect(rng.next() * FLOOR_TEXTURE_SIZE, rng.next() * FLOOR_TEXTURE_SIZE, 0.5, 0.5);
  }
}

/**
 * Small diamonds in a grid: the woven pattern of one carpet tile.
 *
 * @param g - Canvas context scaled to design units.
 * @param x - Tile left edge.
 * @param y - Tile top edge.
 */
function paintWeave(g: CanvasRenderingContext2D, x: number, y: number): void {
  g.strokeStyle = 'rgba(190,200,255,.10)';
  g.lineWidth = 0.8;
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 6; j++) {
      const cx = x + 4 + i * 8;
      const cy = y + 4 + j * 8;
      const s = (i + j) % 2 === 1 ? 2.4 : 1.2;
      g.beginPath();
      g.moveTo(cx, cy - s);
      g.lineTo(cx + s, cy);
      g.lineTo(cx, cy + s);
      g.lineTo(cx - s, cy);
      g.closePath();
      g.stroke();
    }
  }
}

/**
 * A desk seen from above: wood top, monitor, keyboard, mouse, mug, papers and a chair.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
function paintDesk(g: CanvasRenderingContext2D): void {
  softShadow(g, 5, 4, 46, 26, 0.42);
  rrect(g, -42, -30, 84, 44, 5, ['#E9C48C', '#C99557', '#94622E'], 1);
  g.strokeStyle = 'rgba(100,55,15,.28)';
  g.lineWidth = 0.7;
  for (let i = 0; i < 7; i++) {
    g.beginPath();
    g.moveTo(-40, -26 + i * 6);
    g.lineTo(40, -26 + i * 6 + (i % 2 === 1 ? 1 : -1));
    g.stroke();
  }
  rrect(g, -17, -26, 34, 5, 1.6, ['#5A6296', '#2D3468', '#161B45'], 0.8);
  rrect(g, -15, -25.4, 30, 3, 1, ['#9BF5FF', '#38E1FF', '#1D8FE0'], 0);
  rrect(g, -13, -10, 26, 9, 2, ['#F4F6FF', '#C9CEEA', '#8E96BF'], 0.8);
  g.fillStyle = 'rgba(70,80,130,.5)';
  for (let i = 0; i < 6; i++) {
    g.fillRect(-11 + i * 4, -8, 2.6, 2.2);
    g.fillRect(-11 + i * 4, -4.5, 2.6, 2.2);
  }
  blob(g, 22, -6, 3, 4, ['#F4F6FF', '#C9CEEA', '#8E96BF'], 0.7);
  blob(g, -32, 2, 4.2, 4.2, ['#fff', '#E5E7F8', '#B6BBDB'], 0.8);
  blob(g, -32, 2, 2.8, 2.8, ['#7A4522', '#4F2A12', '#2E170A'], 0);
  g.save();
  g.translate(32, 4);
  g.rotate(0.2);
  rrect(g, -6, -5, 12, 10, 1, ['#fff', '#EFEFF8', '#CFD2EA'], 0.6);
  g.restore();
  paintChair(g);
}

/**
 * The office chair in front of a desk: five-star base, blue seat.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
function paintChair(g: CanvasRenderingContext2D): void {
  softShadow(g, 3, 40, 15, 15, 0.35);
  g.lineCap = 'round';
  g.strokeStyle = '#2B3170';
  g.lineWidth = 2.2;
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(0, 38);
    g.lineTo(Math.cos(i * 1.2566) * 15, 38 + Math.sin(i * 1.2566) * 15);
    g.stroke();
  }
  blob(g, 0, 38, 14, 14, ['#8FB0FF', '#4F78E8', '#2848A8']);
  blob(g, 0, 36, 8, 7, ['#B8CCFF', '#7094F0', '#3F62C8'], 0);
}

/**
 * A leafy plant in a terracotta pot, seen from above.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
function paintPlant(g: CanvasRenderingContext2D): void {
  softShadow(g, 3, 4, 19, 17, 0.4);
  for (let i = 0; i < 9; i++) {
    g.save();
    g.rotate(i * 0.698 + 0.2);
    blob(
      g,
      0,
      -13,
      5.2,
      12,
      i % 2 === 1 ? ['#9BEFA8', '#3FB35C', '#1D6E36'] : ['#7FE096', '#2FA04D', '#16602E'],
      0.8,
    );
    g.restore();
  }
  blob(g, 0, 0, 7.5, 7.5, ['#E9946A', '#C96A3E', '#8E4222'], 0.9);
  blob(g, 0, 0, 5, 5, ['#4B3020', '#35211A', '#22140E'], 0);
}

/**
 * A printer with a paper tray and a green status light.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
function paintPrinter(g: CanvasRenderingContext2D): void {
  softShadow(g, 3, 3, 28, 20, 0.4);
  rrect(g, -26, -17, 52, 36, 5, ['#F6F7FF', '#CFD3EE', '#9298BE'], 1);
  rrect(g, -17, -12, 34, 14, 2, ['#FFFFFF', '#EEF0FA', '#C7CBE6'], 0.7);
  g.strokeStyle = '#9AA0C8';
  g.lineWidth = 0.7;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.moveTo(-13, -8 + i * 3.5);
    g.lineTo(11, -8 + i * 3.5);
    g.stroke();
  }
  blob(g, 19, 11, 2, 2, ['#B8FFC8', '#3FE06A', '#0E8A33'], 0);
  rrect(g, -9, 8, 18, 8, 2, ['#5A6296', '#2D3468', '#161B45'], 0.6);
}

/**
 * A water cooler seen from above: a round white top over a blue water bottle.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
function paintCooler(g: CanvasRenderingContext2D): void {
  softShadow(g, 2, 3, 15, 14, 0.4);
  blob(g, 0, 0, 13, 13, ['#FFFFFF', '#DDE2FA', '#A3ABD6']);
  blob(g, 0, 0, 9.5, 9.5, ['#C8F4FF', '#58C8F8', '#2478C8'], 0.7);
  blob(g, -3, -3, 3, 2, ['#FFFFFF', '#FFFFFF', 'rgba(255,255,255,0)'], 0);
}

/** Painter for each prop kind. */
export const PROP_PAINTERS: Record<PropKind, (g: CanvasRenderingContext2D) => void> = {
  desk: paintDesk,
  plant: paintPlant,
  printer: paintPrinter,
  cooler: paintCooler,
};
