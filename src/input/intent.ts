import { KeyboardState } from './keyboard';
import { joystickVector } from './touch';
import type { Vec2 } from './touch';

/** Drag distance, in pixels, at which the on-screen joystick is at full strength. */
const JOYSTICK_RADIUS = 56;
/** Fraction of the joystick radius that is ignored, so a resting thumb does not move the player. */
const DEAD_ZONE = 0.12;

/** Where the on-screen joystick is, for drawing it. */
export interface JoystickView {
  readonly active: boolean;
  /** Where the thumb first landed, in CSS pixels relative to the element. */
  readonly originX: number;
  readonly originY: number;
  /** Knob offset from the origin, in pixels (already limited to the radius). */
  readonly dx: number;
  readonly dy: number;
  readonly radius: number;
}

/**
 * Turns raw devices (keyboard, touch, mouse drag) into one normalized movement direction. Nothing
 * outside `input/` needs to know about keys or pointers.
 */
export class InputController {
  private readonly keyboard: KeyboardState;
  private readonly scratch: Vec2 = { x: 0, y: 0 };
  private readonly intentValue: Vec2 = { x: 0, y: 0 };
  private pointerId = -1;
  private originX = 0;
  private originY = 0;
  private dragX = 0;
  private dragY = 0;

  /**
   * Starts listening for keys and for drags on the given element.
   *
   * @param element - The element that receives touch and mouse drags (the game canvas).
   */
  public constructor(private readonly element: HTMLElement) {
    this.keyboard = new KeyboardState(window);
    element.addEventListener('pointerdown', this.onPointerDown);
    element.addEventListener('pointermove', this.onPointerMove);
    element.addEventListener('pointerup', this.onPointerEnd);
    element.addEventListener('pointercancel', this.onPointerEnd);
  }

  /**
   * The current movement direction, combining keyboard and drag. The returned object is reused:
   * read it before the next call.
   *
   * @returns A vector of length at most 1.
   */
  public intent(): Vec2 {
    this.keyboard.vector(this.intentValue);
    if (this.pointerId >= 0) {
      joystickVector(this.dragX, this.dragY, JOYSTICK_RADIUS, DEAD_ZONE, this.scratch);
      this.intentValue.x += this.scratch.x;
      this.intentValue.y += this.scratch.y;
      const length = Math.hypot(this.intentValue.x, this.intentValue.y);
      if (length > 1) {
        this.intentValue.x /= length;
        this.intentValue.y /= length;
      }
    }
    return this.intentValue;
  }

  /**
   * Whether a key is held (used for restart and pause shortcuts).
   *
   * @param key - Lowercase key name.
   * @returns True while it is held.
   */
  public isKeyDown(key: string): boolean {
    return this.keyboard.isDown(key);
  }

  /**
   * Where to draw the on-screen joystick.
   *
   * @returns The joystick's position and state.
   */
  public joystick(): JoystickView {
    return {
      active: this.pointerId >= 0,
      originX: this.originX,
      originY: this.originY,
      dx: this.dragX,
      dy: this.dragY,
      radius: JOYSTICK_RADIUS,
    };
  }

  /** Stops listening and clears state. */
  public dispose(): void {
    this.keyboard.dispose();
    this.element.removeEventListener('pointerdown', this.onPointerDown);
    this.element.removeEventListener('pointermove', this.onPointerMove);
    this.element.removeEventListener('pointerup', this.onPointerEnd);
    this.element.removeEventListener('pointercancel', this.onPointerEnd);
  }

  /**
   * A finger or mouse button went down: the joystick appears right there.
   *
   * @param event - The pointer event.
   */
  private readonly onPointerDown = (event: PointerEvent): void => {
    if (this.pointerId >= 0) {
      return;
    }
    const rect = this.element.getBoundingClientRect();
    this.pointerId = event.pointerId;
    this.originX = event.clientX - rect.left;
    this.originY = event.clientY - rect.top;
    this.dragX = 0;
    this.dragY = 0;
    this.element.setPointerCapture(event.pointerId);
  };

  /**
   * The finger moved: update how far it is from where it landed, limited to the joystick radius.
   *
   * @param event - The pointer event.
   */
  private readonly onPointerMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) {
      return;
    }
    const rect = this.element.getBoundingClientRect();
    const dx = event.clientX - rect.left - this.originX;
    const dy = event.clientY - rect.top - this.originY;
    const distance = Math.hypot(dx, dy);
    const scale = distance > JOYSTICK_RADIUS ? JOYSTICK_RADIUS / distance : 1;
    this.dragX = dx * scale;
    this.dragY = dy * scale;
  };

  /**
   * The finger lifted: the joystick disappears and the player stops.
   *
   * @param event - The pointer event.
   */
  private readonly onPointerEnd = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) {
      return;
    }
    this.pointerId = -1;
    this.dragX = 0;
    this.dragY = 0;
  };
}
