import React, { useState, useEffect } from 'react';
import { LayoutGrid, Download, Copy } from 'lucide-react';

export default function SpriteSheetGen({ showToast }) {
  const [files, setFiles] = useState([]);
  const [columns, setColumns] = useState(4);
  const [tileSize, setTileSize] = useState(64);
  const [padding, setPadding] = useState(4);
  const [spriteUrl, setSpriteUrl] = useState(null);
  const [cssOutput, setCssOutput] = useState('');

  useEffect(() => {
    return () => {
      if (spriteUrl) URL.revokeObjectURL(spriteUrl);
    };
  }, [spriteUrl]);

  const buildSpriteSheet = async () => {
    if (files.length === 0) return;
    const cols = Math.max(1, Math.min(20, Number(columns) || 4));
    const size = Math.max(16, Math.min(512, Number(tileSize) || 64));
    const pad = Math.max(0, Math.min(64, Number(padding) || 0));

    const loaded = [];
    for (const file of files) {
      const url = URL.createObjectURL(file);
      const img = new window.Image();
      img.src = url;
      await new Promise((resolve) => {
        img.onload = resolve;
      });
      loaded.push({ name: file.name, img, url });
    }

    const rows = Math.ceil(loaded.length / cols);
    const cellSpan = size + pad;
    const canvas = document.createElement('canvas');
    canvas.width = cols * cellSpan - pad;
    canvas.height = rows * cellSpan - pad;
    const ctx = canvas.getContext('2d');

    const cssLines = [
      `.sprite-icon {\n  display: inline-block;\n  width: ${size}px;\n  height: ${size}px;\n  background-image: url('sprite-sheet.png');\n  background-repeat: no-repeat;\n}`,
    ];

    loaded.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = col * cellSpan;
      const y = row * cellSpan;

      ctx.drawImage(item.img, x, y, size, size);
      URL.revokeObjectURL(item.url);

      const slug = item.name
        .replace(/\.[^/.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || `icon-${idx + 1}`;

      cssLines.push(`.sprite-${slug} {\n  background-position: -${x}px -${y}px;\n}`);
    });

    canvas.toBlob((blob) => {
      if (spriteUrl) URL.revokeObjectURL(spriteUrl);
      setSpriteUrl(URL.createObjectURL(blob));
      setCssOutput(cssLines.join('\n\n'));
      showToast(`Packed ${loaded.length} icons into sprite sheet`);
    }, 'image/png');
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Select Icon Images (PNG, SVG, WebP)</label>
        <input type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files))} className="file-input" />
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Columns</label>
          <input type="number" min="1" max="20" className="form-control" value={columns} onChange={(e) => setColumns(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Icon Tile Size (px)</label>
          <input type="number" min="16" max="512" className="form-control" value={tileSize} onChange={(e) => setTileSize(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Gap Padding (px)</label>
          <input type="number" min="0" max="64" className="form-control" value={padding} onChange={(e) => setPadding(e.target.value)} />
        </div>
      </div>

      <button onClick={buildSpriteSheet} disabled={files.length === 0} className="btn btn-primary">
        <LayoutGrid size={18} /> Generate Sprite Sheet
      </button>

      {spriteUrl && (
        <div style={{ marginTop: '28px' }}>
          <div style={{ marginBottom: '15px', padding: '16px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-card)' }}>
            <img src={spriteUrl} alt="Sprite Sheet" style={{ maxWidth: '100%', imageRendering: 'pixelated' }} />
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px' }}>
            <a href={spriteUrl} download="sprite-sheet.png" className="btn btn-secondary">
              <Download size={18} /> Download PNG Sheet
            </a>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(cssOutput);
                showToast('Sprite CSS copied');
              }}
              className="btn btn-secondary"
            >
              <Copy size={18} /> Copy CSS Coordinates
            </button>
          </div>

          <div className="form-group">
            <label>Generated CSS</label>
            <textarea rows="9" readOnly className="form-control" style={{ fontFamily: 'monospace' }} value={cssOutput} />
          </div>
        </div>
      )}
    </div>
  );
}