import { delay, http, HttpResponse } from 'msw';
import type { AstNode, QueryError } from '../api/response';
import { queryEndpoint } from '../api/executeQuery';
import { examples } from '../examples/catalog';
import { countQuery, invalidQuery } from './examples';
import catalogResponses from './responses.json';

interface MockResponse {
  result?: unknown;
  ast?: AstNode | null;
  errors: QueryError[];
}

const normalize = (query: string) => query.replaceAll('\r\n', '\n').trimEnd();

const responses = new Map<string, MockResponse>(
  examples.map(({ id, query }) => [
    normalize(query),
    (catalogResponses as Record<string, MockResponse>)[id],
  ]),
);
responses.set(countQuery, {
  result: 5,
  ast: {
    type: 'Query',
    children: [
      {
        type: 'Return',
        children: [
          {
            type: 'FunctionCall',
            value: 'count',
            children: [{ type: 'RootElements', value: '"Student"' }],
          },
        ],
      },
    ],
  },
  errors: [],
});
responses.set(invalidQuery, {
  errors: [{ line: 2, column: 1, message: 'Ожидалось ключевое слово where.' }],
});

export function findMockResponse(query: string) {
  return responses.get(normalize(query));
}

/** По этому заголовку видно, что ответила заглушка, а не настоящий сервер. */
export const mockHeader = 'X-MetaQuery-Mock';
const headers = { [mockHeader]: 'true' };

export const handlers = [
  http.post(queryEndpoint, async ({ request }) => {
    const { query } = (await request.json()) as { query: string };
    await delay(350);
    const response = findMockResponse(query);
    if (!response) {
      return HttpResponse.json(
        { message: 'В деморежиме доступны только запросы из списка примеров.' },
        { status: 501, headers },
      );
    }
    return HttpResponse.json(response, { status: response.errors.length ? 422 : 200, headers });
  }),
];
