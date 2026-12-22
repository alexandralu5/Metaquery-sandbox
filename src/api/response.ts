interface Position {
  line: number;
  column: number;
}

export interface QueryError {
  message: string;
  line?: number;
  column?: number;
  end?: Position;
  severity?: 'warning' | 'error';
}

export interface AstNode {
  type: string;
  value?: string;
  children?: AstNode[];
}

export interface QueryResponse {
  result: unknown;
  ast: AstNode | null;
  errors: QueryError[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPosition(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1;
}

function isQueryError(value: unknown): value is QueryError {
  return (
    isRecord(value) &&
    typeof value.message === 'string' &&
    isPosition(value.line) &&
    isPosition(value.column)
  );
}

function isAstNode(value: unknown): value is AstNode {
  return (
    isRecord(value) &&
    typeof value.type === 'string' &&
    (value.value === undefined || typeof value.value === 'string') &&
    (value.children === undefined ||
      (Array.isArray(value.children) && value.children.every(isAstNode)))
  );
}

export function adaptResponse(body: unknown, status: number): QueryResponse {
  const success = status >= 200 && status < 300;
  if (isRecord(body) && Array.isArray(body.errors) && body.errors.every(isQueryError)) {
    if (body.errors.length && (success || status === 400 || status === 422)) {
      return { result: null, ast: null, errors: body.errors };
    }
    if (success && 'result' in body && (body.ast === null || isAstNode(body.ast))) {
      return { result: body.result, ast: body.ast, errors: [] };
    }
  }
  if (status === 501 && isRecord(body) && typeof body.message === 'string') {
    throw new Error(body.message);
  }
  if (!success) throw new Error(`Ошибка сервера (HTTP ${status}). Повторите запрос позже.`);
  throw new Error('Сервер вернул ответ в неизвестном формате.');
}
