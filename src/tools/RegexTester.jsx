import React, { useState } from 'react';
import { Copy } from 'lucide-react';

export default function RegexTester({ showToast }) {
  const [pattern, setPattern] = useState('\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}\\b');
  const [flags, setFlags] = useState({ g: true, i: true, m: false, s: false });
  const [testText, setTestText] = useState(
    'Contact support@ilovetools.dev or sales@softwareindex.pk for enterprise licensing details.'
  );

  const flagStr = Object.entries(flags)
    .filter(([, active]) => active)
    .map(([k]) => k)
    .join('');

  const analysis = (() => {
    if (!pattern) return { error: null, matches: [], segments: [{ text: testText, isMatch: false }] };
    try {
      const execFlags = flagStr.includes('g') ? flagStr : flagStr + 'g';
      const rx = new RegExp(pattern, execFlags);
      const matches = [];
      const segments = [];
      let lastIndex = 0;
      let m;

      while ((m = rx.exec(testText)) !== null) {
        if (m[0].length === 0) {
          rx.lastIndex++;
          continue;
        }
        if (m.index > lastIndex) {
          segments.push({ text: testText.slice(lastIndex, m.index), isMatch: false });
        }
        segments.push({ text: m[0], isMatch: true });
        matches.push({
          value: m[0],
          index: m.index,
          groups: m.slice(1),
        });
        lastIndex = m.index + m[0].length;
        if (!flagStr.includes('g')) break;
      }

      if (lastIndex < testText.length) {
        segments.push({ text: testText.slice(lastIndex), isMatch: false });
      }
      return { error: null, matches, segments };
    } catch (err) {
      return { error: err.message, matches: [], segments: [{ text: testText, isMatch: false }] };
    }
  })();

  const toggleFlag = (key) => {
    setFlags((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Regular Expression Pattern</label>
        <input
          type="text"
          className="form-control"
          style={{ fontFamily: 'monospace', fontSize: '1.05rem' }}
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          placeholder="Enter regex pattern without slashes..."
        />
      </div>

      <div style={{ display: 'flex', gap: '18px', flexWrap: 'wrap', marginBottom: '20px' }}>
        {[
          { k: 'g', label: 'Global (g)' },
          { k: 'i', label: 'Case Insensitive (i)' },
          { k: 'm', label: 'Multiline (m)' },
          { k: 's', label: 'DotAll (s)' },
        ].map((f) => (
          <label key={f.k} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input type="checkbox" checked={flags[f.k]} onChange={() => toggleFlag(f.k)} />
            <span>{f.label}</span>
          </label>
        ))}
      </div>

      {analysis.error && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '10px',
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid #ef4444',
            color: '#ef4444',
            marginBottom: '16px',
            fontFamily: 'monospace',
          }}
        >
          Invalid RegExp: {analysis.error}
        </div>
      )}

      <div className="form-group">
        <label>Test String</label>
        <textarea
          rows="6"
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          value={testText}
          onChange={(e) => setTestText(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label>Live Match Highlight ({analysis.matches.length} match{analysis.matches.length === 1 ? '' : 'es'})</label>
        <div
          style={{
            padding: '16px',
            borderRadius: '12px',
            border: '1px solid var(--border)',
            background: 'var(--bg-card)',
            fontFamily: 'monospace',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            minHeight: '80px',
            lineHeight: '1.6',
          }}
        >
          {analysis.segments.map((seg, i) =>
            seg.isMatch ? (
              <mark
                key={i}
                style={{
                  background: 'rgba(79, 70, 229, 0.28)',
                  color: 'inherit',
                  padding: '2px 4px',
                  borderRadius: '4px',
                  borderBottom: '2px solid #4f46e5',
                }}
              >
                {seg.text}
              </mark>
            ) : (
              <span key={i}>{seg.text}</span>
            )
          )}
        </div>
      </div>

      {analysis.matches.length > 0 && (
        <div style={{ marginTop: '18px' }}>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(analysis.matches.map((m) => m.value).join('\n'));
              showToast('Matched strings copied');
            }}
            className="btn btn-secondary"
          >
            <Copy size={18} /> Copy All Matches
          </button>
        </div>
      )}
    </div>
  );
}