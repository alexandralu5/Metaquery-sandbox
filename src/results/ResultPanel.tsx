import type { QueryResponse } from '../api/response';
import { useResultViewStore } from '../store/resultViewStore';
import { TabPanel, Tabs } from '../ui/Tabs';
import { AstTree } from './AstTree';
import { ResultTable } from './ResultTable';
import './results.css';

const views = [
  { value: 'table', title: 'Таблица' },
  { value: 'json', title: 'JSON' },
  { value: 'ast', title: 'AST' },
] as const;

interface ResultProps {
  data?: QueryResponse;
  error: Error | null;
  isPending: boolean;
}

function Output({ data, error, isPending }: ResultProps) {
  const view = useResultViewStore((state) => state.view);
  if (error) return <p role="alert">{error.message}</p>;
  if (isPending || !data) {
    return (
      <div className="empty-result">{isPending ? 'Выполняем запрос…' : 'Результатов пока нет'}</div>
    );
  }
  return (
    <>
      {data.errors.length > 0 && (
        <ul role="alert">
          {data.errors.map(({ line, column, message, severity }, index) => (
            <li key={index}>
              {severity === 'warning' && 'Предупреждение. '}
              {line && column && `Строка ${line}, столбец ${column}. `}
              {message}
            </li>
          ))}
        </ul>
      )}
      {!data.errors.some((item) => item.severity !== 'warning') && (
        <>
          {view === 'table' && <ResultTable result={data.result} />}
          {view === 'json' && <pre>{JSON.stringify(data.result, null, 2)}</pre>}
          {view === 'ast' && <AstTree ast={data.ast} />}
        </>
      )}
    </>
  );
}

export function ResultPanel(props: ResultProps) {
  const view = useResultViewStore((state) => state.view);
  const setView = useResultViewStore((state) => state.setView);
  return (
    <section className="panel" aria-labelledby="result-heading">
      <div className="mq-result-header">
        <h2 id="result-heading">
          <span className="panel-icon" aria-hidden="true">
            {'{ }'}
          </span>
          Результат
        </h2>
        <Tabs id="mq-result" label="Вид результата" tabs={views} value={view} onChange={setView} />
      </div>
      <TabPanel id="mq-result" value={view} className="mq-result-panel">
        <div className="output" aria-live="polite" aria-busy={props.isPending}>
          <Output {...props} />
        </div>
      </TabPanel>
    </section>
  );
}
