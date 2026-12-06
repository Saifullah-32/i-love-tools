import React, { useState, useMemo } from 'react';
import { ArrowLeftRight, Copy } from 'lucide-react';

function parseHexColor(hex) {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
    normalized: `#${full.toLowerCase()}`,
  };
}

function relativeLuminance({ r, g, b }) {
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export default function ContrastChecker({ showToast }) {
  const [fgColor, setFgColor] = useState('#ffffff');
  const [bgColor, setBgColor] = useState('#4f46e5');

  const analysis = useMemo(() => {
    const fg = parseHexColor(fgColor) || { r: 255, g: 255, b: 255, normalized: '#ffffff' };
    const bg = parseHexColor(bgColor) || { r: 79, g: 70, b: 229, normalized: '#4f46e5' };
    const lum1 = relativeLuminance(fg);
    const lum2 = relativeLuminance(bg);
    const brightest = Math.max(lum1, lum2);
    const darkest = Math.min(lum1, lum2);
    const ratio = (brightest + 0.05) / (darkest + 0.05);

    return {
      fg,
      bg,
      ratio,
      aaNormal: ratio >= 4.5,
      aaaNormal: ratio >= 7.0,
      aaLarge: ratio >= 3.0,
      aaaLarge: ratio >= 4.5,
    };
  }, [fgColor, bgColor]);

  const swapColors = () => {
    setFgColor(analysis.bg.normalized);
    setBgColor(analysis.fg.normalized);
  };

  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          padding: '34px 26px',
          borderRadius: '18px',
          background: analysis.bg.normalized,
          color: analysis.fg.normalized,
          border: '1px solid var(--border)',
          marginBottom: '24px',
        }}
      >
        <div style={{ fontSize: '0.9rem', opacity: 0.85, marginBottom: '6px' }}>
          Contrast Ratio: <strong>{analysis.ratio.toFixed(2)} : 1</strong>
        </div>
        <h2 style={{ margin: '0 0 10px 0', fontSize: '1.75rem', fontWeight: '800' }}>
          Large Heading Sample (24px Bold)
        </h2>
        <p style={{ margin: 0, fontSize: '1rem', lineHeight: 1.6 }}>
          Normal body paragraph text sample (16px). Accessible color contrast ensures users with low vision or color deficiencies can read content comfortably.
        </p>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Text / Foreground Color</label>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              type="color"
              className="form-control"
              style={{ width: '64px', height: '46px', padding: '4px' }}
              value={analysis.fg.normalized}
              onChange={(e) => setFgColor(e.target.value)}
            />
            <input
              type="text"
              className="form-control"
              style={{ fontFamily: 'monospace' }}
              value={fgColor}
              onChange={(e) => setFgColor(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label>Background Color</label>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              type="color"
              className="form-control"
              style={{ width: '64px', height: '46px', padding: '4px' }}
              value={analysis.bg.normalized}
              onChange={(e) => setBgColor(e.target.value)}
            />
            <input
              type="text"
              className="form-control"
              style={{ fontFamily: 'monospace' }}
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '22px' }}>
        {[
          { label: 'WCAG AA Normal Text (≥ 4.5:1)', pass: analysis.aaNormal },
          { label: 'WCAG AAA Normal Text (≥ 7.0:1)', pass: analysis.aaaNormal },
          { label: 'WCAG AA Large Text (≥ 3.0:1)', pass: analysis.aaLarge },
          { label: 'WCAG AAA Large Text (≥ 4.5:1)', pass: analysis.aaaLarge },
        ].map((item) => (
          <div
            key={item.label}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '14px',
              padding: '16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: '0.92rem' }}>{item.label}</span>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                fontWeight: '700',
                fontSize: '0.82rem',
                background: item.pass ? 'rgba(16, 185, 129, 0.16)' : 'rgba(239, 68, 68, 0.16)',
                color: item.pass ? '#10b981' : '#ef4444',
              }}
            >
              {item.pass ? 'PASS' : 'FAIL'}
            </span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={swapColors} className="btn btn-secondary">
          <ArrowLeftRight size={18} /> Swap Colors
        </button>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(`color: ${analysis.fg.normalized}; background-color: ${analysis.bg.normalized}; /* Contrast ${analysis.ratio.toFixed(2)}:1 */`);
            showToast('CSS color pair copied');
          }}
          className="btn btn-primary"
        >
          <Copy size={18} /> Copy CSS Pair
        </button>
      </div>
    </div>
  );
}