import { PLAYER, TICK_DT } from '@/game/content';
import { describe, expect, it } from 'vitest';
import { makeCtx, makeSim } from '../testHelpers';
import { applyCommandsSystem } from './applyCommands';
import { movementSystem } from './movement';
import { recordPreviousSystem } from './recordPrevious';

describe('applyCommandsSystem', () => {
  it('sets the intent of the addressed player', () => {
    const { world } = makeSim({ playerCount: 2 });
    applyCommandsSystem(world, makeCtx([{ type: 'setIntent', playerIndex: 1, x: 0.5, y: -0.25 }]));
    expect(world.players[1]?.intentX).toBe(0.5);
    expect(world.players[1]?.intentY).toBe(-0.25);
    expect(world.players[0]?.intentX).toBe(0);
  });

  it('caps diagonal intent at length 1', () => {
    const { world } = makeSim();
    applyCommandsSystem(world, makeCtx([{ type: 'setIntent', playerIndex: 0, x: 3, y: 4 }]));
    const player = world.players[0];
    expect(Math.hypot(player?.intentX ?? 0, player?.intentY ?? 0)).toBeCloseTo(1, 6);
  });

  it('ignores commands for players that do not exist', () => {
    const { world } = makeSim();
    expect(() => {
      applyCommandsSystem(world, makeCtx([{ type: 'setIntent', playerIndex: 5, x: 1, y: 0 }]));
    }).not.toThrow();
  });
});

describe('movementSystem', () => {
  it('moves a player by intent times speed times dt', () => {
    const { world } = makeSim();
    const player = world.players[0];
    if (!player) throw new Error('no player');
    player.intentX = 1;
    movementSystem(world, makeCtx());
    expect(player.x).toBeCloseTo(PLAYER.speed * TICK_DT, 6);
    expect(player.y).toBe(0);
  });

  it('does not move a downed player', () => {
    const { world } = makeSim();
    const player = world.players[0];
    if (!player) throw new Error('no player');
    player.intentX = 1;
    player.alive = false;
    movementSystem(world, makeCtx());
    expect(player.x).toBe(0);
  });
});

describe('recordPreviousSystem', () => {
  it('stores the position from before the tick', () => {
    const { world } = makeSim();
    const player = world.players[0];
    if (!player) throw new Error('no player');
    player.x = 3;
    recordPreviousSystem(world);
    player.x = 4;
    expect(player.prevX).toBe(3);
  });
});
