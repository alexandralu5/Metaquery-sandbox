import { useState, type FormEvent } from 'react';
import { useLibraryStore } from '../store/libraryStore';
import { useQueryStore } from '../store/queryStore';
import type { SavedQuery } from '../store/types';
import { SourceButton } from './SourceButton';

function SaveForm() {
  const [name, setName] = useState('');
  const saveCurrent = useLibraryStore((state) => state.saveCurrent);
  const isEmpty = useQueryStore((state) => !state.query.trim());
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || isEmpty) return;
    saveCurrent(name);
    setName('');
  };
  return (
    <form className="mq-name-form" onSubmit={submit}>
      <input
        aria-label="Название запроса"
        placeholder="Название запроса"
        maxLength={80}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <button type="submit" disabled={!name.trim() || isEmpty}>
        Сохранить
      </button>
    </form>
  );
}

function SavedItem({ item }: { item: SavedQuery }) {
  const [newName, setNewName] = useState<string | null>(null);
  const changed = useLibraryStore((state) => `saved:${item.id}` in state.drafts);
  const { updateSaved, renameSaved, removeSaved, revert } = useLibraryStore.getState();

  if (newName !== null) {
    const submit = (event: FormEvent) => {
      event.preventDefault();
      if (!newName.trim()) return;
      renameSaved(item.id, newName);
      setNewName(null);
    };
    return (
      <form
        className="mq-name-form"
        onSubmit={submit}
        onKeyDown={(event) => event.key === 'Escape' && setNewName(null)}
      >
        <input
          autoFocus
          aria-label="Новое название"
          maxLength={80}
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
        />
        <button type="submit" disabled={!newName.trim()}>
          Готово
        </button>
      </form>
    );
  }

  return (
    <>
      <SourceButton source={`saved:${item.id}`} title={item.name} />
      <div className="mq-item-actions" role="group" aria-label={`Действия: ${item.name}`}>
        {changed && (
          <>
            <button type="button" onClick={() => updateSaved(item.id)}>
              Сохранить правки
            </button>
            <button type="button" onClick={() => revert(`saved:${item.id}`)}>
              Отменить правки
            </button>
          </>
        )}
        <button type="button" onClick={() => setNewName(item.name)}>
          Переименовать
        </button>
        <button type="button" className="mq-danger" onClick={() => removeSaved(item.id)}>
          Удалить
        </button>
      </div>
    </>
  );
}

export function SavedList() {
  const saved = useLibraryStore((state) => state.saved);
  return (
    <>
      <SaveForm />
      <ul>
        <li>
          <SourceButton
            source="scratch"
            title="Черновик"
            description="Свободное место для нового запроса"
          />
        </li>
        {saved.map((item) => (
          <li key={item.id}>
            <SavedItem item={item} />
          </li>
        ))}
      </ul>
      {!saved.length && (
        <p className="mq-hint">
          Введите название и сохраните текст из редактора. Запросы хранятся в этом браузере.
        </p>
      )}
    </>
  );
}
