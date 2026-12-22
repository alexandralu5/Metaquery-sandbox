// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { restoreLibrary, useLibraryStore } from '../store/libraryStore';
import { useQueryStore } from '../store/queryStore';
import { LibraryPanel } from './LibraryPanel';
import { describeRun, useRunHistory } from './useRunHistory';

const click = (name: string | RegExp, role = 'button') =>
  fireEvent.click(screen.getByRole(role, { name }));
const text = () => useQueryStore.getState().query;

beforeEach(() => {
  useLibraryStore.setState(restoreLibrary(null));
  useLibraryStore.getState().open('example:students-course');
});
afterEach(cleanup);

it('открывает пример и возвращает исходный текст после правки', () => {
  render(<LibraryPanel run={vi.fn()} />);
  click(/Процессоры Intel/);
  const original = text();
  expect(original).toContain('contains');
  act(() => useQueryStore.getState().setQuery('return 1'));
  click('Вернуть исходный');
  expect(text()).toBe(original);
  expect(screen.queryByText('изменён')).toBeNull();
});

it('сохраняет, переименовывает и удаляет запрос', () => {
  render(<LibraryPanel run={vi.fn()} />);
  click('Сохранённые', 'tab');
  fireEvent.change(screen.getByLabelText('Название запроса'), { target: { value: 'Второй курс' } });
  click('Сохранить');
  expect(screen.getByRole('button', { name: 'Второй курс' })).toBeTruthy();
  click('Переименовать');
  fireEvent.change(screen.getByLabelText('Новое название'), { target: { value: '2 курс' } });
  click('Готово');
  expect(screen.getByRole('button', { name: '2 курс' })).toBeTruthy();
  click('Удалить');
  expect(screen.queryByRole('button', { name: '2 курс' })).toBeNull();
});

it('записывает каждый запуск один раз и повторяет его из истории', () => {
  const run = vi.fn(() => expect(text()).toBe('return 1'));
  useQueryStore.getState().setQuery('return 1');
  const data = { result: [1, 2], ast: null, errors: [] };
  const { rerender } = renderHook(({ value }) => useRunHistory(value, null), {
    initialProps: { value: undefined as typeof data | undefined },
  });
  rerender({ value: data });
  rerender({ value: data });
  expect(useLibraryStore.getState().history).toHaveLength(1);

  useLibraryStore.getState().open('example:top-rating');
  render(<LibraryPanel run={run} />);
  click('История', 'tab');
  expect(screen.getByText('Строк: 2')).toBeTruthy();
  click('Повторить');
  expect(run).toHaveBeenCalledTimes(1);

  // Изменённый запуск нельзя повторить, пока правки не отменены.
  act(() => useQueryStore.getState().setQuery('return 2'));
  expect(screen.queryByRole('button', { name: 'Повторить' })).toBeNull();
  click('Вернуть исходный');
  expect(text()).toBe('return 1');
});

it('кратко описывает итог запуска', () => {
  const base = { result: null, ast: null };
  expect(describeRun(undefined)).toEqual({ ok: false, summary: 'Не выполнен' });
  expect(describeRun({ ...base, errors: [{ message: 'x', line: 2, column: 1 }] })).toEqual({
    ok: false,
    summary: 'Ошибка в строке 2',
  });
  expect(
    describeRun({ ...base, result: 5, errors: [{ message: 'x', severity: 'warning' }] }),
  ).toEqual({ ok: true, summary: 'Выполнен' });
});
