import React, { useState, useEffect } from 'react';
import { ImagePlus, Download } from 'lucide-react';

const THEMES = {
  midnight: {
    label: 'Midnight Indigo',
    bgStart: '#312e81',
    bgEnd: '#0f172a',
    cardBg: '#0b1120',
    text: '#e2e8f0',
    lineNum: '#64748b',
    title: '#94a3b8',
  },
  sunset: {
    label: 'Sunset Peach',
    bgStart: '#ec4899',
    bgEnd: '#f59e0b',
    cardBg: '#18181b',
    text: '#f4f4f5',
    lineNum: '#71717a',
    title: '#a1a1aa',
  },
  ocean: {
    label: 'Ocean Cyan',
    bgStart: '#0284c7',
    bgEnd: '#10b981',
    cardBg: '#0f172a',
    text: '#f8fafc',
    lineNum: '#64748b',
    title: '#94a3b8',
  },
  light: {
    label: 'Clean Paper Light',
    bgStart: '#e2e8f0',
    bgEnd: '#cbd5e1',
    cardBg: '#ffffff',
    text: '#1e293b',
    lineNum: '#94a3b8',
    title: '#64748b',
  },
};

export default function CodeToImage({ showToast }) {
  const [code, setCode] = useState(
    `function greetDeveloper(name) {\n  const message = \`Welcome back, \${name}!\`;\n  return {\n    status: 'ready',\n    message,\n  };\n}`
  );
  const [windowTitle, setWindowTitle] = useState('app.js');
  const [themeKey, setThemeKey] = useState('midnight');
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [imgUrl, setImgUrl] = useState(null);

  useEffect(() => {
    return () => {
      if (imgUrl) URL.revokeObjectURL(imgUrl);
    };
  }, [imgUrl]);

  const renderImage = () => {
    const theme = THEMES[themeKey];
    const lines = code.replace(/\t/g, '  ').split('\n');
    const fontSize = 16;
    const lineHeight = 26;
    const charWidth = 9.6;
    const outerPad = 56;
    const innerPadX = 28;
    const headerHeight = 46;
    const bottomPad = 26;
    const gutterWidth = showLineNumbers ? 44 : 0;

    const maxChars = Math.max(28, ...lines.map((l) => l.length));
    const cardWidth = Math.min(1100, Math.max(460, Math.ceil(maxChars * charWidth + innerPadX * 2 + gutterWidth)));
    const cardHeight = headerHeight + lines.length * lineHeight + bottomPad;

    const totalW = cardWidth + outerPad * 2;
    const totalH = cardHeight + outerPad * 2;
    const dpr = 2;

    const canvas = document.createElement('canvas');
    canvas.width = totalW * dpr;
    canvas.height = totalH * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    // Outer gradient backdrop
    const grad = ctx.createLinearGradient(0, 0, totalW, totalH);
    grad.addColorStop(0, theme.bgStart);
    grad.addColorStop(1, theme.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, totalW, totalH);

    // Window card with drop shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = theme.cardBg;
    ctx.beginPath();
    ctx.roundRect(outerPad, outerPad, cardWidth, cardHeight, 16);
    ctx.fill();
    ctx.restore();

    // Window traffic lights
    const dotY = outerPad + 23;
    const dotColors = ['#ef4444', '#f59e0b', '#10b981'];
    dotColors.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(outerPad + 24 + i * 20, dotY, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Window title
    if (windowTitle.trim()) {
      ctx.fillStyle = theme.title;
      ctx.font = '600 13px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(windowTitle.trim(), outerPad + cardWidth / 2, dotY + 4);
    }

    // Code lines
    ctx.font = `${fontSize}px "Fira Code", Consolas, Monaco, monospace`;
    ctx.textAlign = 'left';

    lines.forEach((line, idx) => {
      const y = outerPad + headerHeight + 16 + idx * lineHeight;
      if (showLineNumbers) {
        ctx.fillStyle = theme.lineNum;
        ctx.fillText(String(idx + 1).padStart(2, ' '), outerPad + innerPadX, y);
      }
      ctx.fillStyle = theme.text;
      ctx.fillText(line, outerPad + innerPadX + gutterWidth, y);
    });

    canvas.toBlob((blob) => {
      if (imgUrl) URL.revokeObjectURL(imgUrl);
      setImgUrl(URL.createObjectURL(blob));
      showToast('Code snippet rendered to PNG');
    }, 'image/png');
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>Backdrop Theme</label>
          <select className="form-control" value={themeKey} onChange={(e) => setThemeKey(e.target.value)}>
            {Object.entries(THEMES).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Window Filename</label>
          <input type="text" className="form-control" value={windowTitle} onChange={(e) => setWindowTitle(e.target.value)} />
        </div>
        <div className="form-group" style={{ display: 'flex', alignItems: 'center', paddingTop: '24px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input type="checkbox" checked={showLineNumbers} onChange={(e) => setShowLineNumbers(e.target.checked)} />
            <span>Show Line Numbers</span>
          </label>
        </div>
      </div>

      <div className="form-group">
        <label>Code Snippet</label>
        <textarea
          rows="9"
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
      </div>

      <button onClick={renderImage} className="btn btn-primary">
        <ImagePlus size={18} /> Render Code Image
      </button>

      {imgUrl && (
        <div style={{ marginTop: '28px' }}>
          <img
            src={imgUrl}
            alt="Code Snippet"
            style={{ maxWidth: '100%', borderRadius: '14px', border: '1px solid var(--border)', marginBottom: '15px' }}
          />
          <br />
          <a href={imgUrl} download="code-snippet.png" className="btn btn-secondary">
            <Download size={18} /> Download High-Res PNG
          </a>
        </div>
      )}
    </div>
  );
}