import React, { useState } from 'react';
import { FileJson, Minimize2, Copy } from 'lucide-react';

function sortKeysDeep(value) {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .reduce((acc, key) => {
        acc[key] = sortKeysDeep(value[key]);
        return acc;
      }, {});
  }
  return value;
}

export default function JsonFormat({ showToast }) {
  const [rawJson, setRawJson] = useState('{"project":"I Love Tools","version":1,"features":["offline","fast","private"]}');
  const [indent, setIndent] = useState('2');
  const [sortKeys, setSortKeys] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const formatJson = (minify = false) => {
    try {
      let parsed = JSON.parse(rawJson);
      if (sortKeys) parsed = sortKeysDeep(parsed);
      const space = minify ? 0 : indent === 'tab' ? '\t' : Number(indent);
      setRawJson(JSON.stringify(parsed, null, space));
      setErrorMsg('');
      showToast(minify ? 'JSON minified' : 'Valid JSON formatted');
    } catch (err) {
      setErrorMsg(err.message);
      showToast('Invalid JSON syntax', 'error');
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>Indentation</label>
          <select className="form-control" value={indent} onChange={(e) => setIndent(e.target.value)}>
            <option value="2">2 Spaces</option>
            <option value="4">4 Spaces</option>
            <option value="tab">Tab</option>
          </select>
        </div>
        <div className="form-group" style={{ display: 'flex', alignItems: 'center', paddingTop: '24px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={sortKeys}
              onChange={(e) => setSortKeys(e.target.checked)}
              style={{ width: '18px', height: '18px' }}
            />
            <span>Sort Object Keys Alphabetically</span>
          </label>
        </div>
      </div>

      <div className="form-group">
        <label>JSON Editor</label>
        <textarea
          rows="13"
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          value={rawJson}
          onChange={(e) => setRawJson(e.target.value)}
        />
      </div>

      {errorMsg && (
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
          Syntax Error: {errorMsg}
        </div>
      )}

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={() => formatJson(false)} className="btn btn-primary">
          <FileJson size={18} /> Format / Validate
        </button>
        <button onClick={() => formatJson(true)} className="btn btn-secondary">
          <Minimize2 size={18} /> Minify
        </button>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(rawJson);
            showToast('JSON copied');
          }}
          className="btn btn-secondary"
        >
          <Copy size={18} /> Copy JSON
        </button>
      </div>
    </div>
  );
}