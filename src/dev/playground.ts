import { RUN_SECONDS } from '@/game/content';
import { GameLoop } from '@/game/engine';
import { GameRenderer } from '@/game/rendering';
import { createSim, step } from '@/game/sim';
import type { Sim, SimCommand } from '@/game/sim';
import { InputController } from '@/input';

/** How many frames pass between updates of the text readout. */
const READOUT_EVERY_FRAMES = 6;
const SECONDS_PER_MINUTE = 60;
const MS_TO_SEED = 1000;

/**
 * Seed for a fresh run. Dev only: the sim itself never reads the clock.
 *
 * @returns An unsigned 32-bit seed.
 */
function freshSeed(): number {
  return (Date.now() ^ Math.floor(performance.now() * MS_TO_SEED)) >>> 0;
}

/**
 * Formats seconds as m:ss.
 *
 * @param seconds - Seconds to show.
 * @returns For example "2:05".
 */
function clockText(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(whole / SECONDS_PER_MINUTE))}:${String(whole % SECONDS_PER_MINUTE).padStart(2, '0')}`;
}

/**
 * Creates a styled fixed-position element that ignores the pointer.
 *
 * @param parent - Where to put it.
 * @param css - Inline style text.
 * @returns The new element.
 */
function overlay(parent: HTMLElement, css: string): HTMLDivElement {
  const element = document.createElement('div');
  element.style.cssText = `position:fixed;pointer-events:none;${css}`;
  parent.appendChild(element);
  return element;
}

/**
 * Development playground: the real simulation, renderer, input and loop wired together on one
 * page, with a plain-text readout instead of the real HUD (that comes with the React shell).
 * Open it at `/?play` while running the dev server.
 */
export class Playground {
  private readonly readout: HTMLDivElement;
  private readonly banner: HTMLDivElement;
  private readonly ring: HTMLDivElement;
  private readonly knob: HTMLDivElement;
  private readonly input: InputController;
  private readonly loop: GameLoop;
  private sim: Sim = createSim({ seed: freshSeed() });
  private kills = 0;
  private frame = 0;

  /**
   * Builds the page. Use `Playground.start`, which creates the renderer first.
   *
   * @param root - The page's root element.
   * @param canvas - The canvas the renderer draws into.
   * @param renderer - The ready renderer.
   */
  private constructor(
    private readonly root: HTMLElement,
    canvas: HTMLCanvasElement,
    private readonly renderer: GameRenderer,
  ) {
    this.readout = overlay(
      root,
      'left:12px;top:12px;color:#EEF1FF;font:700 16px Nunito,system-ui,sans-serif;text-shadow:0 2px 4px rgba(0,0,0,.8);white-space:pre;',
    );
    this.banner = overlay(
      root,
      'inset:0;display:none;place-items:center;text-align:center;color:#fff;background:rgba(6,8,24,.7);font:800 28px Nunito,system-ui,sans-serif;white-space:pre-line;',
    );
    this.ring = overlay(
      root,
      'display:none;width:112px;height:112px;margin:-56px 0 0 -56px;border:2px solid rgba(255,255,255,.4);border-radius:50%;background:rgba(255,255,255,.08);',
    );
    this.knob = overlay(
      root,
      'display:none;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(255,255,255,.75);',
    );
    this.input = new InputController(canvas);
    this.loop = new GameLoop({
      update: () => {
        this.update();
      },
      render: (alpha, seconds) => {
        this.render(alpha, seconds);
      },
    });
    this.banner.onclick = () => {
      this.restart();
    };
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.onKey);
    this.resize();
    this.loop.start();
  }

  /**
   * Creates the renderer and starts the playground.
   *
   * @param root - The page's root element.
   * @returns The running playground.
   * @throws {Error} When WebGL is unavailable.
   */
  public static async start(root: HTMLElement): Promise<Playground> {
    root.replaceChildren();
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;touch-action:none;';
    root.appendChild(canvas);
    // The renderer's context callbacks need the playground, which needs the renderer.
    const ref: { current?: Playground } = {};
    const renderer = await GameRenderer.create(canvas, {
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onContextLost: () => {
        ref.current?.loop.pause();
      },
      onContextRestored: () => {
        ref.current?.loop.resume();
      },
    });
    ref.current = new Playground(root, canvas, renderer);
    return ref.current;
  }

  /** Stops the loop and frees everything the playground created. */
  public dispose(): void {
    this.loop.stop();
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKey);
    this.input.dispose();
    this.renderer.dispose();
    this.root.replaceChildren();
  }

  /** Fits the renderer to the window. */
  private readonly resize = (): void => {
    this.renderer.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio);
  };

  /** Starts a new run with a new seed. */
  private restart(): void {
    this.sim = createSim({ seed: freshSeed() });
    this.kills = 0;
    this.banner.style.display = 'none';
    this.loop.resume();
  }

  /**
   * Keyboard shortcuts: R restarts, P or Escape pauses.
   *
   * @param event - The key event.
   */
  private readonly onKey = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase();
    if (key === 'r') {
      this.restart();
    } else if ((key === 'p' || key === 'escape') && this.sim.world.outcome === 'running') {
      if (this.loop.isPaused) {
        this.loop.resume();
      } else {
        this.loop.pause();
      }
    }
  };

  /** One fixed tick: read input, step the sim, hand events to the effects. */
  private update(): void {
    const intent = this.input.intent();
    const commands: SimCommand[] = [
      { type: 'setIntent', playerIndex: 0, x: intent.x, y: intent.y },
    ];
    const events = step(this.sim, commands);
    this.renderer.handleEvents(events);
    for (const event of events) {
      this.kills += event.type === 'enemyKilled' ? 1 : 0;
    }
    if (this.sim.world.outcome !== 'running') {
      this.showEnd(this.sim.world.outcome === 'won');
    }
  }

  /**
   * Shows the end-of-run banner.
   *
   * @param won - True when the sprint was survived.
   */
  private showEnd(won: boolean): void {
    this.banner.textContent = `${won ? 'SPRINT SURVIVED!' : 'SPRINT FAILED'}\n${String(this.kills)} tasks closed\n\nPress R to restart`;
    this.banner.style.display = 'grid';
    this.banner.style.pointerEvents = 'auto';
  }

  /**
   * Draws a frame and refreshes the text readout and the joystick overlay.
   *
   * @param alpha - Position between the last two ticks.
   * @param frameSeconds - Real time since the last frame.
   */
  private render(alpha: number, frameSeconds: number): void {
    this.renderer.render(this.sim.world, alpha, frameSeconds);
    this.frame++;
    if (this.frame % READOUT_EVERY_FRAMES === 0) {
      this.updateReadout();
    }
    const stick = this.input.joystick();
    this.ring.style.display = this.knob.style.display = stick.active ? 'block' : 'none';
    this.ring.style.left = `${String(stick.originX)}px`;
    this.ring.style.top = `${String(stick.originY)}px`;
    this.knob.style.left = `${String(stick.originX + stick.dx)}px`;
    this.knob.style.top = `${String(stick.originY + stick.dy)}px`;
  }

  /** Refreshes the plain-text readout in the corner. */
  private updateReadout(): void {
    const { world } = this.sim;
    const hp = Math.max(0, Math.round(world.players[0]?.hp ?? 0));
    this.readout.textContent =
      `${clockText(RUN_SECONDS - world.time)}   HP ${String(hp)}   LV ${String(world.level)}   ` +
      `tasks closed ${String(this.kills)}\nenemies ${String(world.enemies.count)}   ` +
      `${this.loop.isPaused ? 'PAUSED   ' : ''}WASD / arrows / drag to move, R restarts, P pauses`;
  }
}
