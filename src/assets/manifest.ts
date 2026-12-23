/** Typed ids mapped to asset files. This is the only place that names asset files. */
export interface AssetManifest {
  /** Atlas and texture ids to file URLs (filled by the sprite bake in a later phase). */
  readonly textures: Readonly<Record<string, string>>;
  /** Audio sprite ids to file URLs (filled in the sound phase). */
  readonly audio: Readonly<Record<string, string>>;
}

/** The current manifest. Empty until the first atlas and audio sprite exist. */
export const manifest = {
  textures: {},
  audio: {},
} as const satisfies AssetManifest;
