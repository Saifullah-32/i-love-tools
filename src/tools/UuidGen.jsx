import React, { useState, useEffect } from 'react';
import { RefreshCw, Copy, Download } from 'lucide-react';

function createUuidV4() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export default function UuidGen({ showToast }) {
  const [count, setCount] = useState(10);
  const [uppercase, setUppercase] = useState(false);
  const [noHyphens, setNoHyphens] = useState(false);
  const [asJsonArray, setAsJsonArray] = useState(false);
  const [output, setOutput] = useState('');
  const [downloadUrl, setDownloadUrl] = useState(null);

  const generateList = () => {
    const total = Math.max(1, Math.min(1000, Number(count) || 10));
    const list = Array.from({ length: total }, () => {
      let id = createUuidV4();
      if (noHyphens) id = id.replace(/-/g, '');
      if (uppercase) id = id.toUpperCase();
      return id;
    });

    const formatted = asJsonArray ? JSON.stringify(list, null, 2) : list.join('\n');
    setOutput(formatted);

    const blob = new Blob([formatted], { type: 'text/plain;charset=utf-8' });
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setDownloadUrl(URL.createObjectURL(blob));
  };

  useEffect(() => {
    generateList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Quantity (1 – 1,000)</label>
        <input
          type="number"
          min="1"
          max="1000"
          className="form-control"
          value={count}
          onChange={(e) => setCount(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
          <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} />
          <span>UPPERCASE</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
          <input type="checkbox" checked={noHyphens} onChange={(e) => setNoHyphens(e.target.checked)} />
          <span>Remove Hyphens</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
          <input type="checkbox" checked={asJsonArray} onChange={(e) => setAsJsonArray(e.target.checked)} />
          <span>JSON Array Format</span>
        </label>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <button
          onClick={() => {
            generateList();
            showToast('Generated new UUIDs');
          }}
          className="btn btn-primary"
        >
          <RefreshCw size={18} /> Generate UUIDs
        </button>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(output);
            showToast('UUIDs copied');
          }}
          className="btn btn-secondary"
        >
          <Copy size={18} /> Copy All
        </button>
        {downloadUrl && (
          <a href={downloadUrl} download={asJsonArray ? 'uuids.json' : 'uuids.txt'} className="btn btn-secondary">
            <Download size={18} /> Download
          </a>
        )}
      </div>

      <div className="form-group">
        <label>Generated v4 UUIDs</label>
        <textarea
          rows="12"
          readOnly
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          value={output}
        />
      </div>
    </div>
  );
}