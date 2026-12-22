import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useExecuteQuery } from './api/useExecuteQuery';
import { QueryEditor } from './editor/QueryEditor';
import { LibraryPanel } from './library/LibraryPanel';
import { useRunHistory } from './library/useRunHistory';
import { ResultPanel } from './results/ResultPanel';
import './styles.css';

function Workspace() {
  const { run, data, error, isPending } = useExecuteQuery();
  useRunHistory(data, error);
  return (
    <div className="mq-layout">
      <LibraryPanel run={run} />
      <div className="mq-workspace">
        <QueryEditor run={run} errors={data?.errors} isPending={isPending} />
        <ResultPanel data={data} error={error} isPending={isPending} />
      </div>
    </div>
  );
}

export function MetaQueryPage() {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Workspace />
    </QueryClientProvider>
  );
}

export const metaQueryPlugin = {
  path: '/metaquery',
  title: 'Песочница MetaQuery',
  Component: MetaQueryPage,
};
