import { ENEMY_IDS } from '@/game/content';
import {
  DESIGN_UNITS_PER_WORLD_UNIT,
  PERSON_RECIPES,
  paintPerson,
  personSpriteSize,
} from './characters';
import { PLAYER_SPRITE_SIZE, paintPlayer } from './player';
import {
  BIT_SIZE,
  CODE_GLYPHS,
  GEM_SIZE,
  DUCK_SIZE,
  GLYPH_SIZE,
  HP_BAR_SIZE,
  PUFF_SIZE,
  RING_SIZE,
  SHADOW_SIZE,
  paintBit,
  paintDuck,
  paintGem,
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

/** Pixels painted per design unit. 3 px per design unit is about 72 px per world unit. */
export const BAKE_SCALE = 3;
/** How many facing directions each character is painted in. Light stays fixed in every one. */
export const DIRECTIONS = 8;
/** Side of the square atlas texture in pixels. */
export const ATLAS_SIZE = 2048;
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
 * Key of a character sprite for a facing direction.
 *
 * @param id - Teammate id or "player".
 * @param direction - Direction index in `0..DIRECTIONS-1`.
 * @returns The frame key.
 */
export function characterKey(id: string, direction: number): string {
  return `${id}:${String(direction)}`;
}

/**
 * Picks the baked direction closest to a heading.
 *
 * @param heading - Direction of travel in radians, `atan2(dy, dx)` with y pointing down the screen.
 * @returns A direction index in `0..DIRECTIONS-1`.
 */
export function directionIndex(heading: number): number {
  const step = (Math.PI * 2) / DIRECTIONS;
  const index = Math.round(heading / step) % DIRECTIONS;
  return (index + DIRECTIONS) % DIRECTIONS;
}

/**
 * The teammate and player sprites in every facing direction.
 *
 * @returns The character sprite requests.
 */
function characterRequests(): SpriteRequest[] {
  const requests: SpriteRequest[] = [];
  const step = (Math.PI * 2) / DIRECTIONS;
  for (let d = 0; d < DIRECTIONS; d++) {
    // Sprites are painted facing up; turning to heading h needs a rotation of h + 90 degrees.
    const rotation = d * step + Math.PI / 2;
    for (const id of ENEMY_IDS) {
      const recipe = PERSON_RECIPES[id];
      const size = personSpriteSize(recipe);
      requests.push({
        key: characterKey(id, d),
        width: size,
        height: size,
        rotation,
        paint: (g) => {
          paintPerson(g, recipe);
        },
      });
    }
    requests.push({
      key: characterKey('player', d),
      width: PLAYER_SPRITE_SIZE,
      height: PLAYER_SPRITE_SIZE,
      rotation,
      paint: paintPlayer,
    });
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
 * Gems, puffs, shadows, paper bits and the HP bar parts.
 *
 * @returns The effect sprite requests.
 */
function effectRequests(): SpriteRequest[] {
  const hp = { width: HP_BAR_SIZE.w, height: HP_BAR_SIZE.h, rotation: 0 };
  return [
    { key: 'gem', width: GEM_SIZE, height: GEM_SIZE, rotation: 0, paint: paintGem },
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
    await document.fonts.load('800 11px "JetBrains Mono"');
  } catch {
    // A missing font only changes how the glyphs look; the game still runs.
  }
}

/**
 * Paints every sprite once into one atlas canvas. Run at start-up (after `loadSpriteFonts`): all
 * soft shadows and glows use gradients, so the result looks the same on every browser.
 *
 * @returns The atlas canvas and the frame of every sprite.
 * @throws {Error} When the sprites do not fit in the atlas.
 */
export function buildAtlas(): SpriteAtlas {
  const requests = listRequests();
  const pixels = requests.map((r) => ({
    width: Math.ceil(r.width * BAKE_SCALE),
    height: Math.ceil(r.height * BAKE_SCALE),
  }));
  const placements = packShelves(pixels, ATLAS_SIZE, ATLAS_PADDING);
  const canvas = createCanvas(ATLAS_SIZE, ATLAS_SIZE);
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
    g.scale(BAKE_SCALE, BAKE_SCALE);
    g.rotate(request.rotation);
    setSpriteRotation(request.rotation);
    request.paint(g);
    g.restore();
    frames.set(request.key, {
      u0: at.x / ATLAS_SIZE,
      v0: at.y / ATLAS_SIZE,
      u1: (at.x + size.width) / ATLAS_SIZE,
      v1: (at.y + size.height) / ATLAS_SIZE,
      width: request.width / DESIGN_UNITS_PER_WORLD_UNIT,
      height: request.height / DESIGN_UNITS_PER_WORLD_UNIT,
    });
  });
  setSpriteRotation(0);
  return { canvas, frames };
}

/**
 * Paints the repeating carpet into its own small canvas (it needs texture wrapping, so it cannot
 * live in the atlas).
 *
 * @returns The floor canvas and the world size of one repeat.
 */
export function buildFloorTexture(): { canvas: HTMLCanvasElement; worldSize: number } {
  const side = FLOOR_TEXTURE_SIZE * BAKE_SCALE;
  const canvas = createCanvas(side, side);
  const g = canvas.getContext('2d');
  if (!g) {
    throw new Error('2D canvas is not available');
  }
  g.scale(BAKE_SCALE, BAKE_SCALE);
  paintFloorTexture(g);
  return { canvas, worldSize: FLOOR_TEXTURE_SIZE / DESIGN_UNITS_PER_WORLD_UNIT };
}
