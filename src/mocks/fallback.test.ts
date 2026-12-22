// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { queryEndpoint } from '../api/executeQuery';
import { initialQuery } from '../store/queryStore';
import { withMockFallback } from './fallback';
import { mockHeader } from './handlers';

const init = { method: 'POST', body: JSON.stringify({ query: initialQuery }) };

it.each([
  ['ответил чужой сервер', () => Promise.resolve(new Response('', { status: 502 }))],
  ['сервер недоступен', () => Promise.reject(new TypeError('Failed to fetch'))],
])('отвечает сама, если %s', async (_name, original) => {
  const response = await withMockFallback(original)(queryEndpoint, init);
  expect(response.status).toBe(200);
  expect((await response.json()).result[0].name).toBe('Анна');
});

it('не трогает ответ работающей заглушки и другие адреса', async () => {
  const mocked = new Response('{}', { headers: { [mockHeader]: 'true' } });
  const original = vi.fn<typeof fetch>().mockResolvedValueOnce(mocked);
  const wrapped = withMockFallback(original);
  expect(await wrapped(queryEndpoint, init)).toBe(mocked);
  const other = new Response('', { status: 502 });
  original.mockResolvedValueOnce(other);
  expect(await wrapped('/health')).toBe(other);
});

it('сохраняет отмену запроса', async () => {
  const signal = AbortSignal.abort();
  const wrapped = withMockFallback(() => Promise.reject(signal.reason));
  await expect(wrapped(queryEndpoint, { ...init, signal })).rejects.toBe(signal.reason);
});
