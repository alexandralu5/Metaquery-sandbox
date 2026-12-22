export type ResultView = 'table' | 'json' | 'ast';

export interface SavedQuery {
  id: string;
  name: string;
  query: string;
}

export interface HistoryEntry {
  id: string;
  query: string;
  startedAt: number;
  ok: boolean;
  summary: string;
}

/**
 * Откуда взят текст в редакторе:
 * `example:<id>` — каталог, `saved:<id>` — сохранённый запрос,
 * `quick:<текст>` — кнопка над редактором, `scratch` — свободный черновик.
 */
export type SourceKey = `example:${string}` | `saved:${string}` | `quick:${string}` | 'scratch';
