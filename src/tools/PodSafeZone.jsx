import React, { useState, useEffect } from 'react';
import { Crop, Download } from 'lucide-react';

const POD_TEMPLATES = {
  tshirt: { label: 'Standard T-Shirt (4500 × 5400 ratio)', w: 750, h: 900, marginRatio: 0.1 },
  hoodie: { label: 'Hoodie Front Print (4500 × 4050 ratio)', w: 800, h: 720, marginRatio: 0.1 },
  mug: { label: '11oz Ceramic Mug Wrap (2700 × 1125 ratio)', w: 900, h: 375, marginRatio: 0.08 },
  poster: { label: 'Art Print / Poster (3:4 Bleed Guide)', w: 750, h: 1000, marginRatio: 0.06 },
};

export default function PodSafeZone({ showToast }) {
  const [designFile, setDesignFile] = useState(null);
  const [templateKey, setTemplateKey] = useState('tshirt');
  const [bgHex, setBgHex] = useState('#111827');
  const [artScale, setArtScale] = useState(80);
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const renderSafeZoneCheck = () => {
    if (!designFile) return;
    const tpl = POD_TEMPLATES[templateKey];
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = tpl.w;
      canvas.height = tpl.h;
      const ctx = canvas.getContext('2d');

      // Base product color
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, tpl.w, tpl.h);

      // Fit design proportionally and apply user scale
      const baseScale = Math.min(tpl.w / img.width, tpl.h / img.height) * (Number(artScale) / 100);
      const drawW = img.width * baseScale;
      const drawH = img.height * baseScale;
      const drawX = (tpl.w - drawW) / 2;
      const drawY = (tpl.h - drawH) / 2;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      // Safe zone guide overlay
      const padX = tpl.w * tpl.marginRatio;
      const padY = tpl.h * tpl.marginRatio;
      const safeW = tpl.w - padX * 2;
      const safeH = tpl.h - padY * 2;

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(padX, padY, safeW, safeH);

      // Center crosshair
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tpl.w / 2, padY);
      ctx.lineTo(tpl.w / 2, tpl.h - padY);
      ctx.moveTo(padX, tpl.h / 2);
      ctx.lineTo(tpl.w - padX, tpl.h / 2);
      ctx.stroke();

      // Label badge
      ctx.setLineDash([]);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(padX, padY - 26, 210, 26);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('SAFE PRINT BOUNDARY', padX + 10, padY - 8);

      canvas.toBlob((blob) => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(URL.createObjectURL(blob));
        showToast('Safe zone guide rendered');
      }, 'image/png');
    };
    img.src = URL.createObjectURL(designFile);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload Merch Artwork (Transparent PNG Recommended)</label>
        <input type="file" accept="image/*" onChange={(e) => setDesignFile(e.target.files[0])} className="file-input" />
      </div>

      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>POD Product Template</label>
          <select className="form-control" value={templateKey} onChange={(e) => setTemplateKey(e.target.value)}>
            {Object.entries(POD_TEMPLATES).map(([key, val]) => (
              <option key={key} value={key}>{val.label}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Garment / Base Color</label>
          <input type="color" className="form-control" style={{ height: '50px', padding: '6px' }} value={bgHex} onChange={(e) => setBgHex(e.target.value)} />
        </div>
      </div>

      <div className="form-group">
        <label>Artwork Scale ({artScale}%)</label>
        <input type="range" min="30" max="120" value={artScale} onChange={(e) => setArtScale(e.target.value)} className="form-control" />
      </div>

      <button onClick={renderSafeZoneCheck} disabled={!designFile} className="btn btn-primary">
        <Crop size={20} /> Check Safe Zone Alignment
      </button>

      {previewUrl && (
        <div style={{ marginTop: '30px' }}>
          <img src={previewUrl} alt="POD Safe Zone Preview" style={{ maxWidth: '100%', maxHeight: '460px', borderRadius: '12px', border: '1px solid var(--border)', marginBottom: '15px' }} />
          <br />
          <a href={previewUrl} download="pod-safe-zone-proof.png" className="btn btn-secondary">
            <Download size={20} /> Download Proof Image
          </a>
        </div>
      )}
    </div>
  );
}