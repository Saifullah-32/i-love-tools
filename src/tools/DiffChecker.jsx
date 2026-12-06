import React, { useState } from 'react';
import { GitCompare } from 'lucide-react';

function computeLineDiff(leftLines, rightLines, ignoreCase, trimSpaces) {
  const norm = (line) => {
    let s = trimSpaces ? line.trim() : line;
    if (ignoreCase) s = s.toLowerCase();
    return s;
  };

  const n = leftLines.length;
  const m = rightLines.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (norm(leftLines[i]) === norm(rightLines[j])) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const diff = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (norm(leftLines[i]) === norm(rightLines[j])) {
      diff.push({ type: 'same', leftNum: i + 1, rightNum: j + 1, text: rightLines[j] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      diff.push({ type: 'del', leftNum: i + 1, rightNum: null, text: leftLines[i] });
      i++;
    } else {
      diff.push({ type: 'add', leftNum: null, rightNum: j + 1, text: rightLines[j] });
      j++;
    }
  }
  while (i < n) {
    diff.push({ type: 'del', leftNum: i + 1, rightNum: null, text: leftLines[i] });
    i++;
  }
  while (j < m) {
    diff.push({ type: 'add', leftNum: null, rightNum: j + 1, text: rightLines[j] });
    j++;
  }
  return diff;
}

export default function DiffChecker({ showToast }) {
  const [originalText, setOriginalText] = useState('const port = 3000;\nconst debug = true;\napp.listen(port);');
  const [modifiedText, setModifiedText] = useState('const port = process.env.PORT || 8080;\nconst debug = false;\nconst host = "0.0.0.0";\napp.listen(port, host);');
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [trimSpaces, setTrimSpaces] = useState(false);
  const [diffRows, setDiffRows] = useState(null);

  const runDiff = () => {
    const left = originalText.split('\n');
    const right = modifiedText.split('\n');
    const result = computeLineDiff(left, right, ignoreCase, trimSpaces);
    setDiffRows(result);
    const adds = result.filter((r) => r.type === 'add').length;
    const dels = result.filter((r) => r.type === 'del').length;
    showToast(`Diff complete: +${adds} / -${dels}`);
  };

  const addedCount = diffRows ? diffRows.filter((r) => r.type === 'add').length : 0;
  const removedCount = diffRows ? diffRows.filter((r) => r.type === 'del').length : 0;

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>Original Text / Code</label>
          <textarea
            rows="10"
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={originalText}
            onChange={(e) => setOriginalText(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Modified Text / Code</label>
          <textarea
            rows="10"
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={modifiedText}
            onChange={(e) => setModifiedText(e.target.value)}
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
          <input type="checkbox" checked={trimSpaces} onChange={(e) => setTrimSpaces(e.target.checked)} />
          <span>Ignore Leading/Trailing Whitespace</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
          <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} />
          <span>Ignore Case</span>
        </label>
      </div>

      <button onClick={runDiff} className="btn btn-primary">
        <GitCompare size={18} /> Compare Texts
      </button>

      {diffRows && (
        <div style={{ marginTop: '25px' }}>
          <p style={{ marginBottom: '12px', color: 'var(--text-muted)' }}>
            <strong style={{ color: '#10b981' }}>+{addedCount} additions</strong> •{' '}
            <strong style={{ color: '#ef4444' }}>-{removedCount} deletions</strong>
          </p>
          <div
            style={{
              border: '1px solid var(--border)',
              borderRadius: '12px',
              overflowX: 'auto',
              fontFamily: 'monospace',
              fontSize: '0.9rem',
            }}
          >
            {diffRows.map((row, idx) => {
              const bg =
                row.type === 'add'
                  ? 'rgba(16, 185, 129, 0.14)'
                  : row.type === 'del'
                  ? 'rgba(239, 68, 68, 0.14)'
                  : 'transparent';
              const prefix = row.type === 'add' ? '+' : row.type === 'del' ? '-' : ' ';
              return (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    padding: '4px 12px',
                    background: bg,
                    borderBottom: '1px solid var(--border)',
                    whiteSpace: 'pre',
                  }}
                >
                  <span style={{ width: '36px', color: 'var(--text-muted)', userSelect: 'none' }}>
                    {row.leftNum ?? ''}
                  </span>
                  <span style={{ width: '36px', color: 'var(--text-muted)', userSelect: 'none' }}>
                    {row.rightNum ?? ''}
                  </span>
                  <span style={{ width: '20px', fontWeight: 'bold' }}>{prefix}</span>
                  <span>{row.text}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}