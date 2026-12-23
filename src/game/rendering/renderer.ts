import { Scene, WebGLRenderer } from 'three';
import { stageDef } from '@/game/content';
import type { SimEvent, World } from '@/game/sim';
import { FloorLayer, VignetteLayer } from './instancing/backdrop';
import { createAtlasTexture } from './instancing/spriteLayer';
import { CameraRig, clampCamera, interpolate, viewSizeFor } from './scene/camera';
import { EntityDrawer } from './scene/entityDrawer';
import { resolveFrames } from './scene/frames';
import { decayShake, shakeOffset } from './scene/shake';
import { buildAtlas, buildFloorTexture, chooseBakeSettings, loadSpriteFonts } from './sprites';

/** Highest device pixel ratio rendered; above this the extra detail is not worth the fill cost. */
const MAX_PIXEL_RATIO = 2;
/** Draw order of the vignette: above the world, below the HUD sprites. */
const VIGNETTE_ORDER = 7;
/** Textures are sampled at an angle only a little, so a low anisotropy is plenty. */
const MAX_ANISOTROPY = 4;
/** Screens narrower than this (CSS pixels) count as small devices for memory purposes. */
const SMALL_SCREEN_PX = 700;
/** Camera shake strength in world units for each kind of impact. */
const SHAKE_HIT = 0.3;
const SHAKE_BLAST = 0.2;
/** Below this share of max HP the screen edge pulses red. */
const LOW_HP_FRACTION = 0.35;
/** Background colour while the floor texture is not drawn. */
const CLEAR_COLOR = 0x14161f;

/** Options for creating the renderer. */
export interface RendererOptions {
  /** Called when the browser takes the GPU away; pause the run. */
  readonly onContextLost?: () => void;
  /** Called when the GPU is back and drawing can resume. */
  readonly onContextRestored?: () => void;
  /** Turns off the red hurt flash and the camera shake for players who asked for less motion. */
  readonly reducedMotion?: boolean;
  /** Camera shake on impacts (default on). */
  readonly screenShake?: boolean;
  /** Floating damage numbers (default on). */
  readonly damageNumbers?: boolean;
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
  private screenShake: boolean;
  private shake = 0;
  private clock = 0;
  private readonly shakeAt = { x: 0, y: 0 };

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
    this.screenShake = options.screenShake ?? true;
    drawer.setDamageNumbers(options.damageNumbers ?? true);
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
    const renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(CLEAR_COLOR);
    // Paint the sprites as sharply as this screen can show: a dense desktop screen gets a bigger
    // atlas than a phone, which stays small to save memory.
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
    const smallDevice =
      window.matchMedia('(pointer: coarse)').matches || Math.min(width, height) < SMALL_SCREEN_PX;
    const bake = chooseBakeSettings(
      viewSizeFor(width, height).pixelsPerUnit,
      ratio,
      renderer.capabilities.maxTextureSize,
      smallDevice,
    );
    const atlas = buildAtlas(bake);
    const floorTexture = buildFloorTexture(atlas.settings.bakeScale);
    const texture = createAtlasTexture(atlas.canvas);
    texture.anisotropy = Math.min(MAX_ANISOTROPY, renderer.capabilities.getMaxAnisotropy());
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
   * Turns camera shake on or off.
   *
   * @param enabled - True to shake on impacts.
   */
  public setScreenShake(enabled: boolean): void {
    this.screenShake = enabled;
  }

  /**
   * Turns floating damage numbers on or off.
   *
   * @param visible - True to show them.
   */
  public setDamageNumbers(visible: boolean): void {
    this.drawer.setDamageNumbers(visible);
  }

  /**
   * Hands this tick's sim events to the effects and adds camera shake for impacts.
   *
   * @param events - Events from `step`.
   */
  public handleEvents(events: readonly SimEvent[]): void {
    for (const event of events) {
      this.drawer.handleEvent(event);
      if (event.type === 'playerHit') {
        this.shake = Math.max(this.shake, SHAKE_HIT);
      } else if (event.type === 'shockwave') {
        this.shake = Math.max(this.shake, SHAKE_BLAST);
      }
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
    const stage = stageDef(world.stage);
    this.floor.setRoom(stage.arenaHalf, stage.tint, stage.accent);
    const view = this.rig.size;
    // Follow the player, but never show more than a sliver beyond the wall: when the room is bigger
    // than the screen the camera stops at the wall, and when it is smaller it stays centred.
    const x = clampCamera(interpolate(player.prevX, player.x, alpha), view.width, stage.arenaHalf);
    const y = clampCamera(interpolate(player.prevY, player.y, alpha), view.height, stage.arenaHalf);
    this.clock += dt;
    this.shake = decayShake(this.shake, dt);
    const shaking = this.screenShake && !this.reducedMotion;
    const offset = shakeOffset(shaking ? this.shake : 0, this.clock, this.shakeAt);
    this.rig.lookAt(x + offset.x, y + offset.y);
    this.floor.update(x + offset.x, y + offset.y, view.width, view.height);
    this.drawer.draw(world, alpha, dt, EntityDrawer.boundsAround(x, y, view.width, view.height));
    this.vignette.update(x, y, view.width, view.height, this.edgeFlash(player.hp / player.maxHp));
    this.renderer.render(this.scene, this.rig.camera);
  }

  /**
   * Strength of the red glow at the screen edge: a flash when hit, and a slow pulse while HP is
   * low. Both are skipped for players who asked for less motion.
   *
   * @param hpFraction - Player HP as a fraction of max, 0 to 1.
   * @returns The glow strength, 0 to 1.
   */
  private edgeFlash(hpFraction: number): number {
    if (this.reducedMotion) {
      return 0;
    }
    const pulse = hpFraction < LOW_HP_FRACTION ? 0.18 + 0.12 * Math.sin(this.clock * 5) : 0;
    return Math.max(this.drawer.hurtStrength, pulse);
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
