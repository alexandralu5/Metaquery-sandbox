import { metaQueryPlugin } from './portal';
import { useLibraryStore } from './store/libraryStore';
import { initialQuery } from './store/queryStore';
import { countQuery, invalidQuery } from './mocks/examples';

export default function App({ demo }: { demo: boolean }) {
  const setQuery = useLibraryStore((state) => state.openQuick);
  return (
    <>
      <header className="topbar">
        <div className="container brand">
          <span className="brand-mark" aria-hidden="true">
            M
          </span>
          MetaQuery
          {demo && <span className="demo-label">Деморежим</span>}
        </div>
      </header>
      <main className="container">
        <h1>Песочница запросов</h1>
        {demo && (
          <div className="examples" role="group" aria-label="Демонстрационные запросы">
            <span>Примеры MSW</span>
            <button onClick={() => setQuery(initialQuery)}>Студенты 2-го курса</button>
            <button onClick={() => setQuery(countQuery)}>Количество студентов</button>
            <button onClick={() => setQuery(invalidQuery)}>Запрос с ошибкой</button>
          </div>
        )}
        <metaQueryPlugin.Component />
      </main>
    </>
  );
}
