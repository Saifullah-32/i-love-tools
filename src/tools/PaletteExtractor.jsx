import React, { useState } from 'react';
import { Pipette, Copy } from 'lucide-react';

export default function PaletteExtractor({ showToast }) {
  const [colors, setColors] = useState([]);
  const [preview, setPreview] = useState('');

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);

    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 100;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 100, 100);
      const { data } = ctx.getImageData(0, 0, 100, 100);

      const buckets = {};
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue;
        const r = Math.round(data[i] / 32) * 32;
        const g = Math.round(data[i + 1] / 32) * 32;
        const b = Math.round(data[i + 2] / 32) * 32;
        const clamp = (v) => Math.min(255, Math.max(0, v));
        const hex = `#${[clamp(r), clamp(g), clamp(b)]
          .map((x) => x.toString(16).padStart(2, '0'))
          .join('')}`;
        buckets[hex] = (buckets[hex] || 0) + 1;
      }

      const sorted = Object.entries(buckets)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([hex]) => hex);

      setColors(sorted);
      showToast('Color palette extracted');
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const copyHex = (hex) => {
    navigator.clipboard?.writeText(hex);
    showToast(`Copied ${hex}`);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload Image</label>
        <input type="file" accept="image/*" onChange={handleImage} className="file-input" />
      </div>

      {preview && (
        <div style={{ marginBottom: '20px' }}>
          <img src={preview} alt="Source" style={{ maxHeight: '220px', borderRadius: '12px', border: '1px solid var(--border)' }} />
        </div>
      )}

      {colors.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '14px', marginTop: '20px' }}>
          {colors.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => copyHex(hex)}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                padding: '10px',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div style={{ height: '56px', borderRadius: '8px', background: hex, marginBottom: '8px' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'monospace', fontSize: '0.9rem' }}>
                <span>{hex}</span>
                <Copy size={14} />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}