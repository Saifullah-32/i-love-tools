import React, { useState } from 'react';
import { Play, Copy } from 'lucide-react';

const SAMPLE_JSON = JSON.stringify(
  {
    store: {
      book: [
        { category: 'reference', author: 'Nigel Rees', title: 'Sayings of the Century', price: 8.95 },
        { category: 'fiction', author: 'Evelyn Waugh', title: 'Sword of Honour', price: 12.99 },
        { category: 'fiction', author: 'Herman Melville', title: 'Moby Dick', price: 8.99 },
      ],
      bicycle: { color: 'red', price: 399 },
    },
  },
  null,
  2
);

function evaluateJsonPath(root, expr) {
  let path = expr.trim();
  if (!path.startsWith('$')) throw new Error('JSONPath expression must start with $');
  path = path.slice(1);

  const tokens = [];
  let i = 0;
  while (i < path.length) {
    if (path[i] === '.') {
      if (path[i + 1] === '.') {
        i += 2;
        const start = i;
        while (i < path.length && path[i] !== '.' && path[i] !== '[') i++;
        tokens.push({ type: 'recursive', key: path.slice(start, i) });
      } else {
        i += 1;
        const start = i;
        while (i < path.length && path[i] !== '.' && path[i] !== '[') i++;
        const key = path.slice(start, i);
        if (key) tokens.push({ type: 'prop', key });
      }
    } else if (path[i] === '[') {
      const end = path.indexOf(']', i);
      if (end === -1) throw new Error('Unclosed bracket [ in expression');
      const inner = path.slice(i + 1, end).trim();
      tokens.push({ type: 'bracket', inner });
      i = end + 1;
    } else {
      throw new Error(`Unexpected token near "${path.slice(i)}"`);
    }
  }

  const collectRecursive = (node, key, acc) => {
    if (node && typeof node === 'object') {
      if (!Array.isArray(node) && Object.prototype.hasOwnProperty.call(node, key)) {
        acc.push(node[key]);
      }
      const children = Array.isArray(node) ? node : Object.values(node);
      children.forEach((child) => collectRecursive(child, key, acc));
    }
  };

  let current = [root];

  for (const tok of tokens) {
    const next = [];
    if (tok.type === 'prop') {
      for (const item of current) {
        if (!item || typeof item !== 'object') continue;
        if (tok.key === '*') {
          next.push(...(Array.isArray(item) ? item : Object.values(item)));
        } else if (!Array.isArray(item) && Object.prototype.hasOwnProperty.call(item, tok.key)) {
          next.push(item[tok.key]);
        }
      }
    } else if (tok.type === 'recursive') {
      for (const item of current) {
        collectRecursive(item, tok.key, next);
      }
    } else if (tok.type === 'bracket') {
      const inner = tok.inner;
      for (const item of current) {
        if (!item || typeof item !== 'object') continue;
        if (inner === '*') {
          next.push(...(Array.isArray(item) ? item : Object.values(item)));
        } else if ((inner.startsWith("'") && inner.endsWith("'")) || (inner.startsWith('"') && inner.endsWith('"'))) {
          const propName = inner.slice(1, -1);
          if (!Array.isArray(item) && Object.prototype.hasOwnProperty.call(item, propName)) {
            next.push(item[propName]);
          }
        } else if (inner.startsWith('?(') && inner.endsWith(')')) {
          const cond = inner.slice(2, -1).trim();
          const match = cond.match(/^@\.([a-zA-Z0-9_$-]+)\s*(==|!=|>=|<=|>|<)\s*(.+)$/);
          const arr = Array.isArray(item) ? item : Object.values(item);
          if (match) {
            const [, field, op, rawVal] = match;
            const parsedVal =
              (rawVal.startsWith("'") && rawVal.endsWith("'")) || (rawVal.startsWith('"') && rawVal.endsWith('"'))
                ? rawVal.slice(1, -1)
                : Number(rawVal);
            arr.forEach((el) => {
              if (!el || typeof el !== 'object') return;
              const lhs = el[field];
              if (op === '==' && lhs === parsedVal) next.push(el);
              if (op === '!=' && lhs !== parsedVal) next.push(el);
              if (op === '>' && lhs > parsedVal) next.push(el);
              if (op === '<' && lhs < parsedVal) next.push(el);
              if (op === '>=' && lhs >= parsedVal) next.push(el);
              if (op === '<=' && lhs <= parsedVal) next.push(el);
            });
          } else {
            const propOnly = cond.match(/^@\.([a-zA-Z0-9_$-]+)$/);
            if (propOnly) {
              arr.forEach((el) => {
                if (el && typeof el === 'object' && el[propOnly[1]]) next.push(el);
              });
            }
          }
        } else if (Array.isArray(item)) {
          if (inner.includes(':')) {
            const [sStr, eStr] = inner.split(':');
            const start = sStr === '' ? 0 : parseInt(sStr, 10);
            const end = eStr === '' ? item.length : parseInt(eStr, 10);
            next.push(...item.slice(start, end));
          } else if (inner.includes(',')) {
            inner.split(',').forEach((idxStr) => {
              const idx = parseInt(idxStr.trim(), 10);
              const resolved = idx < 0 ? item.length + idx : idx;
              if (resolved >= 0 && resolved < item.length) next.push(item[resolved]);
            });
          } else {
            const idx = parseInt(inner, 10);
            const resolved = idx < 0 ? item.length + idx : idx;
            if (resolved >= 0 && resolved < item.length) next.push(item[resolved]);
          }
        }
      }
    }
    current = next;
  }

  return current;
}

export default function JsonPathEval({ showToast }) {
  const [jsonText, setJsonText] = useState(SAMPLE_JSON);
  const [query, setQuery] = useState('$.store.book[?(@.price < 10)].title');
  const [result, setResult] = useState('');

  const runQuery = () => {
    try {
      const parsed = JSON.parse(jsonText);
      const matches = evaluateJsonPath(parsed, query);
      setResult(JSON.stringify(matches, null, 2));
      showToast(`Matched ${matches.length} item(s)`);
    } catch (err) {
      showToast(err.message || 'Invalid JSON or JSONPath', 'error');
    }
  };

  const copyOutput = () => {
    if (!result) return;
    navigator.clipboard?.writeText(result);
    showToast('Result copied');
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>JSONPath Query</label>
        <input
          type="text"
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          placeholder="e.g. $..author or $.store.book[0:2]"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Input JSON</label>
          <textarea
            rows="12"
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Extracted Matches</label>
          <textarea
            rows="12"
            readOnly
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={result}
            placeholder="Run query to inspect matches..."
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={runQuery} className="btn btn-primary">
          <Play size={18} /> Evaluate JSONPath
        </button>
        {result && (
          <button onClick={copyOutput} className="btn btn-secondary">
            <Copy size={18} /> Copy Result
          </button>
        )}
      </div>
    </div>
  );
}