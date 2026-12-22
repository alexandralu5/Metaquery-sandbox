import { useEffect } from 'react';
import type { QueryResponse } from '../api/response';
import { useLibraryStore } from '../store/libraryStore';
import { useQueryStore } from '../store/queryStore';

export function describeRun(data: QueryResponse | undefined) {
  if (!data) return { ok: false, summary: 'Не выполнен' };
  const error = data.errors.find((item) => item.severity !== 'warning');
  if (error) {
    return { ok: false, summary: error.line ? `Ошибка в строке ${error.line}` : 'Ошибка запроса' };
  }
  return {
    ok: true,
    summary: Array.isArray(data.result) ? `Строк: ${data.result.length}` : 'Выполнен',
  };
}

/** Записывает в историю каждый завершённый запуск. */
export function useRunHistory(data: QueryResponse | undefined, error: Error | null) {
  useEffect(() => {
    if (!data && !error) return;
    // Правка текста сбрасывает data и error, поэтому здесь в редакторе ещё выполненный запрос.
    const { query } = useQueryStore.getState();
    useLibraryStore.getState().addRun({ query, ...describeRun(data) });
  }, [data, error]);
}
