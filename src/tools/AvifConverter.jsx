import React, { useState, useEffect } from 'react';
import { ImagePlus, Download } from 'lucide-react';

export default function AvifConverter({ showToast }) {
  const [sourceFile, setSourceFile] = useState(null);
  const [targetMime, setTargetMime] = useState('image/avif');
  const [quality, setQuality] = useState(0.8);
  const [outputUrl, setOutputUrl] = useState(null);
  const [stats, setStats] = useState(null);
  const [actualExt, setActualExt] = useState('avif');

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [outputUrl]);

  const handleConvert = () => {
    if (!sourceFile) return;
    const img = new window.Image();
    const srcObj = URL.createObjectURL(sourceFile);

    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext('2d').drawImage(img, 0, 0);
      URL.revokeObjectURL(srcObj);

      canvas.toBlob((blob) => {
        if (!blob) {
          showToast('Conversion failed', 'error');
          return;
        }
        const resolvedExt = blob.type.split('/')[1] || 'webp';
        setActualExt(resolvedExt);

        if (targetMime === 'image/avif' && blob.type !== 'image/avif') {
          showToast('Browser lacks native AVIF encoder; exported as ' + resolvedExt.toUpperCase());
        } else {
          showToast(`Converted to ${resolvedExt.toUpperCase()}`);
        }

        if (outputUrl) URL.revokeObjectURL(outputUrl);
        setOutputUrl(URL.createObjectURL(blob));
        setStats({
          beforeKB: (sourceFile.size / 1024).toFixed(1),
          afterKB: (blob.size / 1024).toFixed(1),
        });
      }, targetMime, Number(quality));
    };
    img.src = srcObj;
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload Legacy Image (JPG, PNG, BMP)</label>
        <input type="file" accept="image/*" onChange={(e) => setSourceFile(e.target.files[0])} className="file-input" />
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Next-Gen Format</label>
          <select className="form-control" value={targetMime} onChange={(e) => setTargetMime(e.target.value)}>
            <option value="image/avif">AVIF (Smallest File Size)</option>
            <option value="image/webp">WebP (Universal Modern Support)</option>
          </select>
        </div>
        <div className="form-group">
          <label>Compression Quality ({quality})</label>
          <input type="range" min="0.1" max="1" step="0.05" className="form-control" value={quality} onChange={(e) => setQuality(e.target.value)} />
        </div>
      </div>

      <button onClick={handleConvert} disabled={!sourceFile} className="btn btn-primary">
        <ImagePlus size={20} /> Convert Image
      </button>

      {stats && outputUrl && (
        <div style={{ marginTop: '25px' }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: '15px' }}>
            Original: <strong>{stats.beforeKB} KB</strong> → Optimized: <strong>{stats.afterKB} KB</strong>
          </p>
          <a href={outputUrl} download={`optimized.${actualExt}`} className="btn btn-secondary">
            <Download size={20} /> Download {actualExt.toUpperCase()}
          </a>
        </div>
      )}
    </div>
  );
}