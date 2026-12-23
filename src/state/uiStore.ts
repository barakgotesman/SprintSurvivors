import { create } from 'zustand';

/** The screens of the app. */
export type Screen = 'menu' | 'run' | 'results';

/** Which screen is showing. Everything finer (open modal, hover) stays inside its component. */
interface UiState {
  readonly screen: Screen;
  go: (screen: Screen) => void;
}

/** Navigation state for the app shell. */
export const useUiStore = create<UiState>()((set) => ({
  screen: 'menu',
  go: (screen) => {
    set({ screen });
  },
}));
