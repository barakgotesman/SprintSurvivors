import { beforeEach, describe, expect, it } from 'vitest';
import { useSettingsStore } from './settingsStore';
import { useUiStore } from './uiStore';

describe('uiStore', () => {
  beforeEach(() => {
    useUiStore.getState().go('menu');
  });

  it('starts on the menu', () => {
    expect(useUiStore.getState().screen).toBe('menu');
  });

  it('goes to another screen', () => {
    useUiStore.getState().go('run');
    expect(useUiStore.getState().screen).toBe('run');
    useUiStore.getState().go('results');
    expect(useUiStore.getState().screen).toBe('results');
  });
});

describe('settingsStore', () => {
  it('reads the reduced-motion preference without a browser', () => {
    // Under Node there is no window, so the default must be the safe "motion on".
    expect(useSettingsStore.getState().reducedMotion).toBe(false);
  });

  it('changes reduced motion', () => {
    useSettingsStore.getState().setReducedMotion(true);
    expect(useSettingsStore.getState().reducedMotion).toBe(true);
    useSettingsStore.getState().setReducedMotion(false);
    expect(useSettingsStore.getState().reducedMotion).toBe(false);
  });
});
