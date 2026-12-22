import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { examples } from '../examples/catalog';
import { useQueryStore } from './queryStore';
import { safeStorage } from './safeStorage';
import type { HistoryEntry, SavedQuery, SourceKey } from './types';

export const historyLimit = 20;
const defaultSource: SourceKey = 'example:students-course';

interface LibraryData {
  active: SourceKey;
  /** Правки поверх исходных текстов. Ключ есть, только если текст отличается от исходного. */
  drafts: Partial<Record<SourceKey, string>>;
  saved: SavedQuery[];
  history: HistoryEntry[];
}

interface LibraryState extends LibraryData {
  open: (source: SourceKey) => void;
  openQuick: (text: string) => void;
  openFromHistory: (entry: HistoryEntry) => void;
  revert: (source: SourceKey) => void;
  saveCurrent: (name: string) => void;
  updateSaved: (id: string) => void;
  renameSaved: (id: string, name: string) => void;
  removeSaved: (id: string) => void;
  addRun: (run: Omit<HistoryEntry, 'id' | 'startedAt'>) => void;
  clearHistory: () => void;
}

const createId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const sameText = (a: string, b: string) =>
  a.replaceAll('\r\n', '\n') === b.replaceAll('\r\n', '\n');

/** Исходный текст источника или undefined, если источника больше нет. */
function originalText(source: SourceKey, saved: SavedQuery[]) {
  if (source === 'scratch') return '';
  const separator = source.indexOf(':');
  const kind = source.slice(0, separator);
  const value = source.slice(separator + 1);
  if (kind === 'quick') return value;
  const list: { id: string; query: string }[] = kind === 'saved' ? saved : examples;
  return list.find((item) => item.id === value)?.query;
}

function withDraft(state: LibraryData, source: SourceKey, text: string | undefined) {
  const drafts = { ...state.drafts };
  if (text === undefined || sameText(text, originalText(source, state.saved) ?? '')) {
    delete drafts[source];
  } else {
    drafts[source] = text;
  }
  return drafts;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const hasStrings = (value: unknown, keys: string[]) =>
  isRecord(value) && keys.every((key) => typeof value[key] === 'string');

/** Отбрасывает записи localStorage, которые повреждены или остались от старой версии. */
export function restoreLibrary(value: unknown): LibraryData {
  const stored = isRecord(value) ? value : {};
  const saved = Array.isArray(stored.saved)
    ? (stored.saved.filter((item) => hasStrings(item, ['id', 'name', 'query'])) as SavedQuery[])
    : [];
  const history = Array.isArray(stored.history)
    ? (stored.history.filter(
        (item) => hasStrings(item, ['id', 'query', 'summary']) && Number.isFinite(item.startedAt),
      ) as HistoryEntry[])
    : [];
  const exists = (source: string) => originalText(source as SourceKey, saved) !== undefined;
  const drafts = isRecord(stored.drafts)
    ? (Object.fromEntries(
        Object.entries(stored.drafts).filter(
          ([source, text]) => typeof text === 'string' && exists(source),
        ),
      ) as LibraryData['drafts'])
    : {};
  const active =
    typeof stored.active === 'string' && exists(stored.active)
      ? (stored.active as SourceKey)
      : defaultSource;
  return { active, drafts, saved, history: history.slice(0, historyLimit) };
}

export const useLibraryStore = create<LibraryState>()(
  persist(
    (set, get) => {
      const showInEditor = () => {
        const { active, drafts, saved } = get();
        useQueryStore.getState().setQuery(drafts[active] ?? originalText(active, saved) ?? '');
      };
      const currentText = () => useQueryStore.getState().query;

      return {
        ...restoreLibrary(null),

        open: (active) => {
          set({ active });
          showInEditor();
        },
        openQuick: (text) => {
          const example = examples.find((item) => sameText(item.query, text));
          const source: SourceKey = example ? `example:${example.id}` : `quick:${text}`;
          // Повторное нажатие той же кнопки возвращает исходный текст.
          if (get().active === source) get().revert(source);
          else get().open(source);
        },
        openFromHistory: ({ query }) => {
          set((state) => ({
            active: 'scratch',
            drafts: withDraft(state, 'scratch', query),
          }));
          showInEditor();
        },
        revert: (source) => {
          set((state) => ({ drafts: withDraft(state, source, undefined) }));
          if (get().active === source) showInEditor();
        },
        saveCurrent: (name) => {
          const item = { id: createId(), name: name.trim(), query: currentText() };
          set((state) => ({
            saved: [item, ...state.saved],
            // Правки перешли в новый запрос, исходный источник возвращается к своему тексту.
            drafts: withDraft(state, state.active, undefined),
            active: `saved:${item.id}`,
          }));
        },
        updateSaved: (id) =>
          set((state) => {
            const text = state.drafts[`saved:${id}`];
            if (text === undefined) return state;
            return {
              saved: state.saved.map((item) => (item.id === id ? { ...item, query: text } : item)),
              drafts: withDraft(state, `saved:${id}`, undefined),
            };
          }),
        renameSaved: (id, name) =>
          set((state) => ({
            saved: state.saved.map((item) =>
              item.id === id ? { ...item, name: name.trim() } : item,
            ),
          })),
        removeSaved: (id) =>
          set((state) => {
            const source: SourceKey = `saved:${id}`;
            const drafts = withDraft(state, source, undefined);
            const saved = state.saved.filter((item) => item.id !== id);
            if (state.active !== source) return { saved, drafts };
            // Текст открытого запроса остаётся в редакторе как черновик.
            return {
              saved,
              active: 'scratch',
              drafts: withDraft({ ...state, drafts }, 'scratch', currentText()),
            };
          }),
        addRun: (run) =>
          set((state) => ({
            history: [{ ...run, id: createId(), startedAt: Date.now() }, ...state.history].slice(
              0,
              historyLimit,
            ),
          })),
        clearHistory: () => set({ history: [] }),
      };
    },
    {
      name: 'metaquery-library',
      version: 1,
      storage: safeStorage(),
      partialize: ({ active, drafts, saved, history }): LibraryData => ({
        active,
        drafts,
        saved,
        history,
      }),
      merge: (stored, current) => ({ ...current, ...restoreLibrary(stored) }),
      onRehydrateStorage: () => (state) => state?.open(state.active),
    },
  ),
);

// Каждая правка в редакторе попадает в черновик открытого запроса.
useQueryStore.subscribe(({ query }, previous) => {
  if (query === previous.query) return;
  const state = useLibraryStore.getState();
  const known = state.drafts[state.active] ?? originalText(state.active, state.saved) ?? '';
  if (known === query) return;
  useLibraryStore.setState({ drafts: withDraft(state, state.active, query) });
});
