import { useLibraryStore } from '../store/libraryStore';
import type { HistoryEntry } from '../store/types';

const timeFormat = new Intl.DateTimeFormat('ru', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

export function HistoryList({ run }: { run: () => void }) {
  const history = useLibraryStore((state) => state.history);
  const openFromHistory = useLibraryStore((state) => state.openFromHistory);
  const clearHistory = useLibraryStore((state) => state.clearHistory);

  if (!history.length) return <p className="mq-hint">Здесь появятся последние запуски.</p>;

  const repeat = (entry: HistoryEntry) => {
    openFromHistory(entry);
    run();
  };
  return (
    <>
      <ul>
        {history.map((entry) => (
          <li key={entry.id}>
            <button type="button" className="mq-item" onClick={() => openFromHistory(entry)}>
              <code>{entry.query}</code>
              <span className="mq-item-note">
                <span className={entry.ok ? 'mq-ok' : 'mq-failed'}>{entry.summary}</span>
                {' · '}
                {timeFormat.format(entry.startedAt)}
              </span>
            </button>
            <div className="mq-item-actions">
              <button type="button" onClick={() => repeat(entry)}>
                Повторить
              </button>
            </div>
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
