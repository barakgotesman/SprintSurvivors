import { Scene, WebGLRenderer } from 'three';
import type { SimEvent, World } from '@/game/sim';
import { FloorLayer, VignetteLayer } from './instancing/backdrop';
import { createAtlasTexture } from './instancing/spriteLayer';
import { CameraRig, interpolate } from './scene/camera';
import { EntityDrawer } from './scene/entityDrawer';
import { resolveFrames } from './scene/frames';
import { buildAtlas, buildFloorTexture, loadSpriteFonts } from './sprites';

/** Highest device pixel ratio rendered; above this the extra detail is not worth the fill cost. */
const MAX_PIXEL_RATIO = 2;
/** Draw order of the vignette: above the world, below the HUD sprites. */
const VIGNETTE_ORDER = 7;
/** Background colour while the floor texture is not drawn. */
const CLEAR_COLOR = 0x14161f;

/** Options for creating the renderer. */
export interface RendererOptions {
  /** Called when the browser takes the GPU away; pause the run. */
  readonly onContextLost?: () => void;
  /** Called when the GPU is back and drawing can resume. */
  readonly onContextRestored?: () => void;
  /** Turns off the red hurt flash for players who asked for less motion. */
  readonly reducedMotion?: boolean;
}

/**
 * Draws the simulation with Three.js through a straight-down orthographic camera. It only reads
 * sim state; it never changes it. Create it with `GameRenderer.create` (sprites are painted first).
 */
export class GameRenderer {
  private readonly scene = new Scene();
  private readonly rig = new CameraRig();
  private lost = false;
  private reducedMotion: boolean;

  /**
   * Use `GameRenderer.create`; the constructor expects everything to be built already.
   *
   * @param renderer - The WebGL renderer.
   * @param floor - The carpet layer.
   * @param vignette - The vignette layer.
   * @param drawer - The entity drawer.
   * @param canvas - The canvas being drawn into.
   * @param options - Renderer options.
   * @param disposeTextures - Frees the textures created for this renderer.
   */
  private constructor(
    private readonly renderer: WebGLRenderer,
    private readonly floor: FloorLayer,
    private readonly vignette: VignetteLayer,
    private readonly drawer: EntityDrawer,
    private readonly canvas: HTMLCanvasElement,
    private readonly options: RendererOptions,
    private readonly disposeTextures: () => void,
  ) {
    this.scene.add(floor.mesh, vignette.mesh);
    for (const layer of drawer.layers) {
      this.scene.add(layer.mesh);
    }
    this.reducedMotion = options.reducedMotion ?? false;
    canvas.addEventListener('webglcontextlost', this.handleLost);
    canvas.addEventListener('webglcontextrestored', this.handleRestored);
  }

  /**
   * Paints every sprite once, uploads them, and sets up the scene.
   *
   * @param canvas - The canvas to draw into.
   * @param options - Renderer options.
   * @returns A ready renderer.
   * @throws {Error} When WebGL or the 2D canvas is unavailable.
   */
  public static async create(
    canvas: HTMLCanvasElement,
    options: RendererOptions = {},
  ): Promise<GameRenderer> {
    await loadSpriteFonts();
    const atlas = buildAtlas();
    const floorTexture = buildFloorTexture();
    const renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(CLEAR_COLOR);
    const texture = createAtlasTexture(atlas.canvas);
    const floor = new FloorLayer(floorTexture.canvas, floorTexture.worldSize);
    const vignette = new VignetteLayer(VIGNETTE_ORDER);
    // Particles are visual only, so plain Math.random is fine here (the sim never sees it).
    const drawer = new EntityDrawer(texture, resolveFrames(atlas), Math.random);
    return new GameRenderer(renderer, floor, vignette, drawer, canvas, options, () => {
      texture.dispose();
    });
  }

  /**
   * Fits the renderer to the screen. Call on load and whenever the canvas size changes.
   *
   * @param width - Canvas width in CSS pixels.
   * @param height - Canvas height in CSS pixels.
   * @param pixelRatio - Device pixel ratio.
   */
  public resize(width: number, height: number, pixelRatio: number): void {
    this.renderer.setPixelRatio(Math.min(pixelRatio, MAX_PIXEL_RATIO));
    this.renderer.setSize(width, height, false);
    this.rig.resize(width, height);
  }

  /**
   * Turns the red hurt flash (and other motion-heavy effects) off or on while playing.
   *
   * @param reducedMotion - True when the player asked for less motion.
   */
  public setReducedMotion(reducedMotion: boolean): void {
    this.reducedMotion = reducedMotion;
  }

  /**
   * Hands this tick's sim events to the effects.
   *
   * @param events - Events from `step`.
   */
  public handleEvents(events: readonly SimEvent[]): void {
    for (const event of events) {
      this.drawer.handleEvent(event);
    }
  }

  /**
   * Draws one frame.
   *
   * @param world - The simulation to draw.
   * @param alpha - Position between the last two ticks, 0 to 1.
   * @param dt - Seconds since the last frame (drives purely visual animation).
   */
  public render(world: World, alpha: number, dt: number): void {
    const player = world.players[0];
    if (this.lost || !player) {
      return;
    }
    const x = interpolate(player.prevX, player.x, alpha);
    const y = interpolate(player.prevY, player.y, alpha);
    const view = this.rig.size;
    this.rig.lookAt(x, y);
    this.floor.update(x, y, view.width, view.height);
    this.drawer.draw(world, alpha, dt, EntityDrawer.boundsAround(x, y, view.width, view.height));
    const hurt = this.reducedMotion ? 0 : this.drawer.hurtStrength;
    this.vignette.update(x, y, view.width, view.height, hurt);
    this.renderer.render(this.scene, this.rig.camera);
  }

  /** Frees every GPU resource and listener. Safe to call once, when the run ends. */
  public dispose(): void {
    this.canvas.removeEventListener('webglcontextlost', this.handleLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleRestored);
    this.drawer.dispose();
    this.floor.dispose();
    this.vignette.dispose();
    this.disposeTextures();
    this.renderer.dispose();
  }

  /**
   * The GPU was taken away: stop drawing and let the app pause the run.
   *
   * @param event - The browser's context-lost event.
   */
  private readonly handleLost = (event: Event): void => {
    // Without this the browser never tries to restore the context.
    event.preventDefault();
    this.lost = true;
    this.options.onContextLost?.();
  };

  /** The GPU is back: Three.js re-uploads its resources, so drawing can resume. */
  private readonly handleRestored = (): void => {
    this.lost = false;
    this.options.onContextRestored?.();
  };
}
