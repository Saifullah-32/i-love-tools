import React, { useState, useEffect } from 'react';
import { RefreshCcw, Download } from 'lucide-react';

function parsePageSelection(spec, totalPages) {
  if (!spec.trim()) {
    return Array.from({ length: totalPages }, (_, i) => i);
  }
  const indices = new Set();
  spec.split(',').forEach((part) => {
    const trimmed = part.trim();
    if (!trimmed) return;
    if (trimmed.includes('-')) {
      const [aStr, bStr] = trimmed.split('-');
      const start = Math.max(1, parseInt(aStr, 10));
      const end = Math.min(totalPages, parseInt(bStr, 10));
      if (!Number.isNaN(start) && !Number.isNaN(end) && start <= end) {
        for (let p = start; p <= end; p++) indices.add(p - 1);
      }
    } else {
      const pageNum = parseInt(trimmed, 10);
      if (!Number.isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
        indices.add(pageNum - 1);
      }
    }
  });
  return Array.from(indices);
}

export default function PdfRotate({ showToast }) {
  const [file, setFile] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [angle, setAngle] = useState(90);
  const [pageRange, setPageRange] = useState('');
  const [processing, setProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const handleFileChange = async (e) => {
    const selected = e.target.files[0];
    if (!selected) return;
    try {
      const { PDFDocument } = await import('pdf-lib');
      const bytes = await selected.arrayBuffer();
      const doc = await PDFDocument.load(bytes);
      setFile(selected);
      setPageCount(doc.getPageCount());
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
      showToast(`Loaded PDF (${doc.getPageCount()} pages)`);
    } catch {
      showToast('Failed to read PDF file', 'error');
    }
  };

  const handleRotate = async () => {
    if (!file) return;
    setProcessing(true);
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      const bytes = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes);
      const total = pdfDoc.getPageCount();
      const targets = parsePageSelection(pageRange, total);

      if (targets.length === 0) {
        showToast('No valid pages matched your selection', 'error');
        setProcessing(false);
        return;
      }

      targets.forEach((idx) => {
        const page = pdfDoc.getPage(idx);
        const current = page.getRotation().angle;
        page.setRotation(degrees((current + Number(angle)) % 360));
      });

      const outBytes = await pdfDoc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(URL.createObjectURL(blob));
      showToast(`Rotated ${targets.length} page(s) by ${angle}°`);
    } catch {
      showToast('Error rotating PDF pages', 'error');
    }
    setProcessing(false);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload PDF Document {pageCount > 0 ? `(${pageCount} pages detected)` : ''}</label>
        <input type="file" accept="application/pdf,.pdf" onChange={handleFileChange} className="file-input" />
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Rotation Angle (Clockwise)</label>
          <select className="form-control" value={angle} onChange={(e) => setAngle(Number(e.target.value))}>
            <option value={90}>90° Clockwise</option>
            <option value={180}>180° Upside Down</option>
            <option value={270}>270° (90° Counter-Clockwise)</option>
          </select>
        </div>

        <div className="form-group">
          <label>Pages to Rotate (Leave blank for all pages)</label>
          <input
            type="text"
            className="form-control"
            placeholder="e.g. 1, 3-5"
            value={pageRange}
            onChange={(e) => setPageRange(e.target.value)}
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={handleRotate} disabled={!file || processing} className="btn btn-primary">
          <RefreshCcw size={18} /> {processing ? 'Rotating...' : 'Rotate PDF'}
        </button>

        {downloadUrl && (
          <a href={downloadUrl} download={`rotated-${file?.name || 'document.pdf'}`} className="btn btn-secondary">
            <Download size={18} /> Download Rotated PDF
          </a>
        )}
      </div>
    </div>
  );
}