export interface Table {
  columns: string[];
  rows: Record<string, unknown>[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Строит таблицу из любого JSON. Колонки идут в порядке первого появления ключа. */
export function toTable(result: unknown): Table {
  const items = Array.isArray(result) ? result : [result];
  const rows = items.map((item) => (isRecord(item) ? item : { value: item }));
  return { columns: [...new Set(rows.flatMap((row) => Object.keys(row)))], rows };
}

const isScalar = (value: unknown) => typeof value !== 'object' || value === null;

/** Простой вложенный объект выводится построчно «ключ: значение», более сложный — как JSON. */
export function formatCell(value: unknown): string {
  if (value === undefined) return '—';
  if (typeof value === 'string') return value;
  if (isRecord(value)) {
    const entries = Object.entries(value);
    if (entries.length && entries.every(([, item]) => isScalar(item))) {
      return entries.map(([key, item]) => `${key}: ${formatCell(item)}`).join('\n');
    }
  }
  return JSON.stringify(value);
}
