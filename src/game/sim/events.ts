import type { EnemyId, PickupKindId } from '@/game/content';

/** Things that happened during a tick. Adapters (audio, VFX, the UI bridge) react to these. */
export type SimEvent =
  | {
      readonly type: 'enemyKilled';
      readonly enemy: EnemyId;
      readonly x: number;
      readonly y: number;
    }
  | { readonly type: 'playerHit'; readonly player: number; readonly damage: number }
  | { readonly type: 'playerDown'; readonly player: number }
  | {
      readonly type: 'pickupCollected';
      readonly player: number;
      readonly kind: PickupKindId;
      readonly value: number;
    }
  | { readonly type: 'levelUp'; readonly level: number }
  | { readonly type: 'upgradeChosen'; readonly player: number; readonly id: string }
  | { readonly type: 'shockwave'; readonly x: number; readonly y: number; readonly radius: number }
  | {
      readonly type: 'zoneStrike';
      readonly x: number;
      readonly y: number;
      readonly radius: number;
    }
  | { readonly type: 'surge'; readonly index: number }
  /** A new stage began; `stage` is zero-based. */
  | { readonly type: 'stageStarted'; readonly stage: number }
  /** The stage boss walked in. */
  | {
      readonly type: 'bossSpawned';
      readonly enemy: EnemyId;
      readonly x: number;
      readonly y: number;
    }
  /** The stage boss was closed. */
  | { readonly type: 'stageCleared'; readonly stage: number }
  | { readonly type: 'runEnded'; readonly result: 'won' | 'lost'; readonly time: number };
