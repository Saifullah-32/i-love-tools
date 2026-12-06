import React, { useState, useEffect } from 'react';
import { ImagePlus, Download } from 'lucide-react';

export default function DummyImageGen({ showToast }) {
  const [width, setWidth] = useState(800);
  const [height, setHeight] = useState(450);
  const [bgColor, setBgColor] = useState('#1e293b');
  const [textColor, setTextColor] = useState('#f8fafc');
  const [customText, setCustomText] = useState('');
  const [format, setFormat] = useState('image/png');
  const [imgUrl, setImgUrl] = useState(null);

  useEffect(() => {
    return () => {
      if (imgUrl) URL.revokeObjectURL(imgUrl);
    };
  }, [imgUrl]);

  const generateDummy = () => {
    const w = Math.max(16, Math.min(4096, Number(width) || 600));
    const h = Math.max(16, Math.min(4096, Number(height) || 400));
    const label = customText.trim() || `${w} × ${h}`;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    const fontSize = Math.max(14, Math.floor(Math.min(w, h) / 8));
    ctx.font = `bold ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2);

    canvas.toBlob((blob) => {
      if (imgUrl) URL.revokeObjectURL(imgUrl);
      setImgUrl(URL.createObjectURL(blob));
      showToast('Placeholder image generated');
    }, format, 0.92);
  };

  const ext = format.split('/')[1];

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>Width (px)</label>
          <input type="number" min="16" max="4096" className="form-control" value={width} onChange={(e) => setWidth(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Height (px)</label>
          <input type="number" min="16" max="4096" className="form-control" value={height} onChange={(e) => setHeight(e.target.value)} />
        </div>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>Background Color</label>
          <input type="color" className="form-control" style={{ height: '50px', padding: '6px' }} value={bgColor} onChange={(e) => setBgColor(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Text Color</label>
          <input type="color" className="form-control" style={{ height: '50px', padding: '6px' }} value={textColor} onChange={(e) => setTextColor(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Format</label>
          <select className="form-control" value={format} onChange={(e) => setFormat(e.target.value)}>
            <option value="image/png">PNG</option>
            <option value="image/jpeg">JPEG</option>
            <option value="image/webp">WebP</option>
          </select>
        </div>
      </div>

      <div className="form-group">
        <label>Overlay Text (Leave blank for dimensions)</label>
        <input type="text" placeholder="e.g. Hero Banner 16:9" className="form-control" value={customText} onChange={(e) => setCustomText(e.target.value)} />
      </div>

      <button onClick={generateDummy} className="btn btn-primary">
        <ImagePlus size={20} /> Generate Dummy Image
      </button>

      {imgUrl && (
        <div style={{ marginTop: '30px' }}>
          <img src={imgUrl} alt="Placeholder preview" style={{ maxWidth: '100%', borderRadius: '12px', border: '1px solid var(--border)', marginBottom: '15px' }} />
          <br />
          <a href={imgUrl} download={`placeholder-${width}x${height}.${ext}`} className="btn btn-secondary">
            <Download size={20} /> Download {ext.toUpperCase()}
          </a>
        </div>
      )}
    </div>
  );
}