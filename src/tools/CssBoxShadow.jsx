import React, { useState } from 'react';
import { Copy, RotateCcw } from 'lucide-react';

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function CssBoxShadow({ showToast }) {
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(14);
  const [blur, setBlur] = useState(32);
  const [spread, setSpread] = useState(-4);
  const [shadowColor, setShadowColor] = useState('#0f172a');
  const [opacity, setOpacity] = useState(0.25);
  const [inset, setInset] = useState(false);

  const shadowValue = `${inset ? 'inset ' : ''}${offsetX}px ${offsetY}px ${blur}px ${spread}px ${hexToRgba(shadowColor, opacity)}`;
  const cssCode = `box-shadow: ${shadowValue};\n-webkit-box-shadow: ${shadowValue};`;

  const resetDefaults = () => {
    setOffsetX(0);
    setOffsetY(14);
    setBlur(32);
    setSpread(-4);
    setShadowColor('#0f172a');
    setOpacity(0.25);
    setInset(false);
    showToast('Shadow reset to default');
  };

  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '54px 20px',
          marginBottom: '26px',
          borderRadius: '16px',
          border: '1px solid var(--border)',
          background: 'var(--bg-main)',
        }}
      >
        <div
          style={{
            width: '210px',
            height: '130px',
            borderRadius: '16px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            boxShadow: shadowValue,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: '600',
            color: 'var(--text-main)',
          }}
        >
          Preview Card
        </div>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>Horizontal Offset X ({offsetX}px)</label>
          <input type="range" min="-80" max="80" className="form-control" value={offsetX} onChange={(e) => setOffsetX(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label>Vertical Offset Y ({offsetY}px)</label>
          <input type="range" min="-80" max="80" className="form-control" value={offsetY} onChange={(e) => setOffsetY(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label>Blur Radius ({blur}px)</label>
          <input type="range" min="0" max="120" className="form-control" value={blur} onChange={(e) => setBlur(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label>Spread Radius ({spread}px)</label>
          <input type="range" min="-50" max="50" className="form-control" value={spread} onChange={(e) => setSpread(Number(e.target.value))} />
        </div>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Shadow Color</label>
          <input type="color" className="form-control" style={{ height: '48px', padding: '6px' }} value={shadowColor} onChange={(e) => setShadowColor(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Opacity ({opacity})</label>
          <input type="range" min="0.05" max="1" step="0.05" className="form-control" value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
        </div>
        <div className="form-group" style={{ display: 'flex', alignItems: 'center', paddingTop: '24px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
            <input type="checkbox" checked={inset} onChange={(e) => setInset(e.target.checked)} style={{ width: '18px', height: '18px' }} />
            <span>Inset Shadow</span>
          </label>
        </div>
      </div>

      <div className="form-group">
        <label>Generated CSS</label>
        <textarea rows="3" readOnly className="form-control" style={{ fontFamily: 'monospace' }} value={cssCode} />
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(cssCode);
            showToast('Box-shadow CSS copied');
          }}
          className="btn btn-primary"
        >
          <Copy size={18} /> Copy CSS
        </button>
        <button onClick={resetDefaults} className="btn btn-secondary">
          <RotateCcw size={18} /> Reset
        </button>
      </div>
    </div>
  );
}