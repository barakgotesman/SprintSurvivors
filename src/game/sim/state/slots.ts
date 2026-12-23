/**
 * Hands out and recycles slot indices for a struct-of-arrays pool.
 *
 * Free slots are reused last-in-first-out and new slots are taken in ascending order, so the same
 * sequence of allocations and releases always yields the same indices (determinism).
 */
export class SlotAllocator {
  /** 1 where a slot is in use. Systems loop `0..highWater` and skip zeros. */
  public readonly alive: Uint8Array;
  /** Number of slots in use. */
  public count = 0;
  /** One past the highest slot ever handed out; iteration stops here instead of at capacity. */
  public highWater = 0;
  private readonly freeSlots: Int32Array;
  private freeCount = 0;

  /**
   * Creates an allocator.
   *
   * @param capacity - Maximum number of slots; fixed for the life of the pool.
   */
  public constructor(public readonly capacity: number) {
    this.alive = new Uint8Array(capacity);
    this.freeSlots = new Int32Array(capacity);
  }

  /**
   * Takes a slot.
   *
   * @returns The slot index, or -1 when the pool is full (callers skip the spawn).
   */
  public alloc(): number {
    let slot = -1;
    if (this.freeCount > 0) {
      this.freeCount--;
      slot = this.freeSlots[this.freeCount] ?? -1;
    } else if (this.highWater < this.capacity) {
      slot = this.highWater;
      this.highWater++;
    }
    if (slot >= 0) {
      this.alive[slot] = 1;
      this.count++;
    }
    return slot;
  }

  /**
   * Returns a slot to the pool. Releasing a free slot is a no-op.
   *
   * @param slot - The slot index to release.
   */
  public release(slot: number): void {
    if (this.alive[slot] === 0) {
      return;
    }
    this.alive[slot] = 0;
    this.freeSlots[this.freeCount] = slot;
    this.freeCount++;
    this.count--;
  }
}
