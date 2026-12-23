import {
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoColorSpace,
  RepeatWrapping,
  ShaderMaterial,
} from 'three';

/**
 * A unit quad centred on the origin, drawn as two triangles.
 *
 * @returns The quad geometry.
 */
function createQuad(): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3),
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return geometry;
}

/** Vertex shader that stretches a unit quad over the camera's view and reports world position. */
const FLOOR_VERTEX = /* glsl */ `
uniform vec2 uCenter;
uniform vec2 uView;
varying vec2 vWorld;
void main() {
  vec2 p = position.xy * uView + uCenter;
  vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p.x, 0.0, p.y, 1.0);
}
`;

/** Samples the repeating carpet by world position, so it scrolls with the camera for free. */
const FLOOR_FRAGMENT = /* glsl */ `
uniform sampler2D map;
uniform float uTile;
uniform float uArena;
uniform vec3 uTint;
uniform vec3 uAccent;
varying vec2 vWorld;
void main() {
  vec3 color = texture2D(map, vWorld / uTile).rgb * uTint;
  // Distance to the nearest wall line of the square room (zero on the wall, positive outside).
  float over = max(abs(vWorld.x), abs(vWorld.y)) - uArena;
  if (over > 0.0) {
    // Beyond the wall: a dark, slightly striped void that fades to black.
    float stripe = 0.5 + 0.5 * sin((vWorld.x + vWorld.y) * 1.6);
    color = mix(vec3(0.15, 0.16, 0.32), vec3(0.03, 0.035, 0.09), clamp(over / 2.5, 0.0, 1.0));
    color += stripe * 0.015;
  }
  // A glowing baseboard line right on the wall.
  float glowLine = smoothstep(0.45, 0.0, abs(over));
  color = mix(color, uAccent, glowLine * 0.85);
  gl_FragColor = vec4(color, 1.0);
}
`;

/**
 * The carpet: one quad that always covers the view and samples a repeating texture by world
 * position (one draw call, no tiles to manage).
 */
export class FloorLayer {
  public readonly mesh: Mesh;
  private readonly material: ShaderMaterial;
  private readonly texture: CanvasTexture;

  /**
   * Creates the floor.
   *
   * @param canvas - The carpet texture canvas.
   * @param worldSize - World units covered by one repeat of the texture.
   */
  public constructor(canvas: HTMLCanvasElement, worldSize: number) {
    this.texture = new CanvasTexture(canvas);
    this.texture.wrapS = RepeatWrapping;
    this.texture.wrapT = RepeatWrapping;
    this.texture.flipY = false;
    this.texture.generateMipmaps = true;
    this.texture.minFilter = LinearMipmapLinearFilter;
    this.texture.magFilter = LinearFilter;
    this.texture.colorSpace = NoColorSpace;
    this.texture.needsUpdate = true;
    this.material = new ShaderMaterial({
      uniforms: {
        map: { value: this.texture },
        uTile: { value: worldSize },
        uArena: { value: 1000 },
        uTint: { value: [1, 1, 1] },
        uAccent: { value: [0.45, 0.85, 1] },
        uCenter: { value: [0, 0] },
        uView: { value: [1, 1] },
      },
      vertexShader: FLOOR_VERTEX,
      fragmentShader: FLOOR_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      side: DoubleSide,
    });
    this.mesh = new Mesh(createQuad(), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 0;
  }

  /**
   * Moves the floor quad to cover the camera's view.
   *
   * @param x - View centre x.
   * @param z - View centre z.
   * @param width - View width in world units.
   * @param height - View height in world units.
   */
  public update(x: number, z: number, width: number, height: number): void {
    const uniforms = this.material.uniforms as Record<string, { value: number[] }>;
    const center = uniforms.uCenter;
    const view = uniforms.uView;
    if (center && view) {
      center.value = [x, z];
      // A small margin hides any sub-pixel gap at the screen edge.
      view.value = [width + 2, height + 2];
    }
  }

  /**
   * Sets the look of the current stage's room.
   *
   * @param half - Half the room's side length in world units.
   * @param tint - Multiplier on the carpet colour, per channel.
   * @param accent - Colour of the glowing wall line.
   */
  public setRoom(
    half: number,
    tint: readonly [number, number, number],
    accent: readonly [number, number, number],
  ): void {
    const uniforms = this.material.uniforms as Record<string, { value: number | number[] }>;
    const arena = uniforms.uArena;
    const tinted = uniforms.uTint;
    const edge = uniforms.uAccent;
    if (arena && tinted && edge) {
      arena.value = half;
      tinted.value = [...tint];
      edge.value = [...accent];
    }
  }

  /** Frees the texture and material. */
  public dispose(): void {
    this.texture.dispose();
    this.material.dispose();
    this.mesh.geometry.dispose();
  }
}

/** Vertex shader for the screen-covering vignette. */
const VIGNETTE_VERTEX = /* glsl */ `
uniform vec2 uCenter;
uniform vec2 uView;
varying vec2 vPos;
void main() {
  vPos = position.xy * 2.0;
  vec2 p = position.xy * uView + uCenter;
  gl_Position = projectionMatrix * viewMatrix * vec4(p.x, 0.0, p.y, 1.0);
}
`;

/** Darkens the edges so the room falls into shadow; tints them red briefly when the player is hit. */
const VIGNETTE_FRAGMENT = /* glsl */ `
uniform float uHurt;
varying vec2 vPos;
void main() {
  float d = length(vPos);
  float edge = smoothstep(0.45, 1.35, d);
  float dark = edge * 0.62;
  float hurt = edge * uHurt;
  vec3 color = vec3(0.024, 0.027, 0.11) * dark + vec3(1.0, 0.16, 0.24) * hurt * 0.55;
  float alpha = max(dark, hurt * 0.55);
  gl_FragColor = vec4(color, alpha);
}
`;

/** Soft dark vignette over the whole view, plus the red hurt flash. */
export class VignetteLayer {
  public readonly mesh: Mesh;
  private readonly material: ShaderMaterial;

  /**
   * Creates the vignette.
   *
   * @param renderOrder - Draw order; it sits above the world and below the HUD sprites.
   */
  public constructor(renderOrder: number) {
    this.material = new ShaderMaterial({
      uniforms: { uCenter: { value: [0, 0] }, uView: { value: [1, 1] }, uHurt: { value: 0 } },
      vertexShader: VIGNETTE_VERTEX,
      fragmentShader: VIGNETTE_FRAGMENT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: DoubleSide,
    });
    this.mesh = new Mesh(createQuad(), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = renderOrder;
  }

  /**
   * Fits the vignette to the camera view and sets the hurt flash.
   *
   * @param x - View centre x.
   * @param z - View centre z.
   * @param width - View width in world units.
   * @param height - View height in world units.
   * @param hurt - Red flash strength, 0 to 1.
   */
  public update(x: number, z: number, width: number, height: number, hurt: number): void {
    const uniforms = this.material.uniforms as Record<string, { value: number | number[] }>;
    const center = uniforms.uCenter;
    const view = uniforms.uView;
    const flash = uniforms.uHurt;
    if (center && view && flash) {
      center.value = [x, z];
      view.value = [width, height];
      flash.value = hurt;
    }
  }

  /** Frees the material. */
  public dispose(): void {
    this.material.dispose();
    this.mesh.geometry.dispose();
  }
}
