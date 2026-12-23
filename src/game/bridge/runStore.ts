import { create } from 'zustand';
import type { RunStatus, Snapshot, Summary } from './types';

/** What the UI can read about the current run. */
export interface RunView {
  readonly status: RunStatus;
  readonly snapshot: Snapshot | undefined;
  readonly summary: Summary | undefined;
  /** Human-readable reason when `status` is `error`. */
  readonly error: string | undefined;
}

/** The store's contents plus the actions only the bridge may call. */
interface RunState extends RunView {
  begin: () => void;
  markRunning: () => void;
  setSnapshot: (snapshot: Snapshot) => void;
  finish: (summary: Summary) => void;
  fail: (message: string) => void;
  reset: () => void;
}

const EMPTY: RunView = {
  status: 'idle',
  snapshot: undefined,
  summary: undefined,
  error: undefined,
};

/**
 * Run state for the UI. Only `engineClient` writes to it (the actions are not exported from the
 * bridge's public API); components read it through `useRun`.
 */
export const useRunStore = create<RunState>()((set) => ({
  ...EMPTY,
  begin: () => {
    set({ ...EMPTY, status: 'loading' });
  },
  markRunning: () => {
    set((state) => (state.status === 'loading' ? { status: 'running' } : state));
  },
  setSnapshot: (snapshot) => {
    set({ snapshot });
  },
  finish: (summary) => {
    set({ status: 'ended', summary });
  },
  fail: (message) => {
    set({ status: 'error', error: message });
  },
  reset: () => {
    set({ ...EMPTY });
  },
}));

/**
 * Reads part of the run state in a component. Re-renders only when the selected value changes.
 *
 * @param selector - Picks what the component needs.
 * @returns The selected value.
 */
export function useRun<T>(selector: (view: RunView) => T): T {
  return useRunStore(selector);
}
