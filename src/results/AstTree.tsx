import { useState } from 'react';
import type { AstNode } from '../api/response';

function NodeLabel({ node }: { node: AstNode }) {
  return (
    <>
      <span className="mq-ast-type">{node.type}</span>
      {node.value !== undefined && <span className="mq-ast-value">{node.value}</span>}
    </>
  );
}

function TreeNode({ node, open }: { node: AstNode; open: boolean }) {
  if (!node.children?.length) {
    return (
      <div className="mq-ast-leaf">
        <NodeLabel node={node} />
      </div>
    );
  }
  return (
    <details open={open}>
      <summary>
        <NodeLabel node={node} />
      </summary>
      <ul>
        {node.children.map((child, index) => (
          <li key={index}>
            <TreeNode node={child} open={open} />
          </li>
        ))}
      </ul>
    </details>
  );
}

export function AstTree({ ast }: { ast: AstNode | null }) {
  // Новый ключ пересоздаёт дерево, и все узлы принимают выбранное состояние.
  const [{ open, version }, setState] = useState({ open: true, version: 0 });
  if (!ast) {
    return (
      <div className="empty-result">
        <p>
          В ответе сервера нет дерева разбора.
          <br />
          Таблица и JSON доступны на соседних вкладках.
        </p>
      </div>
    );
  }
  const setAll = (value: boolean) => setState({ open: value, version: version + 1 });
  return (
    <div className="mq-ast">
      <div className="mq-ast-actions">
        <button type="button" onClick={() => setAll(true)}>
          Развернуть всё
        </button>
        <button type="button" onClick={() => setAll(false)}>
          Свернуть всё
        </button>
      </div>
      <TreeNode key={version} node={ast} open={open} />
    </div>
  );
}
