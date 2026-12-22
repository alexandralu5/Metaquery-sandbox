import type { editor, MarkerSeverity } from 'monaco-editor';
import type { QueryError } from '../api/response';

type Model = Pick<editor.ITextModel, 'getLineCount' | 'getLineMaxColumn' | 'getWordAtPosition'>;

export function toMarker(
  model: Model,
  { message, line, column, end }: QueryError,
  severity: MarkerSeverity,
): editor.IMarkerData | null {
  if (!line || !column) return null;
  const lineNumber = Math.min(line, model.getLineCount());
  const maxColumn = model.getLineMaxColumn(lineNumber);
  const startColumn = Math.min(column, Math.max(1, maxColumn - 1));
  const endLineNumber = end
    ? Math.min(model.getLineCount(), Math.max(lineNumber, end.line))
    : lineNumber;
  const endColumn =
    end?.column ??
    model.getWordAtPosition({ lineNumber, column: startColumn })?.endColumn ??
    startColumn + 1;
  return {
    severity,
    message,
    startLineNumber: lineNumber,
    endLineNumber,
    startColumn,
    endColumn: Math.min(
      model.getLineMaxColumn(endLineNumber),
      endLineNumber === lineNumber ? Math.max(startColumn + 1, endColumn) : endColumn,
    ),
  };
}
