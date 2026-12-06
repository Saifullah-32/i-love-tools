import React, { useState, useEffect } from 'react';
import { Stamp, Download } from 'lucide-react';

export default function BatchWatermark({ showToast }) {
  const [files, setFiles] = useState([]);
  const [watermarkText, setWatermarkText] = useState('© I LOVE TOOLS');
  const [position, setPosition] = useState('center');
  const [opacity, setOpacity] = useState(0.5);
  const [zipUrl, setZipUrl] = useState(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    return () => {
      if (zipUrl) URL.revokeObjectURL(zipUrl);
    };
  }, [zipUrl]);

  const handleBatchProcess = async () => {
    if (files.length === 0 || !watermarkText.trim()) return;
    setProcessing(true);
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const objectUrl = URL.createObjectURL(file);
        const img = new window.Image();
        img.src = objectUrl;
        await new Promise((resolve) => {
          img.onload = resolve;
        });

        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        const fontSize = Math.max(18, Math.floor(img.width / 18));
        ctx.font = `bold ${fontSize}px Arial, sans-serif`;
        ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
        ctx.strokeStyle = `rgba(0, 0, 0, ${opacity * 0.7})`;
        ctx.lineWidth = Math.max(1, Math.floor(fontSize / 16));

        if (position === 'center') {
          ctx.save();
          ctx.translate(img.width / 2, img.height / 2);
          ctx.rotate((-35 * Math.PI) / 180);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.strokeText(watermarkText, 0, 0);
          ctx.fillText(watermarkText, 0, 0);
          ctx.restore();
        } else {
          ctx.textAlign = 'right';
          ctx.textBaseline = 'bottom';
          const pad = Math.floor(img.width * 0.03);
          ctx.strokeText(watermarkText, img.width - pad, img.height - pad);
          ctx.fillText(watermarkText, img.width - pad, img.height - pad);
        }

        const base64Data = canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
        const cleanName = file.name.replace(/\.[^/.]+$/, '');
        zip.file(`${cleanName}-watermarked.jpg`, base64Data, { base64: true });
        URL.revokeObjectURL(objectUrl);
      }

      const content = await zip.generateAsync({ type: 'blob' });
      if (zipUrl) URL.revokeObjectURL(zipUrl);
      setZipUrl(URL.createObjectURL(content));
      showToast(`Watermarked ${files.length} image(s)`);
    } catch {
      showToast('Batch watermark failed', 'error');
    }
    setProcessing(false);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Select Images</label>
        <input type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files))} className="file-input" />
      </div>

      {files.length > 0 && (
        <p style={{ color: 'var(--text-muted)', marginBottom: '15px' }}>{files.length} image(s) queued</p>
      )}

      <div className="form-group">
        <label>Watermark Text</label>
        <input type="text" className="form-control" value={watermarkText} onChange={(e) => setWatermarkText(e.target.value)} />
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Placement</label>
          <select className="form-control" value={position} onChange={(e) => setPosition(e.target.value)}>
            <option value="center">Center Diagonal</option>
            <option value="bottom-right">Bottom Right Corner</option>
          </select>
        </div>
        <div className="form-group">
          <label>Opacity ({opacity})</label>
          <input type="range" min="0.1" max="1" step="0.1" className="form-control" value={opacity} onChange={(e) => setOpacity(e.target.value)} />
        </div>
      </div>

      <button onClick={handleBatchProcess} disabled={files.length === 0 || processing} className="btn btn-primary">
        <Stamp size={20} /> {processing ? 'Processing Batch...' : 'Watermark All & Build ZIP'}
      </button>

      {zipUrl && (
        <div style={{ marginTop: '25px' }}>
          <a href={zipUrl} download="watermarked-images.zip" className="btn btn-secondary">
            <Download size={20} /> Download ZIP Archive
          </a>
        </div>
      )}
    </div>
  );
}