import { useLibraryStore } from '../store/libraryStore';
import type { SourceKey } from '../store/types';

interface SourceButtonProps {
  source: SourceKey;
  title: string;
  description?: string;
}

/** Строка списка: открывает запрос вместе с его несохранёнными правками. */
export function SourceButton({ source, title, description }: SourceButtonProps) {
  const active = useLibraryStore((state) => state.active === source);
  const changed = useLibraryStore((state) => source !== 'scratch' && source in state.drafts);
  const open = useLibraryStore((state) => state.open);
  return (
    <button
      type="button"
      className="mq-item"
      aria-current={active || undefined}
      onClick={() => open(source)}
    >
      <span className="mq-item-title">
        {title}
        {changed && <span className="mq-changed">изменён</span>}
      </span>
      {description && <span className="mq-item-note">{description}</span>}
    </button>
  );
}
