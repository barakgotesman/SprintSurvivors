import { OrthographicCamera } from 'three';
import { clamp } from '@/lib';

/** The camera never zooms closer than this many pixels per world unit. */
const MIN_PIXELS_PER_UNIT = 36;
/** The camera never zooms further than this, so sprites stay readable on big screens. */
const MAX_PIXELS_PER_UNIT = 56;
/** The shorter side of the screen shows about this many world units. */
const UNITS_ON_SHORT_SIDE = 10;
/** Height of the camera above the floor; any value works for an orthographic camera. */
const CAMERA_HEIGHT = 50;

/** How much of the world the screen shows. */
export interface ViewSize {
  /** World units across the screen. */
  readonly width: number;
  /** World units down the screen. */
  readonly height: number;
  /** Screen pixels per world unit. */
  readonly pixelsPerUnit: number;
}

/**
 * Works out how much world fits on screen. A phone in portrait shows about 10 units across; larger
 * screens zoom in a little (up to a limit) so characters do not shrink to dots.
 *
 * @param width - Screen width in CSS pixels.
 * @param height - Screen height in CSS pixels.
 * @returns World units visible and the zoom used.
 */
export function viewSizeFor(width: number, height: number): ViewSize {
  const shortSide = Math.max(1, Math.min(width, height));
  const pixelsPerUnit = clamp(
    shortSide / UNITS_ON_SHORT_SIDE,
    MIN_PIXELS_PER_UNIT,
    MAX_PIXELS_PER_UNIT,
  );
  return { width: width / pixelsPerUnit, height: height / pixelsPerUnit, pixelsPerUnit };
}

/**
 * Blends between the previous and current tick position, so motion stays smooth when the display
 * refreshes faster than the 60 Hz simulation.
 *
 * @param previous - Position at the start of the last tick.
 * @param current - Position now.
 * @param alpha - How far between the two ticks we are, 0 to 1.
 * @returns The interpolated position.
 */
export function interpolate(previous: number, current: number, alpha: number): number {
  return previous + (current - previous) * alpha;
}

/**
 * Straight-down orthographic camera: screen right is +x, screen up is -z (CLAUDE.md section 7).
 * No tilt and no perspective.
 */
export class CameraRig {
  public readonly camera: OrthographicCamera;
  private view: ViewSize = { width: 1, height: 1, pixelsPerUnit: 1 };

  /** Creates the camera looking straight down at the floor. */
  public constructor() {
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, CAMERA_HEIGHT * 2);
    this.camera.up.set(0, 0, -1);
  }

  /**
   * The current view size in world units.
   *
   * @returns The view.
   */
  public get size(): ViewSize {
    return this.view;
  }

  /**
   * Resizes the view for a new screen size.
   *
   * @param width - Screen width in CSS pixels.
   * @param height - Screen height in CSS pixels.
   */
  public resize(width: number, height: number): void {
    this.view = viewSizeFor(width, height);
    this.camera.left = -this.view.width / 2;
    this.camera.right = this.view.width / 2;
    this.camera.top = this.view.height / 2;
    this.camera.bottom = -this.view.height / 2;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Centres the camera on a world position.
   *
   * @param x - World x.
   * @param z - World z (sim y).
   */
  public lookAt(x: number, z: number): void {
    this.camera.position.set(x, CAMERA_HEIGHT, z);
    this.camera.lookAt(x, 0, z);
  }
}

/** How far past the wall the camera may look, in world units, so the glowing edge is never hugged. */
const WALL_PEEK = 2;

/**
 * Keeps the camera inside the room: it follows the player until the screen edge would pass the wall
 * by more than a small peek, and stays centred on the room when the screen is wider than the room.
 *
 * @param target - Where the camera wants to be along this axis.
 * @param viewSize - How many world units the screen shows along this axis.
 * @param half - Half the room's side length.
 * @returns The camera position along this axis.
 */
export function clampCamera(target: number, viewSize: number, half: number): number {
  const reach = half + WALL_PEEK - viewSize / 2;
  return reach <= 0 ? 0 : clamp(target, -reach, reach);
}
