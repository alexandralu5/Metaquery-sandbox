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
function originalText(
  source: SourceKey,
  { saved, history }: Pick<LibraryData, 'saved' | 'history'>,
) {
  if (source === 'scratch') return '';
  const separator = source.indexOf(':');
  const kind = source.slice(0, separator);
  const value = source.slice(separator + 1);
  if (kind === 'quick') return value;
  const list: { id: string; query: string }[] =
    kind === 'saved' ? saved : kind === 'history' ? history : examples;
  return list.find((item) => item.id === value)?.query;
}

function withDraft(state: LibraryData, source: SourceKey, text: string | undefined) {
  const drafts = { ...state.drafts };
  if (text === undefined || sameText(text, originalText(source, state) ?? '')) {
    delete drafts[source];
  } else {
    drafts[source] = text;
  }
  return drafts;
}

/** Оставляет последние запуски, а также открытый и изменённые: их текст нельзя потерять. */
function trimHistory(history: HistoryEntry[], { active, drafts }: LibraryData) {
  return history.filter(({ id }, index) => {
    const source: SourceKey = `history:${id}`;
    return index < historyLimit || source === active || source in drafts;
  });
}

/**
 * Оставляет в редакторе текст удалённого источника. Занятый черновик не заменяет:
 * тогда текст становится самостоятельным источником.
 */
function detach(state: LibraryData, text: string): Pick<LibraryData, 'active' | 'drafts'> {
  if ('scratch' in state.drafts) return { active: `quick:${text}`, drafts: state.drafts };
  return { active: 'scratch', drafts: withDraft(state, 'scratch', text) };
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
  const exists = (source: string) =>
    originalText(source as SourceKey, { saved, history }) !== undefined;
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
  const data = { active, drafts, saved, history };
  return { ...data, history: trimHistory(history, data) };
}

export const useLibraryStore = create<LibraryState>()(
  persist(
    (set, get) => {
      const showInEditor = () => {
        const { active, drafts } = get();
        useQueryStore.getState().setQuery(drafts[active] ?? originalText(active, get()) ?? '');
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
            return { saved, ...detach({ ...state, drafts }, currentText()) };
          }),
        addRun: (run) =>
          set((state) => ({
            history: trimHistory(
              [{ ...run, id: createId(), startedAt: Date.now() }, ...state.history],
              state,
            ),
          })),
        clearHistory: () =>
          set((state) => {
            const drafts = Object.fromEntries(
              Object.entries(state.drafts).filter(([source]) => !source.startsWith('history:')),
            ) as LibraryData['drafts'];
            if (!state.active.startsWith('history:')) return { history: [], drafts };
            return { history: [], ...detach({ ...state, drafts }, currentText()) };
          }),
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
  const known = state.drafts[state.active] ?? originalText(state.active, state) ?? '';
  if (known === query) return;
  useLibraryStore.setState({ drafts: withDraft(state, state.active, query) });
});
