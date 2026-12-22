import { getResponse } from 'msw';
import { queryEndpoint } from '../api/executeQuery';
import { handlers, mockHeader } from './handlers';

/**
 * Браузер останавливает service worker, если вкладка долго лежит в фоне. После этого MSW
 * пропускает запросы на сервер, которого в деморежиме нет. Обёртка замечает такой ответ
 * и получает его от тех же обработчиков прямо на странице.
 */
export function withMockFallback(originalFetch: typeof fetch): typeof fetch {
  return async (input, init) => {
    if (input !== queryEndpoint) return originalFetch(input, init);
    try {
      const response = await originalFetch(input, init);
      if (response.headers.has(mockHeader)) return response;
    } catch {
      // Сервер недоступен, отвечает заглушка.
    }
    init?.signal?.throwIfAborted();
    const request = new Request(new URL(input, location.href), init);
    const mocked = await getResponse(handlers, request);
    init?.signal?.throwIfAborted();
    return mocked ?? Response.error();
  };
}
