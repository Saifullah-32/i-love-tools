import React, { useState, useEffect } from 'react';
import { Image, Download } from 'lucide-react';

export default function SvgToPng({ showToast }) {
  const [svgCode, setSvgCode] = useState(
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" rx="36" fill="#4f46e5"/><circle cx="120" cy="120" r="64" fill="#ffffff"/></svg>'
  );
  const [scale, setScale] = useState(2);
  const [pngUrl, setPngUrl] = useState(null);

  useEffect(() => {
    return () => {
      if (pngUrl) URL.revokeObjectURL(pngUrl);
    };
  }, [pngUrl]);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const text = await file.text();
    setSvgCode(text);
    showToast('SVG file loaded');
  };

  const handleConvert = () => {
    if (!svgCode.trim()) return;
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(svgCode, 'image/svg+xml');
      const svgEl = doc.querySelector('svg');
      if (!svgEl) {
        showToast('Invalid SVG markup', 'error');
        return;
      }

      if (!svgEl.getAttribute('xmlns')) {
        svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      }

      let width = parseFloat(svgEl.getAttribute('width'));
      let height = parseFloat(svgEl.getAttribute('height'));
      if (!width || !height) {
        const viewBox = svgEl.getAttribute('viewBox');
        if (viewBox) {
          const parts = viewBox.trim().split(/[\s,]+/).map(Number);
          if (parts.length === 4) {
            width = parts[2];
            height = parts[3];
          }
        }
      }
      width = width || 512;
      height = height || 512;

      const serialized = new XMLSerializer().serializeToString(svgEl);
      const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);

      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * Number(scale));
        canvas.height = Math.round(height * Number(scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);

        canvas.toBlob((blob) => {
          if (pngUrl) URL.revokeObjectURL(pngUrl);
          setPngUrl(URL.createObjectURL(blob));
          showToast(`Rendered ${canvas.width}×${canvas.height} PNG`);
        }, 'image/png');
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        showToast('Failed to render SVG', 'error');
      };
      img.src = url;
    } catch {
      showToast('Error parsing SVG', 'error');
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload SVG File (Optional)</label>
        <input type="file" accept=".svg,image/svg+xml" onChange={handleFileUpload} className="file-input" />
      </div>

      <div className="form-group">
        <label>Or Paste Raw SVG Code</label>
        <textarea
          rows="6"
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          value={svgCode}
          onChange={(e) => setSvgCode(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label>Resolution Multiplier</label>
        <select className="form-control" value={scale} onChange={(e) => setScale(e.target.value)}>
          <option value="1">1x (Standard)</option>
          <option value="2">2x (Retina / High-DPI)</option>
          <option value="3">3x (Ultra HD)</option>
          <option value="4">4x (Print Quality)</option>
        </select>
      </div>

      <button onClick={handleConvert} className="btn btn-primary">
        <Image size={20} /> Convert SVG to PNG
      </button>

      {pngUrl && (
        <div style={{ marginTop: '30px' }}>
          <img
            src={pngUrl}
            alt="Rendered PNG"
            style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '12px', border: '1px solid var(--border)', marginBottom: '15px' }}
          />
          <br />
          <a href={pngUrl} download="converted-graphic.png" className="btn btn-secondary">
            <Download size={20} /> Download PNG
          </a>
        </div>
      )}
    </div>
  );
}