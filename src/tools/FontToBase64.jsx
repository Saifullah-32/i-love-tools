import React, { useState, useEffect } from 'react';
import { Type, Copy } from 'lucide-react';

function detectFontFormat(filename) {
  const ext = filename.split('.').pop()?.toLowerCase();
  if (ext === 'woff2') return 'woff2';
  if (ext === 'woff') return 'woff';
  if (ext === 'otf') return 'opentype';
  return 'truetype';
}

export default function FontToBase64({ showToast }) {
  const [fontName, setFontName] = useState('CustomBrandFont');
  const [fontWeight, setFontWeight] = useState('400');
  const [dataUri, setDataUri] = useState('');
  const [formatHint, setFormatHint] = useState('truetype');
  const [previewFamily, setPreviewFamily] = useState('');

  useEffect(() => {
    if (!dataUri) return;
    const uniqueName = `PreviewFont_${Date.now()}`;
    const styleEl = document.createElement('style');
    styleEl.textContent = `@font-face { font-family: '${uniqueName}'; src: url('${dataUri}') format('${formatHint}'); }`;
    document.head.appendChild(styleEl);
    setPreviewFamily(uniqueName);
    return () => {
      document.head.removeChild(styleEl);
    };
  }, [dataUri, formatHint]);

  const handleFontFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const base = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (base) setFontName(base);
    setFormatHint(detectFontFormat(file.name));

    const reader = new FileReader();
    reader.onload = () => {
      setDataUri(String(reader.result || ''));
      showToast('Font encoded to Base64');
    };
    reader.readAsDataURL(file);
  };

  const cssSnippet = dataUri
    ? `@font-face {\n  font-family: '${fontName.trim() || 'CustomFont'}';\n  src: url('${dataUri}') format('${formatHint}');\n  font-weight: ${fontWeight};\n  font-style: normal;\n  font-display: swap;\n}`
    : '';

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload Font File (.ttf, .otf, .woff, .woff2)</label>
        <input type="file" accept=".ttf,.otf,.woff,.woff2,font/*" onChange={handleFontFile} className="file-input" />
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>CSS font-family Name</label>
          <input type="text" className="form-control" value={fontName} onChange={(e) => setFontName(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Font Weight</label>
          <select className="form-control" value={fontWeight} onChange={(e) => setFontWeight(e.target.value)}>
            <option value="300">300 (Light)</option>
            <option value="400">400 (Regular)</option>
            <option value="500">500 (Medium)</option>
            <option value="600">600 (Semi-Bold)</option>
            <option value="700">700 (Bold)</option>
          </select>
        </div>
      </div>

      {dataUri && (
        <>
          <div
            style={{
              padding: '22px',
              borderRadius: '14px',
              border: '1px solid var(--border)',
              background: 'var(--bg-card)',
              marginBottom: '20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', marginBottom: '10px', fontSize: '0.9rem' }}>
              <Type size={16} /> <span>Live Font Preview</span>
            </div>
            <p style={{ fontFamily: `'${previewFamily}', sans-serif`, fontSize: '1.5rem', margin: 0 }}>
              The quick brown fox jumps over the lazy dog — 0123456789
            </p>
          </div>

          <div className="form-group">
            <label>Generated @font-face CSS</label>
            <textarea rows="8" readOnly className="form-control" style={{ fontFamily: 'monospace' }} value={cssSnippet} />
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(cssSnippet);
                showToast('@font-face CSS copied');
              }}
              className="btn btn-primary"
            >
              <Copy size={18} /> Copy @font-face CSS
            </button>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(dataUri);
                showToast('Raw Base64 Data URI copied');
              }}
              className="btn btn-secondary"
            >
              <Copy size={18} /> Copy Raw Data URI
            </button>
          </div>
        </>
      )}
    </div>
  );
}