import { EDGE, SKIN, blob, glow, rrect } from './paint';

/** Side length of the player sprite square, in design units. */
export const PLAYER_SPRITE_SIZE = 100;

/**
 * Paints the player facing up: a hoodie dev with headphones behind a wooden desk on wheels, with a
 * laptop glowing at the front.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
export function paintPlayer(g: CanvasRenderingContext2D): void {
  for (const [x, y] of [
    [-17, -8],
    [17, -8],
    [-17, 21],
    [17, 21],
  ] as const) {
    blob(g, x, y, 4.2, 4.2, ['#8A91B8', '#454B78', '#1E2248'], 0.8);
  }
  rrect(g, -21, -13, 42, 38, 7, ['#F0C689', '#D49A55', '#A86C32'], 1);
  g.strokeStyle = 'rgba(120,70,20,.35)';
  g.lineWidth = 0.7;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(-19, -9 + i * 6);
    g.lineTo(19, -9 + i * 6 + (i % 2 === 1 ? 0.8 : -0.6));
    g.stroke();
  }
  blob(g, -13, 20, 3.5, 3.5, ['#fff', '#E5E7F8', '#B6BBDB'], 0.7);
  blob(g, -13, 20, 2.2, 2.2, ['#6B3A18', '#4A2610', '#2B1408'], 0);
  paintPlayerBody(g);
  paintLaptop(g);
}

/**
 * The player's hoodie, arms, head, hair and headphones.
 *
 * @param g - Canvas context, origin at the sprite centre, facing up.
 */
function paintPlayerBody(g: CanvasRenderingContext2D): void {
  blob(g, 0, 8, 19, 11, ['#9BFFF0', '#29D3C2', '#0E8E92']);
  blob(g, 0, 15, 8, 5, ['#6FE9DB', '#1FB5AB', '#0A7478'], 0.8);
  for (const side of [-1, 1]) {
    g.lineCap = 'round';
    g.strokeStyle = EDGE;
    g.lineWidth = 6.2;
    g.beginPath();
    g.moveTo(side * 15, 6);
    g.lineTo(side * 8, -9);
    g.stroke();
    g.strokeStyle = '#29D3C2';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(side * 15, 6);
    g.lineTo(side * 8, -9);
    g.stroke();
    blob(g, side * 7.5, -10.5, 2.8, 2.8, SKIN, 0.8);
  }
  blob(g, 0, 6, 9.5, 9.5, SKIN);
  const angle = 0.45;
  const hr = 9.7;
  g.beginPath();
  g.moveTo(Math.cos(angle) * hr, 6 + Math.sin(angle) * hr);
  g.arc(0, 6, hr * 1.02, angle, Math.PI - angle);
  g.quadraticCurveTo(0, 5, Math.cos(angle) * hr, 6 + Math.sin(angle) * hr);
  g.closePath();
  const gradient = g.createRadialGradient(-3, 6, 1, 0, 9, 11);
  gradient.addColorStop(0, '#6D4A8A');
  gradient.addColorStop(0.5, '#3E2A5E');
  gradient.addColorStop(1, '#1D1236');
  g.fillStyle = gradient;
  g.fill();
  g.lineWidth = 0.9;
  g.strokeStyle = EDGE;
  g.stroke();
  for (const side of [-1, 1]) {
    g.fillStyle = '#fff';
    g.beginPath();
    g.ellipse(side * 3.6, 2, 1.9, 2.3, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1B1B3A';
    g.beginPath();
    g.arc(side * 3.6, 1.2, 1, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = '#F4F6FF';
  g.lineWidth = 1.8;
  g.beginPath();
  g.arc(0, 6, 10.6, Math.PI * 1.02, Math.PI * 1.98);
  g.stroke();
  for (const side of [-1, 1]) {
    blob(g, side * 10.6, 6, 3.6, 4.6, ['#FFFFFF', '#DDE2FA', '#A3ABD6'], 0.8);
    blob(g, side * 10.6, 6, 1.7, 2.4, ['#9BF5FF', '#38E1FF', '#1FA9E8'], 0);
  }
}

/**
 * The laptop at the front of the desk, with its glowing code screen.
 *
 * @param g - Canvas context, origin at the sprite centre, facing up.
 */
function paintLaptop(g: CanvasRenderingContext2D): void {
  glow(g, 0, -24, 16, 8, '56,225,255', 0.5);
  rrect(g, -12, -29, 24, 15, 2.5, ['#F0F2FF', '#B8BEDD', '#7F88B3'], 0.9);
  rrect(g, -10, -27.4, 20, 11, 1.6, ['#B8FBFF', '#38E1FF', '#1D8FE0'], 0);
  g.strokeStyle = 'rgba(8,30,80,.75)';
  g.lineWidth = 0.7;
  g.lineCap = 'round';
  for (const [x, y, w] of [
    [-8, -25, 7],
    [-6, -23, 9],
    [-8, -21, 5],
  ] as const) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y);
    g.stroke();
  }
}
