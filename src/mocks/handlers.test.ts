import { describe, expect, it } from 'vitest';
import { adaptResponse } from '../api/response';
import { examples } from '../examples/catalog';
import { countQuery, invalidQuery } from './examples';
import { findMockResponse } from './handlers';

describe('ответы заглушки', () => {
  it('содержит от 10 до 15 примеров с разными id и названиями', () => {
    expect(examples.length).toBeGreaterThanOrEqual(10);
    expect(examples.length).toBeLessThanOrEqual(15);
    expect(new Set(examples.map((item) => item.id)).size).toBe(examples.length);
    expect(new Set(examples.map((item) => item.title)).size).toBe(examples.length);
  });

  it.each([...examples.map((item) => item.query), countQuery, invalidQuery])(
    'адаптер принимает ответ на запрос %#',
    (query) => {
      const mock = findMockResponse(query);
      expect(mock).toBeDefined();
      const response = adaptResponse(mock, mock!.errors.length ? 422 : 200);
      // На каждый запрос приходит либо дерево разбора, либо ошибка.
      expect(response.ast === null).toBe(response.errors.length > 0);
    },
  );

  it('не различает переводы строк Windows и Unix', () => {
    const { query } = examples[0];
    expect(findMockResponse(`${query.replaceAll('\n', '\r\n')}\r\n`)).toBe(findMockResponse(query));
    expect(findMockResponse('return 1')).toBeUndefined();
  });
});
