// Momentary interface state only (D-07). No health number is read from here: screens read the store.
import { create } from 'zustand';

export type SourceId = 'healthconnect' | 'demo' | null;
export type SyncState = 'idle' | 'syncing' | 'offline' | 'error';

interface Ui {
  ready: boolean; // database open and settings loaded
  onboarded: boolean;
  source: SourceId;
  theme: 'dark' | 'light';
  quiet: boolean;
  haptics: boolean;
  heartSwitch: boolean;
  sync: SyncState;
  lastSync: number | null;
  version: number; // raised after every commit; queries run again (ST-11)
  date: string | null; // the day shown on Today, null = today
  progress: { done: number; total: number; label: string } | null;
  set: (p: Partial<Omit<Ui, 'set' | 'bump'>>) => void;
  bump: () => void;
}

export const useUi = create<Ui>((set) => ({
  ready: false, onboarded: false, source: null, theme: 'dark', quiet: false, haptics: true, heartSwitch: false,
  sync: 'idle', lastSync: null, version: 0, date: null, progress: null,
  set: (p) => set(p),
  bump: () => set((s) => ({ version: s.version + 1 })),
}));
