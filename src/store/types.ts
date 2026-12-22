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
 * `history:<id>` — запуск из истории, `quick:<текст>` — кнопка над редактором или текст
 * удалённого запроса, `scratch` — свободный черновик.
 */
export type SourceKey =
  `example:${string}` | `saved:${string}` | `history:${string}` | `quick:${string}` | 'scratch';
