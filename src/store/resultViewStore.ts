import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { safeStorage } from './safeStorage';
import type { ResultView } from './types';

interface ResultViewState {
  view: ResultView;
  setView: (view: ResultView) => void;
}

export const useResultViewStore = create<ResultViewState>()(
  persist(
    (set) => ({
      view: 'json',
      setView: (view) => set({ view }),
    }),
    { name: 'metaquery-result-view', storage: safeStorage() },
  ),
);
