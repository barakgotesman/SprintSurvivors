import { blob, rrect, glow } from './paint';

/** The player's wheeled desk sprite size in design units. */
export const DESK = { w: 62, h: 40 } as const;

/**
 * The player's desk-on-wheels seen from the front: a wooden front panel and top, an open laptop
 * (we see its silver back, with a cyan light spilling round the edges), a coffee mug and two
 * wheels. It is drawn in front of the player's legs, so the developer is "behind" the desk.
 *
 * @param g - Canvas context, origin at the sprite centre, y down.
 */
export function paintDesk(g: CanvasRenderingContext2D): void {
  glow(g, 0, -8, 18, 9, '56,225,255', 0.4);
  rrect(g, -26, 1, 52, 15, 3, ['#E0AE6C', '#B7814B', '#7C522B'], 1);
  g.strokeStyle = 'rgba(70,40,15,.35)';
  g.lineWidth = 0.8;
  for (const y of [5, 9, 13]) {
    g.beginPath();
    g.moveTo(-24, y);
    g.lineTo(24, y + (y === 9 ? 0.6 : -0.4));
    g.stroke();
  }
  rrect(g, -27, -4, 54, 8, 3.5, ['#F2CC8E', '#D49A55', '#A86C32'], 1);
  rrect(g, -11, -15, 22, 12, 3, ['#F0F2FF', '#B8BEDD', '#7F88B3'], 1);
  g.strokeStyle = 'rgba(56,225,255,.9)';
  g.lineWidth = 1.2;
  g.strokeRect(-10, -14, 20, 10);
  g.strokeStyle = '#2F3A7A';
  g.lineWidth = 1.6;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-4, -11.5);
  g.lineTo(-1.5, -9);
  g.lineTo(-4, -6.5);
  g.moveTo(1, -6.5);
  g.lineTo(4.5, -6.5);
  g.stroke();
  blob(g, 20, -3, 3.8, 3.8, ['#FFFFFF', '#E5E7F8', '#B6BBDB'], 0.8);
  blob(g, 20, -3, 2.4, 2.4, ['#6B3A18', '#4A2610', '#2B1408'], 0);
  for (const side of [-1, 1]) {
    blob(g, side * 20, 17.5, 3.6, 3.6, ['#8A91B8', '#454B78', '#1E2248'], 0.8);
  }
}
