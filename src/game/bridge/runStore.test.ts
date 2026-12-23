import { beforeEach, describe, expect, it } from 'vitest';
import { useRunStore } from './runStore';
import type { Snapshot, Summary } from './types';

const snapshot: Snapshot = {
  time: 1,
  stage: 1,
  stageCount: 5,
  stageName: 'backlog',
  stageTimeLeft: 39,
  boss: undefined,
  hp: 90,
  maxHp: 100,
  level: 1,
  xp: 0,
  xpToNext: 5.2,
  kills: 2,
  enemies: 4,
  outcome: 'running',
  weapons: [{ id: 'laptop', level: 1 }],
  passives: [],
  choices: [],
  paused: false,
};

const summary: Summary = {
  result: 'won',
  time: 180,
  stagesCleared: 5,
  stageReached: 5,
  stageCount: 5,
  kills: 40,
  level: 5,
  seed: 9,
};

describe('run store', () => {
  beforeEach(() => {
    useRunStore.getState().reset();
  });

  it('starts idle with nothing in it', () => {
    const state = useRunStore.getState();
    expect(state.status).toBe('idle');
    expect(state.snapshot).toBeUndefined();
    expect(state.summary).toBeUndefined();
  });

  it('moves from loading to running to ended', () => {
    const store = useRunStore.getState();
    store.begin();
    expect(useRunStore.getState().status).toBe('loading');
    store.markRunning();
    expect(useRunStore.getState().status).toBe('running');
    store.setSnapshot(snapshot);
    expect(useRunStore.getState().snapshot).toEqual(snapshot);
    store.finish(summary);
    expect(useRunStore.getState().status).toBe('ended');
    expect(useRunStore.getState().summary).toEqual(summary);
  });

  it('only marks running from the loading state', () => {
    const store = useRunStore.getState();
    store.fail('boom');
    store.markRunning();
    expect(useRunStore.getState().status).toBe('error');
  });

  it('records an error message', () => {
    useRunStore.getState().fail('WebGL is unavailable');
    expect(useRunStore.getState().status).toBe('error');
    expect(useRunStore.getState().error).toBe('WebGL is unavailable');
  });

  it('clears the previous run when a new one begins', () => {
    const store = useRunStore.getState();
    store.setSnapshot(snapshot);
    store.finish(summary);
    store.begin();
    const state = useRunStore.getState();
    expect(state.snapshot).toBeUndefined();
    expect(state.summary).toBeUndefined();
    expect(state.status).toBe('loading');
  });
});
