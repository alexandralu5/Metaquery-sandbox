import { useState } from 'react';
import { useLibraryStore } from '../store/libraryStore';
import type { SourceKey } from '../store/types';
import { TabPanel, Tabs } from '../ui/Tabs';
import { ExampleList } from './ExampleList';
import { HistoryList } from './HistoryList';
import { SavedList } from './SavedList';
import './library.css';

const tabs = [
  { value: 'examples', title: 'Примеры' },
  { value: 'saved', title: 'Сохранённые' },
  { value: 'history', title: 'История' },
] as const;

type LibraryTab = (typeof tabs)[number]['value'];

function initialTab(source: SourceKey): LibraryTab {
  if (source.startsWith('history:')) return 'history';
  return source === 'scratch' || source.startsWith('saved:') ? 'saved' : 'examples';
}

export function LibraryPanel({ run }: { run: () => void }) {
  const [tab, setTab] = useState(() => initialTab(useLibraryStore.getState().active));
  return (
    <aside className="mq-library" aria-label="Библиотека">
      <div className="mq-library-body">
        <header>
          <Tabs id="mq-library" label="Разделы" tabs={tabs} value={tab} onChange={setTab} />
        </header>
        <TabPanel id="mq-library" value={tab} className="mq-library-content">
          {tab === 'examples' && <ExampleList />}
          {tab === 'saved' && <SavedList />}
          {tab === 'history' && <HistoryList run={run} />}
        </TabPanel>
      </div>
    </aside>
  );
}
