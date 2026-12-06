import React, { useState } from 'react';
import { Link2, Copy } from 'lucide-react';

export default function UrlEncoder({ showToast }) {
  const [input, setInput] = useState('https://ilovetools.dev/search?q=react & vite hooks&tag=client-side');
  const [output, setOutput] = useState('');
  const [encodeMode, setEncodeMode] = useState('component');

  const handleEncode = () => {
    try {
      const encoded = encodeMode === 'component' ? encodeURIComponent(input) : encodeURI(input);
      setOutput(encoded);
      showToast('URL encoded');
    } catch {
      showToast('Failed to encode input', 'error');
    }
  };

  const handleDecode = () => {
    try {
      const decoded = encodeMode === 'component' ? decodeURIComponent(input) : decodeURI(input);
      setOutput(decoded);
      showToast('URL decoded');
    } catch {
      showToast('Malformed URI sequence', 'error');
    }
  };

  const queryParams = (() => {
    try {
      const target = output.startsWith('http') ? output : input;
      if (!target.includes('?')) return [];
      const u = new URL(target.startsWith('http') ? target : `https://example.com/${target.replace(/^\//, '')}`);
      return Array.from(u.searchParams.entries());
    } catch {
      return [];
    }
  })();

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Encoding Scope</label>
        <select className="form-control" value={encodeMode} onChange={(e) => setEncodeMode(e.target.value)}>
          <option value="component">Query Parameter / Component (encodeURIComponent — encodes :, /, ?, &)</option>
          <option value="full">Full URL (encodeURI — preserves protocol & path slashes)</option>
        </select>
      </div>

      <div className="form-group">
        <label>Input Text or URL</label>
        <textarea
          rows="5"
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <button onClick={handleEncode} className="btn btn-primary">
          <Link2 size={18} /> Encode
        </button>
        <button onClick={handleDecode} className="btn btn-secondary">
          Decode
        </button>
      </div>

      {output && (
        <div className="form-group">
          <label>Result</label>
          <textarea
            rows="5"
            readOnly
            className="form-control"
            style={{ fontFamily: 'monospace', marginBottom: '12px' }}
            value={output}
          />
          <button
            onClick={() => {
              navigator.clipboard?.writeText(output);
              showToast('Result copied');
            }}
            className="btn btn-secondary"
          >
            <Copy size={18} /> Copy Result
          </button>
        </div>
      )}

      {queryParams.length > 0 && (
        <div style={{ marginTop: '24px' }}>
          <h3 style={{ fontSize: '1.05rem', marginBottom: '10px' }}>Detected Query Parameters</h3>
          <div style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden' }}>
            {queryParams.map(([k, v], i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderBottom: i < queryParams.length - 1 ? '1px solid var(--border)' : 'none',
                  fontFamily: 'monospace',
                }}
              >
                <strong>{k}</strong>
                <span style={{ color: 'var(--text-muted)' }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}