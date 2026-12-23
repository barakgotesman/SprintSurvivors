import { ENEMY_IDS, PASSIVE_IDS } from '@/game/content';
import { describe, expect, it } from 'vitest';
import { chooseBakeSettings, partKey } from './atlas';
import { RIGS } from './rigs';

describe('partKey', () => {
  it('is unique per character part', () => {
    expect(partKey('junior', 'head')).not.toBe(partKey('junior', 'torso'));
    expect(partKey('junior', 'head')).not.toBe(partKey('pm', 'head'));
  });
});

describe('RIGS', () => {
  it('has a puppet for the player and for every teammate', () => {
    expect(Object.keys(RIGS).sort()).toEqual(['player', ...ENEMY_IDS].sort());
  });

  it('gives every part a real size and a unique key inside its rig', () => {
    for (const rig of Object.values(RIGS)) {
      const keys = rig.parts.map((part) => part.key);
      expect(new Set(keys).size, rig.key).toBe(keys.length);
      for (const part of rig.parts) {
        expect(part.w, `${rig.key}.${part.key}`).toBeGreaterThan(0);
        expect(part.h, `${rig.key}.${part.key}`).toBeGreaterThan(0);
      }
    }
  });

  it('keeps every rig within the number of sprites the layer allows per character', () => {
    for (const rig of Object.values(RIGS)) {
      expect(rig.parts.length, rig.key).toBeLessThanOrEqual(rig.key === 'player' ? 24 : 8);
    }
  });

  it('shows a visible upgrade for every passive the player can take', () => {
    const shown = new Set(RIGS.player?.parts.flatMap((p) => (p.gear ? [p.gear.id] : [])));
    for (const id of PASSIVE_IDS) {
      expect(shown.has(id), id).toBe(true);
    }
  });

  it('gives walking characters two legs that swing against each other', () => {
    for (const rig of Object.values(RIGS)) {
      const left = rig.parts.find((p) => p.key === 'legL');
      const right = rig.parts.find((p) => p.key === 'legR');
      expect(left?.phase, rig.key).toBe(0);
      expect(right?.phase, rig.key).toBe(1);
    }
  });
});

describe('chooseBakeSettings', () => {
  it('paints at a phone-friendly size on a phone', () => {
    const settings = chooseBakeSettings(39, 2, 8192, true);
    expect(settings.bakeScale).toBeLessThanOrEqual(3);
    expect(settings.atlasSize).toBe(2048);
  });

  it('paints sharper on a dense desktop screen', () => {
    const retina = chooseBakeSettings(56, 2, 8192, false);
    const plain = chooseBakeSettings(56, 1, 8192, false);
    expect(retina.bakeScale).toBeGreaterThan(plain.bakeScale);
    expect(retina.atlasSize).toBe(4096);
  });

  it('never paints bigger than the GPU can hold', () => {
    const settings = chooseBakeSettings(56, 2, 2048, false);
    expect(settings.atlasSize).toBe(2048);
    expect(settings.bakeScale).toBeLessThanOrEqual(3);
  });
});
