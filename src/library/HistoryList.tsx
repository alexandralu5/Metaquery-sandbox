import { useLibraryStore } from '../store/libraryStore';
import type { HistoryEntry, SourceKey } from '../store/types';

const timeFormat = new Intl.DateTimeFormat('ru', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

function HistoryItem({ entry, run }: { entry: HistoryEntry; run: () => void }) {
  const source: SourceKey = `history:${entry.id}`;
  const active = useLibraryStore((state) => state.active === source);
  const changed = useLibraryStore((state) => source in state.drafts);
  const { open, revert } = useLibraryStore.getState();

  const repeat = () => {
    open(source);
    run();
  };
  return (
    <>
      <button
        type="button"
        className="mq-item"
        aria-current={active || undefined}
        onClick={() => open(source)}
      >
        <code>{entry.query}</code>
        <span className="mq-item-note">
          <span className={entry.ok ? 'mq-ok' : 'mq-failed'}>{entry.summary}</span>
          {' · '}
          {timeFormat.format(entry.startedAt)}
          {changed && (
            <>
              {' · '}
              <span className="mq-changed">изменён</span>
            </>
          )}
        </span>
      </button>
      <div className="mq-item-actions">
        {/* Повтор выполняет записанный текст, поэтому сначала нужно явно отказаться от правок. */}
        {changed ? (
          <button type="button" onClick={() => revert(source)}>
            Вернуть исходный
          </button>
        ) : (
          <button type="button" onClick={repeat}>
            Повторить
          </button>
        )}
      </div>
    </>
  );
}

export function HistoryList({ run }: { run: () => void }) {
  const history = useLibraryStore((state) => state.history);
  const clearHistory = useLibraryStore((state) => state.clearHistory);

  if (!history.length) return <p className="mq-hint">Здесь появятся последние запуски.</p>;

  return (
    <>
      <ul>
        {history.map((entry) => (
          <li key={entry.id}>
            <HistoryItem entry={entry} run={run} />
          </li>
        ))}
      </ul>
      <div className="mq-item-actions">
        <button type="button" className="mq-danger" onClick={clearHistory}>
          Очистить историю
        </button>
      </div>
    </>
  );
}
