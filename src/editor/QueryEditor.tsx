import { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import type { QueryError } from '../api/response';
import { useQueryStore } from '../store/queryStore';
import { toMarker } from './markers';
import { languageId, themeId } from './metaQueryLanguage';
import { monaco } from './monaco';

interface QueryEditorProps {
  run: () => void;
  errors?: QueryError[];
  isPending: boolean;
}

export function QueryEditor({ run, errors, isPending }: QueryEditorProps) {
  const query = useQueryStore((state) => state.query);
  const setQuery = useQueryStore((state) => state.setQuery);
  const [editor, setEditor] = useState<monaco.editor.IStandaloneCodeEditor>();

  useEffect(() => {
    const action = editor?.addAction({
      id: 'metaquery.execute',
      label: 'Выполнить запрос',
      keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
      run,
    });
    return () => action?.dispose();
  }, [editor, run]);

  useEffect(() => {
    const model = editor?.getModel();
    if (!model) return;
    const markers = errors
      ?.map((error) =>
        toMarker(
          model,
          error,
          error.severity === 'warning'
            ? monaco.MarkerSeverity.Warning
            : monaco.MarkerSeverity.Error,
        ),
      )
      .filter((marker) => marker !== null);
    monaco.editor.setModelMarkers(model, languageId, markers ?? []);
  }, [editor, errors]);

  return (
    <section className="panel" aria-labelledby="editor-heading">
      <h2 id="editor-heading">
        <span className="panel-icon" aria-hidden="true">
          &lt;/&gt;
        </span>
        Редактор запроса
      </h2>
      <Editor
        height="clamp(240px, 42vh, 550px)"
        language={languageId}
        theme={themeId}
        value={query}
        onChange={(value) => setQuery(value ?? '')}
        onMount={setEditor}
        loading="Загрузка редактора…"
        options={{
          ariaLabel: 'Редактор запроса MetaQuery',
          automaticLayout: true,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          fontSize: 15,
          padding: { top: 16 },
        }}
      />
      <div className="editor-actions">
        <button
          type="button"
          aria-keyshortcuts="Control+Enter"
          onClick={run}
          disabled={isPending || !query.trim()}
        >
          {isPending ? 'Выполнение…' : 'Выполнить'}
        </button>
        <kbd>Ctrl+Enter</kbd>
      </div>
    </section>
  );
}
