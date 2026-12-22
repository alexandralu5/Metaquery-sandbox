import { exampleGroups } from '../examples/catalog';
import { useLibraryStore } from '../store/libraryStore';
import { SourceButton } from './SourceButton';

export function ExampleList() {
  const drafts = useLibraryStore((state) => state.drafts);
  const revert = useLibraryStore((state) => state.revert);
  return exampleGroups.map((group) => (
    <section key={group.title} className="mq-group" aria-label={group.title}>
      <h3>{group.title}</h3>
      <ul>
        {group.examples.map(({ id, title, description }) => (
          <li key={id}>
            <SourceButton source={`example:${id}`} title={title} description={description} />
            {`example:${id}` in drafts && (
              <div className="mq-item-actions">
                <button type="button" onClick={() => revert(`example:${id}`)}>
                  Вернуть исходный
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  ));
}
