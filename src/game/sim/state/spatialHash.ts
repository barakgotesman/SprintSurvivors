import { at } from '@/lib';
import type { EnemyPool } from './pools';

/** Large primes that scatter neighbouring cells across buckets. */
const PRIME_X = 73856093;
const PRIME_Y = 19349663;

/**
 * Uniform grid over enemy positions, so "who is near here?" costs a handful of lookups instead of
 * a scan over every enemy. Cells hash into a fixed number of buckets, so the world needs no bounds
 * and nothing is allocated after construction.
 *
 * Built with a counting sort: bucket contents are listed in ascending enemy slot order, which keeps
 * query results in a stable order (determinism).
 */
export class SpatialHash {
  private readonly cellSize: number;
  private readonly mask: number;
  /** Where each bucket's items start in `items`; one extra entry closes the last bucket. */
  private readonly bucketStart: Int32Array;
  private readonly cursor: Int32Array;
  private readonly items: Int32Array;
  private readonly bucketOfItem: Int32Array;
  /** Per-bucket "already visited by this query" markers, so a bucket shared by two cells is read once. */
  private readonly visited: Uint32Array;
  private queryId = 0;

  /**
   * Creates the grid.
   *
   * @param capacity - Maximum number of enemies it will index.
   * @param cellSize - Grid cell edge in world units; about twice the biggest body works well.
   * @param buckets - Number of hash buckets; must be a power of two.
   */
  public constructor(capacity: number, cellSize: number, buckets: number) {
    this.cellSize = cellSize;
    this.mask = buckets - 1;
    this.bucketStart = new Int32Array(buckets + 1);
    this.cursor = new Int32Array(buckets);
    this.items = new Int32Array(capacity);
    this.bucketOfItem = new Int32Array(capacity);
    this.visited = new Uint32Array(buckets);
  }

  /**
   * Re-indexes every living enemy. Call after enemies have moved.
   *
   * @param enemies - The pool to index.
   */
  public rebuild(enemies: EnemyPool): void {
    this.bucketStart.fill(0);
    for (let i = 0; i < enemies.highWater; i++) {
      if (enemies.alive[i] === 0) {
        continue;
      }
      const bucket = this.bucketAt(at(enemies.x, i), at(enemies.y, i));
      this.bucketOfItem[i] = bucket;
      this.bucketStart[bucket + 1] = at(this.bucketStart, bucket + 1) + 1;
    }
    for (let b = 0; b < this.cursor.length; b++) {
      this.bucketStart[b + 1] = at(this.bucketStart, b + 1) + at(this.bucketStart, b);
      this.cursor[b] = at(this.bucketStart, b);
    }
    for (let i = 0; i < enemies.highWater; i++) {
      if (enemies.alive[i] === 0) {
        continue;
      }
      const bucket = at(this.bucketOfItem, i);
      const position = at(this.cursor, bucket);
      this.items[position] = i;
      this.cursor[bucket] = position + 1;
    }
  }

  /**
   * Collects enemies in every cell the circle touches. Candidates can lie slightly outside the
   * circle; callers do the exact distance test.
   *
   * @param x - Circle centre x.
   * @param y - Circle centre y.
   * @param radius - Circle radius.
   * @param out - Buffer that receives enemy slots; the query stops when it is full.
   * @returns How many slots were written.
   */
  public query(x: number, y: number, radius: number, out: Int32Array): number {
    this.queryId = (this.queryId + 1) >>> 0;
    const minX = Math.floor((x - radius) / this.cellSize);
    const maxX = Math.floor((x + radius) / this.cellSize);
    const minY = Math.floor((y - radius) / this.cellSize);
    const maxY = Math.floor((y + radius) / this.cellSize);
    let written = 0;
    for (let cx = minX; cx <= maxX; cx++) {
      for (let cy = minY; cy <= maxY; cy++) {
        const bucket = ((Math.imul(cx, PRIME_X) ^ Math.imul(cy, PRIME_Y)) & this.mask) >>> 0;
        if (this.visited[bucket] === this.queryId) {
          continue;
        }
        this.visited[bucket] = this.queryId;
        const end = at(this.bucketStart, bucket + 1);
        for (let k = at(this.bucketStart, bucket); k < end && written < out.length; k++) {
          out[written] = at(this.items, k);
          written++;
        }
      }
    }
    return written;
  }

  /**
   * Maps a world position to its bucket.
   *
   * @param x - World x.
   * @param y - World y.
   * @returns The bucket index.
   */
  private bucketAt(x: number, y: number): number {
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    return ((Math.imul(cx, PRIME_X) ^ Math.imul(cy, PRIME_Y)) & this.mask) >>> 0;
  }
}
