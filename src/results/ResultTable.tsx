import { useMemo } from 'react';
import { formatCell, toTable } from './toTable';

/** Больше строк браузер рисует медленно. Полный ответ всегда есть на вкладке JSON. */
export const rowLimit = 500;

export function ResultTable({ result }: { result: unknown }) {
  const { columns, rows } = useMemo(() => toTable(result), [result]);
  if (!rows.length) {
    return <div className="empty-result">Запрос выполнен, подходящих строк нет</div>;
  }
  return (
    <>
      <div className="mq-table-scroll" tabIndex={0} role="group" aria-label="Таблица с данными">
        <table>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, rowLimit).map((row, index) => (
              <tr key={index}>
                {columns.map((column) => (
                  <td key={column} data-type={row[column] === null ? 'null' : typeof row[column]}>
                    {formatCell(row[column])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mq-result-note">
        Строк: {rows.length}
        {rows.length > rowLimit && `, показаны первые ${rowLimit}. Остальные — на вкладке JSON`}
      </p>
    </>
  );
}
