// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { historyLimit, restoreLibrary, useLibraryStore } from './libraryStore';
import { initialQuery, useQueryStore } from './queryStore';

const library = () => useLibraryStore.getState();
const text = () => useQueryStore.getState().query;
const type = (query: string) => useQueryStore.getState().setQuery(query);

beforeEach(() => {
  useLibraryStore.setState(restoreLibrary(null));
  library().open('example:students-course');
});

describe('черновики', () => {
  it('сохраняет правки при переключении между примерами', () => {
    type('return 1');
    library().open('example:all-students');
    expect(text()).toContain('$s.Rating');
    library().open('example:students-course');
    expect(text()).toBe('return 1');
  });

  it('возвращает исходный текст и убирает отметку об изменении', () => {
    type('return 1');
    library().revert('example:students-course');
    expect(text()).toBe(initialQuery);
    type('return 2');
    type(initialQuery);
    expect(library().drafts).toEqual({});
  });

  it('помнит правки быстрых кнопок, а повторное нажатие сбрасывает их', () => {
    library().openQuick('return a');
    type('return b');
    library().openQuick(initialQuery);
    expect(library().active).toBe('example:students-course');
    library().openQuick('return a');
    expect(text()).toBe('return b');
    library().openQuick('return a');
    expect(text()).toBe('return a');
  });
});

describe('сохранённые запросы', () => {
  it('сохраняет текст из редактора и возвращает пример к исходному', () => {
    type('return 1');
    library().saveCurrent('  Мой запрос ');
    const [item] = library().saved;
    expect(item).toMatchObject({ name: 'Мой запрос', query: 'return 1' });
    expect(library().active).toBe(`saved:${item.id}`);
    expect(text()).toBe('return 1');
    library().open('example:students-course');
    expect(text()).toBe(initialQuery);
  });

  it('обновляет, переименовывает и удаляет запрос, не теряя открытый текст', () => {
    type('return 1');
    library().saveCurrent('Запрос');
    const { id } = library().saved[0];
    type('return 2');
    expect(library().saved[0].query).toBe('return 1');
    library().updateSaved(id);
    library().renameSaved(id, 'Новое имя');
    expect(library().saved).toEqual([{ id, name: 'Новое имя', query: 'return 2' }]);
    expect(library().drafts).toEqual({});
    library().removeSaved(id);
    expect(library().saved).toEqual([]);
    expect(library().active).toBe('scratch');
    expect(text()).toBe('return 2');
  });
});

describe('история', () => {
  it('хранит последние запуски, новые сверху', () => {
    for (let i = 0; i < historyLimit + 3; i++) {
      library().addRun({ query: `return ${i}`, ok: true, summary: 'Строк: 1' });
    }
    expect(library().history).toHaveLength(historyLimit);
    expect(library().history[0].query).toBe(`return ${historyLimit + 2}`);
    library().clearHistory();
    expect(library().history).toEqual([]);
  });

  it('открывает запуск в черновике и не трогает правки примера', () => {
    library().addRun({ query: 'return 5', ok: true, summary: 'Выполнен' });
    type('return 1');
    library().openFromHistory(library().history[0]);
    expect(text()).toBe('return 5');
    library().open('example:students-course');
    expect(text()).toBe('return 1');
  });
});

describe('localStorage', () => {
  it('восстанавливает открытый запрос и его правки', async () => {
    library().open('example:all-students');
    type('return 1');
    const stored = localStorage.getItem('metaquery-library')!;
    library().open('example:top-rating');
    localStorage.setItem('metaquery-library', stored);
    await useLibraryStore.persist.rehydrate();
    expect(library().active).toBe('example:all-students');
    expect(text()).toBe('return 1');
  });

  it('отбрасывает повреждённые записи', () => {
    expect(
      restoreLibrary({
        active: 'example:removed',
        drafts: { 'saved:missing': 'x', scratch: 'return 1', 'example:top-rating': 5 },
        saved: [null, { id: 'a' }, { id: 'b', name: 'Б', query: 'q' }],
        history: 'нет',
      }),
    ).toEqual({
      active: 'example:students-course',
      drafts: { scratch: 'return 1' },
      saved: [{ id: 'b', name: 'Б', query: 'q' }],
      history: [],
    });
  });
});
