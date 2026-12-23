import type { EnemyId } from '@/game/content';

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
  | { readonly type: 'pickupCollected'; readonly player: number; readonly value: number }
  | { readonly type: 'levelUp'; readonly level: number }
  | { readonly type: 'surge'; readonly index: number }
  | { readonly type: 'runEnded'; readonly result: 'won' | 'lost'; readonly time: number };
