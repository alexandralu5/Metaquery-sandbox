// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import type { QueryResponse } from '../api/response';
import { useResultViewStore } from '../store/resultViewStore';
import { ResultPanel } from './ResultPanel';
import { rowLimit } from './ResultTable';
import { formatCell, toTable } from './toTable';

const response = (data: Partial<QueryResponse>): QueryResponse => ({
  result: null,
  ast: null,
  errors: [],
  ...data,
});

function show(data: Partial<QueryResponse>) {
  render(<ResultPanel data={response(data)} error={null} isPending={false} />);
}

const openTab = (name: string) => fireEvent.click(screen.getByRole('tab', { name }));
const cells = () => screen.getAllByRole('cell').map((cell) => cell.textContent);

afterEach(() => {
  cleanup();
  useResultViewStore.setState(useResultViewStore.getInitialState());
});

it('собирает колонки из всех строк и принимает любой JSON', () => {
  expect(toTable([{ a: 1 }, { b: 2, a: 3 }]).columns).toEqual(['a', 'b']);
  expect(toTable(5)).toEqual({ columns: ['value'], rows: [{ value: 5 }] });
  expect(toTable(['x', null]).rows).toEqual([{ value: 'x' }, { value: null }]);
  expect(toTable([]).rows).toEqual([]);
});

it('различает пустое значение и отсутствующий ключ', () => {
  expect([null, undefined, '', false, { a: 1, b: 'x' }, { a: [1] }].map(formatCell)).toEqual([
    'null',
    '—',
    '',
    'false',
    'a: 1\nb: x',
    '{"a":[1]}',
  ]);
});

it('переключает JSON и таблицу', () => {
  show({ result: [{ id: 's-1', name: 'Анна' }] });
  expect(screen.getByRole('tabpanel').textContent).toContain('"name": "Анна"');
  openTab('Таблица');
  expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
    'id',
    'name',
  ]);
  expect(cells()).toEqual(['s-1', 'Анна']);
});

it('переключает вкладки стрелками', () => {
  show({ result: [] });
  fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowLeft' });
  expect(screen.getByRole('tab', { name: 'Таблица' }).getAttribute('aria-selected')).toBe('true');
  expect(screen.getByText('Запрос выполнен, подходящих строк нет')).toBeTruthy();
  fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowLeft' });
  expect(document.activeElement?.textContent).toBe('AST');
});

it('ограничивает число строк на экране и сообщает полное количество', () => {
  show({ result: Array.from({ length: rowLimit + 1 }, (_, id) => ({ id })) });
  openTab('Таблица');
  expect(cells()).toHaveLength(rowLimit);
  expect(screen.getByText(new RegExp(`Строк: ${rowLimit + 1}`))).toBeTruthy();
});

it('показывает дерево разбора, сворачивает и разворачивает его', () => {
  show({
    ast: {
      type: 'Query',
      children: [{ type: 'Where', children: [{ type: 'Literal', value: '2' }] }],
    },
  });
  openTab('AST');
  expect(screen.getByText('Literal').nextSibling?.textContent).toBe('2');
  const open = () => document.querySelectorAll('details[open]').length;
  expect(open()).toBe(2);
  fireEvent.click(screen.getByRole('button', { name: 'Свернуть всё' }));
  expect(open()).toBe(0);
  fireEvent.click(screen.getByRole('button', { name: 'Развернуть всё' }));
  expect(open()).toBe(2);
});

it('объясняет отсутствие AST и показывает ошибку на любой вкладке', () => {
  show({ result: [] });
  openTab('AST');
  expect(screen.getByText(/нет дерева разбора/)).toBeTruthy();
  cleanup();
  show({ errors: [{ message: 'Ошибка', line: 2, column: 7 }] });
  expect(screen.getByRole('alert').textContent).toBe('Строка 2, столбец 7. Ошибка');
  expect(screen.queryByText(/нет дерева разбора/)).toBeNull();
});
