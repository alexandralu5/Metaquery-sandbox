import { metaQueryPlugin } from './portal';
import { useLibraryStore } from './store/libraryStore';
import { initialQuery } from './store/queryStore';
import { countQuery, invalidQuery } from './mocks/examples';

const countStudents = `for $s in elements("Student")
return { total: count($s) }`;
const unknownVariable = initialQuery.replace('$s.Course', '$c.Course');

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
          <span className="demo-label">{demo ? 'Заглушка MSW' : 'API YADRO'}</span>
        </div>
      </header>
      <main className="container">
        <h1>Песочница запросов</h1>
        <div className="examples" role="group" aria-label="Примеры запросов">
          <span>Примеры</span>
          <button onClick={() => setQuery(initialQuery)}>Студенты 2-го курса</button>
          <button onClick={() => setQuery(demo ? countQuery : countStudents)}>
            Количество студентов
          </button>
          <button onClick={() => setQuery(demo ? invalidQuery : unknownVariable)}>
            Запрос с ошибкой
          </button>
        </div>
        <metaQueryPlugin.Component />
      </main>
    </>
  );
}
