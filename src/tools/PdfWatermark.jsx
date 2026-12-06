import React, { useState, useEffect } from 'react';
import { Stamp, Download } from 'lucide-react';

function hexToRgbNormalized(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

export default function PdfWatermark({ showToast }) {
  const [file, setFile] = useState(null);
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [fontSize, setFontSize] = useState(52);
  const [opacity, setOpacity] = useState(0.25);
  const [rotation, setRotation] = useState(45);
  const [colorHex, setColorHex] = useState('#ef4444');
  const [processing, setProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const applyWatermark = async () => {
    if (!file || !watermarkText.trim()) return;
    setProcessing(true);
    try {
      const { PDFDocument, StandardFonts, rgb, degrees } = await import('pdf-lib');
      const bytes = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes);
      const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const pages = pdfDoc.getPages();
      const { r, g, b } = hexToRgbNormalized(colorHex);
      const size = Number(fontSize) || 48;
      const angle = Number(rotation);
      const textWidth = font.widthOfTextAtSize(watermarkText.trim(), size);
      const rad = (angle * Math.PI) / 180;

      pages.forEach((page) => {
        const { width, height } = page.getSize();
        const cx = width / 2;
        const cy = height / 2;
        const offsetX = (textWidth / 2) * Math.cos(rad) - (size / 3) * Math.sin(rad);
        const offsetY = (textWidth / 2) * Math.sin(rad) + (size / 3) * Math.cos(rad);

        page.drawText(watermarkText.trim(), {
          x: cx - offsetX,
          y: cy - offsetY,
          size,
          font,
          color: rgb(r, g, b),
          opacity: Number(opacity),
          rotate: degrees(angle),
        });
      });

      const outBytes = await pdfDoc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(URL.createObjectURL(blob));
      showToast(`Watermarked ${pages.length} page(s)`);
    } catch {
      showToast('Failed to watermark PDF', 'error');
    }
    setProcessing(false);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload PDF Document</label>
        <input
          type="file"
          accept="application/pdf,.pdf"
          onChange={(e) => {
            setFile(e.target.files[0]);
            if (downloadUrl) URL.revokeObjectURL(downloadUrl);
            setDownloadUrl(null);
          }}
          className="file-input"
        />
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Watermark Text</label>
          <input
            type="text"
            className="form-control"
            value={watermarkText}
            onChange={(e) => setWatermarkText(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Font Size ({fontSize}pt)</label>
          <input
            type="range"
            min="16"
            max="110"
            className="form-control"
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
          />
        </div>

        <div className="form-group">
          <label>Opacity ({opacity})</label>
          <input
            type="range"
            min="0.05"
            max="0.95"
            step="0.05"
            className="form-control"
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
          />
        </div>

        <div className="form-group">
          <label>Angle ({rotation}°)</label>
          <select className="form-control" value={rotation} onChange={(e) => setRotation(Number(e.target.value))}>
            <option value={45}>45° Diagonal</option>
            <option value={30}>30° Tilted</option>
            <option value={0}>0° Horizontal</option>
            <option value={-45}>-45° Reverse Diagonal</option>
          </select>
        </div>

        <div className="form-group">
          <label>Watermark Color</label>
          <input
            type="color"
            className="form-control"
            style={{ height: '48px', padding: '6px' }}
            value={colorHex}
            onChange={(e) => setColorHex(e.target.value)}
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={applyWatermark} disabled={!file || processing} className="btn btn-primary">
          <Stamp size={18} /> {processing ? 'Stamping...' : 'Apply Watermark'}
        </button>

        {downloadUrl && (
          <a href={downloadUrl} download={`watermarked-${file?.name || 'document.pdf'}`} className="btn btn-secondary">
            <Download size={18} /> Download Watermarked PDF
          </a>
        )}
      </div>
    </div>
  );
}