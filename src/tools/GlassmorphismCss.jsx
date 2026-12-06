import React, { useState } from 'react';
import { Copy } from 'lucide-react';

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export default function GlassmorphismCss({ showToast }) {
  const [blurVal, setBlurVal] = useState(14);
  const [bgOpacity, setBgOpacity] = useState(0.22);
  const [borderOpacity, setBorderOpacity] = useState(0.35);
  const [borderRadius, setBorderRadius] = useState(18);
  const [tintColor, setTintColor] = useState('#ffffff');

  const { r, g, b } = hexToRgb(tintColor);
  const bgRgba = `rgba(${r}, ${g}, ${b}, ${bgOpacity})`;
  const borderRgba = `rgba(${r}, ${g}, ${b}, ${borderOpacity})`;

  const cssOutput = [
    `background: ${bgRgba};`,
    `backdrop-filter: blur(${blurVal}px);`,
    `-webkit-backdrop-filter: blur(${blurVal}px);`,
    `border-radius: ${borderRadius}px;`,
    `border: 1px solid ${borderRgba};`,
  ].join('\n');

  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          position: 'relative',
          padding: '50px 20px',
          marginBottom: '26px',
          borderRadius: '18px',
          background: 'linear-gradient(135deg, #4f46e5 0%, #ec4899 52%, #f59e0b 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            width: '130px',
            height: '130px',
            borderRadius: '50%',
            background: '#fef08a',
            top: '18px',
            left: '22%',
          }}
        />
        <div
          style={{
            position: 'relative',
            width: '290px',
            padding: '28px 24px',
            background: bgRgba,
            backdropFilter: `blur(${blurVal}px)`,
            WebkitBackdropFilter: `blur(${blurVal}px)`,
            borderRadius: `${borderRadius}px`,
            border: `1px solid ${borderRgba}`,
            color: '#ffffff',
            textAlign: 'center',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.18)',
          }}
        >
          <h3 style={{ margin: '0 0 8px 0', fontSize: '1.2rem' }}>Glassmorphic Card</h3>
          <p style={{ margin: 0, fontSize: '0.92rem', opacity: 0.92 }}>
            Live frosted backdrop-filter preview
          </p>
        </div>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Backdrop Blur ({blurVal}px)</label>
          <input type="range" min="0" max="40" className="form-control" value={blurVal} onChange={(e) => setBlurVal(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label>Surface Opacity ({bgOpacity})</label>
          <input type="range" min="0.05" max="0.85" step="0.01" className="form-control" value={bgOpacity} onChange={(e) => setBgOpacity(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label>Border Opacity ({borderOpacity})</label>
          <input type="range" min="0" max="1" step="0.05" className="form-control" value={borderOpacity} onChange={(e) => setBorderOpacity(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label>Border Radius ({borderRadius}px)</label>
          <input type="range" min="0" max="48" className="form-control" value={borderRadius} onChange={(e) => setBorderRadius(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label>Glass Tint Color</label>
          <input type="color" className="form-control" style={{ height: '48px', padding: '6px' }} value={tintColor} onChange={(e) => setTintColor(e.target.value)} />
        </div>
      </div>

      <div className="form-group">
        <label>Generated CSS</label>
        <textarea rows="6" readOnly className="form-control" style={{ fontFamily: 'monospace' }} value={cssOutput} />
      </div>

      <button
        onClick={() => {
          navigator.clipboard?.writeText(cssOutput);
          showToast('Glassmorphism CSS copied');
        }}
        className="btn btn-primary"
      >
        <Copy size={18} /> Copy CSS
      </button>
    </div>
  );
}