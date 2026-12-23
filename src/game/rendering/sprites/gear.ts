import { paintHeadphones } from './head';
import { blob, glow, rrect } from './paint';
import type { PartSpec } from './part';

/** Walk-cycle bob of the desk, so gear on the desk rides along with it. */
const DESK_BOB = 1.2;
/** The head's bob, so headphones stay on the head. */
const HEAD_BOB = 3.6;
/** The head is painted at this scale (see rigs.ts), so its headphones must match. */
const HEAD_SCALE = 0.8;

/**
 * A second monitor on the desk, seen from behind: dark slate with a cyan rim light.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
function paintMonitor(g: CanvasRenderingContext2D): void {
  glow(g, 0, -1, 12, 12, '56,225,255', 0.32);
  rrect(g, -8, -11, 16, 15, 2.5, ['#59607F', '#363C5C', '#1E2240'], 1);
  g.strokeStyle = 'rgba(120,235,255,.85)';
  g.lineWidth = 0.9;
  g.strokeRect(-7.3, -10.3, 14.6, 13.6);
  blob(g, 0, 8.6, 2, 3.5, ['#9AA2C8', '#5B6390', '#353B66'], 0.7);
  rrect(g, -6, 9.5, 12, 2.4, 1.2, ['#9AA2C8', '#5B6390', '#353B66'], 0.7);
}

/**
 * A mechanical keyboard lying on the front of the desk, with a rainbow key-light edge.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
function paintKeyboard(g: CanvasRenderingContext2D): void {
  rrect(g, -14, -3.5, 28, 7, 1.8, ['#4B5273', '#2C3150', '#171A33'], 1);
  const light = g.createLinearGradient(-13, 0, 13, 0);
  for (const [t, c] of [
    [0, '#FF4D6D'],
    [0.3, '#FFD23F'],
    [0.6, '#3DDC84'],
    [1, '#38B6FF'],
  ] as const) {
    light.addColorStop(t, c);
  }
  g.fillStyle = light;
  g.fillRect(-12.5, 1.6, 25, 1.4);
  g.fillStyle = 'rgba(255,255,255,.28)';
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 9; i++) {
      g.fillRect(-12 + i * 2.8, -2.6 + row * 2.2, 2, 1.4);
    }
  }
}

/**
 * A takeaway coffee cup with a lid and a curl of steam.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
function paintCoffee(g: CanvasRenderingContext2D): void {
  g.strokeStyle = 'rgba(255,255,255,.6)';
  g.lineWidth = 1.3;
  g.lineCap = 'round';
  for (const dx of [-2, 2]) {
    g.beginPath();
    g.moveTo(dx, -3);
    g.bezierCurveTo(dx - 3, -6, dx + 3, -9, dx, -12);
    g.stroke();
  }
  rrect(g, -5, -1, 10, 3, 1.4, ['#FFFFFF', '#E3E6F8', '#B0B6D8'], 0.8);
  blob(g, 0, 7, 5.2, 6.5, ['#FFFFFF', '#F1ECE4', '#C9BFB0'], 0.9);
  g.fillStyle = '#B5651D';
  g.fillRect(-5, 5, 10, 3.2);
}

/**
 * Headphones at the same scale as the head they sit on.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
function paintPhones(g: CanvasRenderingContext2D): void {
  g.scale(HEAD_SCALE, HEAD_SCALE);
  paintHeadphones(g);
}

/**
 * Chrome telescoping legs of a standing desk.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
function paintRisers(g: CanvasRenderingContext2D): void {
  for (const side of [-1, 1]) {
    rrect(g, side * 21 - 3, -8, 6, 17, 2, ['#F2F4FF', '#B9BFDD', '#7B83AB'], 0.8);
    rrect(g, side * 21 - 4.2, 2, 8.4, 3, 1.5, ['#DDE1F5', '#9AA2C8', '#5B6390'], 0.7);
  }
}

/**
 * A floating green "</>" hologram above the laptop: clean code made visible.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
function paintHologram(g: CanvasRenderingContext2D): void {
  glow(g, 0, 0, 16, 9, '90,255,160', 0.4);
  g.font = '700 13px "JetBrains Mono", monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 3;
  g.strokeStyle = 'rgba(8,60,40,.75)';
  g.strokeText('</>', 0, 0);
  g.fillStyle = '#B6FFD0';
  g.fillText('</>', 0, 0);
}

/**
 * A notification badge hovering by the head: Slack Notifications made visible.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
function paintBadge(g: CanvasRenderingContext2D): void {
  rrect(g, -7.5, -7.5, 15, 15, 4.5, ['#C79BFF', '#8E5BEF', '#5A2FB8'], 1);
  g.strokeStyle = '#FFFFFF';
  g.lineWidth = 1.5;
  g.lineCap = 'round';
  for (const x of [-2.3, 2.3]) {
    g.beginPath();
    g.moveTo(x, -4);
    g.lineTo(x, 4);
    g.stroke();
  }
  for (const y of [-1.6, 1.6]) {
    g.beginPath();
    g.moveTo(-4.4, y);
    g.lineTo(4.4, y);
    g.stroke();
  }
  blob(g, 7, -7, 3.4, 3.4, ['#FF9AA0', '#F2514A', '#B01E2B'], 0.8);
}

/**
 * A translucent shield bubble around the whole character.
 *
 * @param g - Canvas context, origin at the sprite centre.
 */
function paintShield(g: CanvasRenderingContext2D): void {
  const fill = g.createRadialGradient(0, 0, 14, 0, 0, 34);
  fill.addColorStop(0, 'rgba(120,235,255,0)');
  fill.addColorStop(0.8, 'rgba(120,235,255,.16)');
  fill.addColorStop(1, 'rgba(160,250,255,.55)');
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(0, 0, 36, 32, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(190,252,255,.75)';
  g.lineWidth = 1.1;
  g.stroke();
}

/** Gear that sits under the desk, drawn before it. */
export const UNDER_DESK_GEAR: readonly PartSpec[] = [
  {
    key: 'risers',
    w: 54,
    h: 22,
    x: 0,
    y: -2,
    bob: DESK_BOB,
    paint: paintRisers,
    gear: { id: 'standingDesk', minLevel: 1 },
  },
];

/** Gear drawn on top of the desk, in front of the player's body. */
export const DESK_GEAR: readonly PartSpec[] = [
  {
    key: 'keyboard',
    w: 32,
    h: 10,
    x: 0,
    y: -15,
    bob: DESK_BOB,
    paint: paintKeyboard,
    gear: { id: 'keyboard', minLevel: 1 },
  },
  {
    key: 'monitorL',
    w: 22,
    h: 26,
    x: -22,
    y: -26,
    bob: DESK_BOB,
    paint: paintMonitor,
    gear: { id: 'monitor', minLevel: 1 },
  },
  {
    key: 'monitorR',
    w: 22,
    h: 26,
    x: 22,
    y: -26,
    bob: DESK_BOB,
    paint: paintMonitor,
    gear: { id: 'monitor', minLevel: 2 },
  },
  {
    key: 'coffee',
    w: 16,
    h: 26,
    x: -23,
    y: -14,
    bob: DESK_BOB,
    wobble: 0.06,
    paint: paintCoffee,
    gear: { id: 'espresso', minLevel: 1 },
  },
  {
    key: 'hologram',
    w: 36,
    h: 20,
    x: 0,
    y: -52,
    bob: 3,
    wobble: 0.06,
    paint: paintHologram,
    gear: { id: 'cleanCode', minLevel: 1 },
  },
];

/** Gear that rides on the head. */
export const HEAD_GEAR: readonly PartSpec[] = [
  {
    key: 'phones',
    w: 46,
    h: 46,
    x: 0,
    y: -25,
    pivotY: 10,
    swing: 0.07,
    bob: HEAD_BOB,
    paint: paintPhones,
    gear: { id: 'headphones', minLevel: 1 },
  },
  {
    key: 'badge',
    w: 20,
    h: 20,
    x: 24,
    y: -50,
    bob: 4,
    wobble: 0.18,
    paint: paintBadge,
    gear: { id: 'slack', minLevel: 1 },
  },
];

/** Drawn last, over everything else. */
export const OVERLAY_GEAR: readonly PartSpec[] = [
  {
    key: 'shield',
    w: 76,
    h: 68,
    x: 0,
    y: -29,
    wobble: 0.02,
    paint: paintShield,
    gear: { id: 'unitTests', minLevel: 1 },
  },
];
