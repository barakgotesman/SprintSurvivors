import {
  CanvasTexture,
  CustomBlending,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  NoColorSpace,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
} from 'three';
import type { Frame } from '../sprites';

/**
 * Vertex shader. Every sprite is a flat quad lying on the floor plane (x right, z down the screen)
 * that is placed, sized and rotated from per-instance data, so thousands of sprites cost one draw.
 */
const VERTEX = /* glsl */ `
attribute vec2 aCenter;
attribute vec2 aSize;
attribute vec4 aUv;
attribute vec3 aParams;
varying vec2 vUv;
varying float vFlash;
varying float vAlpha;
void main() {
  float c = cos(aParams.x);
  float s = sin(aParams.x);
  vec2 local = position.xy * aSize;
  vec2 rotated = vec2(local.x * c - local.y * s, local.x * s + local.y * c);
  gl_Position = projectionMatrix * viewMatrix * vec4(aCenter.x + rotated.x, 0.0, aCenter.y + rotated.y, 1.0);
  vUv = mix(aUv.xy, aUv.zw, position.xy + 0.5);
  vFlash = aParams.y;
  vAlpha = aParams.z;
}
`;

/**
 * Fragment shader. The atlas is stored with premultiplied alpha, so a hit flash mixes the colour
 * towards the sprite's own alpha (white inside the silhouette) and fading just scales everything.
 */
const FRAGMENT = /* glsl */ `
uniform sampler2D map;
varying vec2 vUv;
varying float vFlash;
varying float vAlpha;
void main() {
  vec4 texel = texture2D(map, vUv);
  texel.rgb = mix(texel.rgb, vec3(texel.a), vFlash);
  gl_FragColor = texel * vAlpha;
}
`;

/** Floats per instance in each attribute. */
const CENTER_SIZE = 2;
const SIZE_SIZE = 2;
const UV_SIZE = 4;
const PARAMS_SIZE = 3;

/**
 * Makes the shared atlas texture: premultiplied, unflipped so (0, 0) is the top-left, and filtered
 * with plain bilinear. Mipmaps are off on purpose: sprites are baked within about 1.3x of their
 * on-screen size, and blending two mip levels at that ratio is what made everything look soft.
 *
 * @param canvas - The atlas canvas.
 * @returns A texture ready to share between every layer.
 */
export function createAtlasTexture(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.premultiplyAlpha = true;
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.colorSpace = NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * One draw call of sprites: the layer owns fixed-size instance buffers that are refilled every
 * frame. Call `begin`, `push` for each sprite, then `end`.
 */
export class SpriteLayer {
  public readonly mesh: Mesh;
  private readonly geometry: InstancedBufferGeometry;
  private readonly center: InstancedBufferAttribute;
  private readonly size: InstancedBufferAttribute;
  private readonly uv: InstancedBufferAttribute;
  private readonly params: InstancedBufferAttribute;
  private readonly material: ShaderMaterial;
  private count = 0;

  /**
   * Creates a layer.
   *
   * @param capacity - Maximum sprites drawn per frame; extra pushes are dropped.
   * @param texture - The shared atlas texture.
   * @param renderOrder - Layers draw in ascending order, back to front.
   */
  public constructor(
    public readonly capacity: number,
    texture: CanvasTexture,
    renderOrder: number,
  ) {
    this.geometry = new InstancedBufferGeometry();
    this.geometry.setAttribute(
      'position',
      new Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3),
    );
    this.geometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.center = this.addAttribute('aCenter', CENTER_SIZE);
    this.size = this.addAttribute('aSize', SIZE_SIZE);
    this.uv = this.addAttribute('aUv', UV_SIZE);
    this.params = this.addAttribute('aParams', PARAMS_SIZE);
    this.material = new ShaderMaterial({
      uniforms: { map: { value: texture } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      side: DoubleSide,
    });
    this.mesh = new Mesh(this.geometry, this.material);
    // Positions are computed in the shader, so the CPU-side bounds are meaningless.
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = renderOrder;
  }

  /** Starts a new frame: forget last frame's sprites. */
  public begin(): void {
    this.count = 0;
  }

  /**
   * Adds one sprite.
   *
   * @param frame - Which sprite from the atlas.
   * @param x - World x of its centre.
   * @param z - World z (sim y) of its centre.
   * @param scaleX - Horizontal stretch (1 = natural size).
   * @param scaleY - Vertical stretch.
   * @param rotation - Rotation in radians (clockwise on screen).
   * @param alpha - Opacity 0..1.
   * @param flash - 0..1 mix towards white for hit flashes.
   */
  public push(
    frame: Frame,
    x: number,
    z: number,
    scaleX = 1,
    scaleY = 1,
    rotation = 0,
    alpha = 1,
    flash = 0,
  ): void {
    if (this.count >= this.capacity) {
      return;
    }
    const i = this.count;
    this.count++;
    const c = this.center.array as Float32Array;
    const s = this.size.array as Float32Array;
    const u = this.uv.array as Float32Array;
    const p = this.params.array as Float32Array;
    c[i * CENTER_SIZE] = x;
    c[i * CENTER_SIZE + 1] = z;
    s[i * SIZE_SIZE] = frame.width * scaleX;
    s[i * SIZE_SIZE + 1] = frame.height * scaleY;
    u[i * UV_SIZE] = frame.u0;
    u[i * UV_SIZE + 1] = frame.v0;
    u[i * UV_SIZE + 2] = frame.u1;
    u[i * UV_SIZE + 3] = frame.v1;
    p[i * PARAMS_SIZE] = rotation;
    p[i * PARAMS_SIZE + 1] = flash;
    p[i * PARAMS_SIZE + 2] = alpha;
  }

  /** Finishes the frame: upload only the used part of each buffer and set how many to draw. */
  public end(): void {
    this.geometry.instanceCount = this.count;
    for (const attribute of [this.center, this.size, this.uv, this.params]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, this.count * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  }

  /** Frees the GPU buffers and material. */
  public dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }

  /**
   * Creates and registers one per-instance attribute.
   *
   * @param name - Attribute name used by the shader.
   * @param itemSize - Floats per instance.
   * @returns The new attribute.
   */
  private addAttribute(name: string, itemSize: number): InstancedBufferAttribute {
    const attribute = new InstancedBufferAttribute(
      new Float32Array(this.capacity * itemSize),
      itemSize,
    );
    attribute.setUsage(DynamicDrawUsage);
    this.geometry.setAttribute(name, attribute);
    return attribute;
  }
}
