import { create } from 'zustand';

/** Player preferences. They are saved through `storage/` in the meta-progression phase. */
interface SettingsState {
  /** Turns off motion-heavy effects such as the red hurt flash. */
  readonly reducedMotion: boolean;
  setReducedMotion: (value: boolean) => void;
}

/**
 * Reads the system's "reduce motion" preference, so the first run respects it without the player
 * having to find a setting.
 *
 * @returns True when the player's system asks for less motion.
 */
function systemPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Settings the player can change. */
export const useSettingsStore = create<SettingsState>()((set) => ({
  reducedMotion: systemPrefersReducedMotion(),
  setReducedMotion: (value) => {
    set({ reducedMotion: value });
  },
}));
