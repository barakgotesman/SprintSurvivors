/** FNV-1a offset basis: the starting value of every hash. */
export const HASH_START = 0x811c9dc5;
/** FNV-1a prime. */
const FNV_PRIME = 0x01000193;
const BYTE_MASK = 0xff;
const BITS_PER_BYTE = 8;
const BYTES_PER_WORD = 4;

/** Shared scratch views so a float's exact bits can be read without allocating. */
const scratchFloat = new Float32Array(1);
const scratchBits = new Uint32Array(scratchFloat.buffer);

/**
 * Folds one unsigned 32-bit word into a running FNV-1a hash.
 *
 * @param hash - The running hash.
 * @param word - The value to fold in (coerced to unsigned 32-bit).
 * @returns The new hash.
 */
export function hashWord(hash: number, word: number): number {
  let h = hash;
  const w = word >>> 0;
  for (let i = 0; i < BYTES_PER_WORD; i++) {
    h = Math.imul(h ^ ((w >>> (i * BITS_PER_BYTE)) & BYTE_MASK), FNV_PRIME) >>> 0;
  }
  return h;
}

/**
 * Folds a float's exact 32-bit pattern into a hash, so any drift in the simulation shows up.
 *
 * @param hash - The running hash.
 * @param value - The float to fold in.
 * @returns The new hash.
 */
export function hashFloat(hash: number, value: number): number {
  scratchFloat[0] = value;
  return hashWord(hash, scratchBits[0] ?? 0);
}

/**
 * Folds the first `count` floats of an array into a hash.
 *
 * @param hash - The running hash.
 * @param values - The array to read.
 * @param count - How many leading elements to include.
 * @returns The new hash.
 */
export function hashFloats(hash: number, values: Float32Array, count: number): number {
  let h = hash;
  for (let i = 0; i < count; i++) {
    h = hashFloat(h, values[i] ?? 0);
  }
  return h;
}
