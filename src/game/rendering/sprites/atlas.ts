import { RIGS } from './rigs';
import {
  BIT_SIZE,
  CODE_GLYPHS,
  GEM_SIZE,
  DIGIT_SIZE,
  DUCK_SIZE,
  GLYPH_SIZE,
  HP_BAR_SIZE,
  PUFF_SIZE,
  RING_SIZE,
  SHADOW_SIZE,
  paintBit,
  paintDigit,
  paintDuck,
  GEM_LOOKS,
  LOOT_SIZE,
  paintChest,
  paintCoffee,
  paintGem,
  paintMagnet,
  paintGlyph,
  paintHpBack,
  paintHpFill,
  paintPuff,
  paintRing,
  paintShadow,
} from './effects';
import { FLOOR_TEXTURE_SIZE, PROP_PAINTERS, PROP_SIZES, paintFloorTexture } from './environment';
import type { PropKind } from './environment';
import { setSpriteRotation } from './paint';
import { packShelves } from './pack';

/** Smallest and largest pixels-per-design-unit the atlas is ever painted at. */
const MIN_BAKE_SCALE = 2;
const MAX_BAKE_SCALE = 5;
/** Phones and low-memory devices never paint above this, to keep the texture small. */
const SMALL_DEVICE_BAKE_SCALE = 3;
/** Sprites may be stretched by up to this much on screen before they start to look soft. */
const MAX_MAGNIFY = 1.1;
/** Atlas sizes: 2048 px holds scales up to 3, 4096 px holds scales 4 and 5. */
const SMALL_ATLAS = 2048;
const LARGE_ATLAS = 4096;
/** Design units per world unit: the art is authored at this scale. */
export const DESIGN_UNITS_PER_WORLD_UNIT = 24;
/** Empty pixels around each sprite so filtering never bleeds neighbours together. */
export const ATLAS_PADDING = 4;

/** Where a sprite sits in the atlas and how big it is in the world. */
export interface Frame {
  /** Texture coordinates measured from the top-left of the atlas. */
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
  /** Size in world units. */
  readonly width: number;
  readonly height: number;
}

/** How the atlas is painted: resolution and texture size. */
export interface BakeSettings {
  /** Pixels painted per design unit (24 design units = 1 world unit). */
  readonly bakeScale: number;
  /** Side of the square atlas texture in pixels. */
  readonly atlasSize: number;
}

/**
 * Picks how sharp to paint the sprites for this screen. A sprite should never be stretched much
 * more than 1:1 on screen, so a sharper (denser) screen gets a bigger atlas. Phones and devices
 * that cannot hold a 4096 px texture stay at 3, which is already about 1:1 on a 2x phone.
 *
 * @param pixelsPerUnit - Screen pixels per world unit at the current zoom (CSS pixels).
 * @param pixelRatio - Device pixel ratio actually rendered.
 * @param maxTextureSize - Largest texture the GPU supports.
 * @param smallDevice - True for phones and other devices where memory matters.
 * @returns The bake settings.
 */
export function chooseBakeSettings(
  pixelsPerUnit: number,
  pixelRatio: number,
  maxTextureSize: number,
  smallDevice: boolean,
): BakeSettings {
  const screenPx = pixelsPerUnit * pixelRatio;
  let scale = Math.ceil(screenPx / (DESIGN_UNITS_PER_WORLD_UNIT * MAX_MAGNIFY));
  scale = Math.max(
    MIN_BAKE_SCALE,
    Math.min(smallDevice ? SMALL_DEVICE_BAKE_SCALE : MAX_BAKE_SCALE, scale),
  );
  if (scale > SMALL_DEVICE_BAKE_SCALE && maxTextureSize < LARGE_ATLAS) {
    scale = SMALL_DEVICE_BAKE_SCALE;
  }
  return {
    bakeScale: scale,
    atlasSize: scale > SMALL_DEVICE_BAKE_SCALE ? LARGE_ATLAS : SMALL_ATLAS,
  };
}

/** The finished atlas: one canvas plus a lookup of every sprite's frame. */
export interface SpriteAtlas {
  readonly canvas: HTMLCanvasElement;
  readonly frames: ReadonlyMap<string, Frame>;
}

/** One sprite to paint: its key, size in design units, and how to paint it. */
interface SpriteRequest {
  readonly key: string;
  readonly width: number;
  readonly height: number;
  /** Rotation baked into the sprite in radians (for facing directions). */
  readonly rotation: number;
  readonly paint: (g: CanvasRenderingContext2D) => void;
}

/**
 * Atlas key of one part of a character puppet.
 *
 * @param rig - The rig's key ("player" or a teammate id).
 * @param part - The part's key.
 * @returns The frame key.
 */
export function partKey(rig: string, part: string): string {
  return `part:${rig}:${part}`;
}

/**
 * Every part of every character puppet: legs, torso, head, held card, desk and so on.
 *
 * @returns The character part sprite requests.
 */
function characterRequests(): SpriteRequest[] {
  const requests: SpriteRequest[] = [];
  for (const rig of Object.values(RIGS)) {
    for (const part of rig.parts) {
      requests.push({
        key: partKey(rig.key, part.key),
        width: part.w,
        height: part.h,
        rotation: 0,
        paint: part.paint,
      });
    }
  }
  return requests;
}

/**
 * The prop and code-glyph sprites.
 *
 * @returns The prop and glyph sprite requests.
 */
function propAndGlyphRequests(): SpriteRequest[] {
  const requests: SpriteRequest[] = [];
  for (const kind of Object.keys(PROP_SIZES) as PropKind[]) {
    requests.push({
      key: `prop:${kind}`,
      width: PROP_SIZES[kind].w,
      height: PROP_SIZES[kind].h,
      rotation: 0,
      paint: PROP_PAINTERS[kind],
    });
  }
  CODE_GLYPHS.forEach((text, i) => {
    requests.push({
      key: `glyph:${String(i)}`,
      width: GLYPH_SIZE.w,
      height: GLYPH_SIZE.h,
      rotation: 0,
      paint: (g) => {
        paintGlyph(g, text);
      },
    });
  });
  return requests;
}

/**
 * The pickup sprites: three gem tiers, a coffee, a magnet and a chest.
 *
 * @returns The pickup sprite requests.
 */
function pickupRequests(): SpriteRequest[] {
  return [
    ...(Object.keys(GEM_LOOKS) as (keyof typeof GEM_LOOKS)[]).map((tier) => ({
      key: tier === 'gold' ? 'gem' : `gem:${tier}`,
      width: GEM_SIZE,
      height: GEM_SIZE,
      rotation: 0,
      paint: (g: CanvasRenderingContext2D) => {
        paintGem(g, GEM_LOOKS[tier]);
      },
    })),
    { key: 'coffee', width: LOOT_SIZE, height: LOOT_SIZE, rotation: 0, paint: paintCoffee },
    { key: 'magnet', width: LOOT_SIZE, height: LOOT_SIZE, rotation: 0, paint: paintMagnet },
    { key: 'chest', width: LOOT_SIZE, height: LOOT_SIZE, rotation: 0, paint: paintChest },
  ];
}

/**
 * Gems, puffs, shadows, paper bits and the HP bar parts.
 *
 * @returns The effect sprite requests.
 */
function effectRequests(): SpriteRequest[] {
  const hp = { width: HP_BAR_SIZE.w, height: HP_BAR_SIZE.h, rotation: 0 };
  const digits: SpriteRequest[] = [];
  for (let d = 0; d < 10; d++) {
    for (const gold of [false, true]) {
      digits.push({
        key: `${gold ? 'digitGold' : 'digit'}:${String(d)}`,
        width: DIGIT_SIZE.w,
        height: DIGIT_SIZE.h,
        rotation: 0,
        paint: (g) => {
          paintDigit(g, d, gold);
        },
      });
    }
  }
  return [
    ...digits,
    ...pickupRequests(),
    { key: 'puff', width: PUFF_SIZE, height: PUFF_SIZE, rotation: 0, paint: paintPuff },
    { key: 'shadow', width: SHADOW_SIZE, height: SHADOW_SIZE, rotation: 0, paint: paintShadow },
    { key: 'bit', width: BIT_SIZE.w, height: BIT_SIZE.h, rotation: 0, paint: paintBit },
    { key: 'duck', width: DUCK_SIZE, height: DUCK_SIZE, rotation: 0, paint: paintDuck },
    {
      key: 'ring:blue',
      width: RING_SIZE,
      height: RING_SIZE,
      rotation: 0,
      paint: (g) => {
        paintRing(g, '120,220,255');
      },
    },
    {
      key: 'ring:orange',
      width: RING_SIZE,
      height: RING_SIZE,
      rotation: 0,
      paint: (g) => {
        paintRing(g, '255,150,60');
      },
    },
    { key: 'hp:back', ...hp, paint: paintHpBack },
    {
      key: 'hp:fill',
      ...hp,
      paint: (g) => {
        paintHpFill(g, false);
      },
    },
    {
      key: 'hp:low',
      ...hp,
      paint: (g) => {
        paintHpFill(g, true);
      },
    },
  ];
}

/**
 * Lists every sprite the game needs.
 *
 * @returns The sprite requests, in a fixed order.
 */
function listRequests(): SpriteRequest[] {
  return [...characterRequests(), ...propAndGlyphRequests(), ...effectRequests()];
}

/**
 * Makes a canvas.
 *
 * @param width - Width in pixels.
 * @param height - Height in pixels.
 * @returns The new canvas.
 */
function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/**
 * Waits for the fonts the sprites use, so painted code glyphs do not fall back to a default font.
 *
 * @returns A promise that resolves when the fonts are ready (or have failed to load).
 */
export async function loadSpriteFonts(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load('800 11px "JetBrains Mono"'),
      document.fonts.load('22px "Lilita One"'),
    ]);
  } catch {
    // A missing font only changes how the glyphs look; the game still runs.
  }
}

/**
 * Paints every sprite once into one atlas canvas. Run at start-up (after `loadSpriteFonts`): all
 * soft shadows and glows use gradients, so the result looks the same on every browser. If the
 * sprites do not fit at the wanted sharpness the scale is lowered until they do.
 *
 * @param settings - Wanted sharpness and atlas size (see `chooseBakeSettings`).
 * @returns The atlas canvas, the frame of every sprite and the settings actually used.
 * @throws {Error} When the sprites do not fit even at the lowest scale.
 */
export function buildAtlas(
  settings: BakeSettings = { bakeScale: SMALL_DEVICE_BAKE_SCALE, atlasSize: SMALL_ATLAS },
): SpriteAtlas & { readonly settings: BakeSettings } {
  const requests = listRequests();
  for (let scale = settings.bakeScale; scale >= MIN_BAKE_SCALE; scale--) {
    const size =
      scale > SMALL_DEVICE_BAKE_SCALE
        ? Math.max(settings.atlasSize, LARGE_ATLAS)
        : settings.atlasSize;
    try {
      return paintAtlas(requests, { bakeScale: scale, atlasSize: size });
    } catch (error) {
      if (scale === MIN_BAKE_SCALE) {
        throw error;
      }
    }
  }
  throw new Error('Sprites do not fit in the atlas');
}

/**
 * Packs and paints the requested sprites at one scale.
 *
 * @param requests - The sprites to paint.
 * @param settings - Scale and atlas size.
 * @returns The atlas and the settings used.
 * @throws {Error} When the sprites do not fit or 2D canvas is unavailable.
 */
function paintAtlas(
  requests: readonly SpriteRequest[],
  settings: BakeSettings,
): SpriteAtlas & { readonly settings: BakeSettings } {
  const { bakeScale, atlasSize } = settings;
  const pixels = requests.map((r) => ({
    width: Math.ceil(r.width * bakeScale),
    height: Math.ceil(r.height * bakeScale),
  }));
  const placements = packShelves(pixels, atlasSize, ATLAS_PADDING);
  const canvas = createCanvas(atlasSize, atlasSize);
  const g = canvas.getContext('2d');
  if (!g) {
    throw new Error('2D canvas is not available');
  }
  const frames = new Map<string, Frame>();
  requests.forEach((request, i) => {
    const at = placements[i];
    const size = pixels[i];
    if (!at || !size) {
      return;
    }
    g.save();
    g.beginPath();
    g.rect(at.x, at.y, size.width, size.height);
    g.clip();
    g.translate(at.x + size.width / 2, at.y + size.height / 2);
    g.scale(bakeScale, bakeScale);
    g.rotate(request.rotation);
    setSpriteRotation(request.rotation);
    request.paint(g);
    g.restore();
    frames.set(request.key, {
      u0: at.x / atlasSize,
      v0: at.y / atlasSize,
      u1: (at.x + size.width) / atlasSize,
      v1: (at.y + size.height) / atlasSize,
      width: request.width / DESIGN_UNITS_PER_WORLD_UNIT,
      height: request.height / DESIGN_UNITS_PER_WORLD_UNIT,
    });
  });
  setSpriteRotation(0);
  return { canvas, frames, settings };
}

/**
 * Paints the repeating carpet into its own small canvas (it needs texture wrapping, so it cannot
 * live in the atlas).
 *
 * @param bakeScale - Pixels per design unit (match the atlas).
 * @returns The floor canvas and the world size of one repeat.
 */
export function buildFloorTexture(bakeScale: number = SMALL_DEVICE_BAKE_SCALE): {
  canvas: HTMLCanvasElement;
  worldSize: number;
} {
  const side = FLOOR_TEXTURE_SIZE * bakeScale;
  const canvas = createCanvas(side, side);
  const g = canvas.getContext('2d');
  if (!g) {
    throw new Error('2D canvas is not available');
  }
  g.scale(bakeScale, bakeScale);
  paintFloorTexture(g);
  return { canvas, worldSize: FLOOR_TEXTURE_SIZE / DESIGN_UNITS_PER_WORLD_UNIT };
}
