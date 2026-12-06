import React, { useState, useEffect } from 'react';
import { ListOrdered, Download } from 'lucide-react';

export default function PdfPageNumbers({ showToast }) {
  const [file, setFile] = useState(null);
  const [position, setPosition] = useState('bottom-center');
  const [formatStyle, setFormatStyle] = useState('page-of');
  const [startNumber, setStartNumber] = useState(1);
  const [fontSize, setFontSize] = useState(11);
  const [processing, setProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const addPageNumbers = async () => {
    if (!file) return;
    setProcessing(true);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const bytes = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes);
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const pages = pdfDoc.getPages();
      const total = pages.length;
      const start = Math.max(1, Number(startNumber) || 1);
      const size = Math.max(8, Math.min(28, Number(fontSize) || 11));
      const margin = 28;

      pages.forEach((page, idx) => {
        const currentNum = start + idx;
        const totalDisplay = start + total - 1;
        let label = `${currentNum}`;
        if (formatStyle === 'page-of') label = `Page ${currentNum} of ${totalDisplay}`;
        else if (formatStyle === 'slash') label = `${currentNum} / ${totalDisplay}`;

        const { width, height } = page.getSize();
        const textWidth = font.widthOfTextAtSize(label, size);

        let x = (width - textWidth) / 2;
        if (position.endsWith('left')) x = margin;
        if (position.endsWith('right')) x = width - textWidth - margin;

        const y = position.startsWith('top') ? height - margin - size : margin;

        page.drawText(label, {
          x: Math.max(12, x),
          y,
          size,
          font,
          color: rgb(0.25, 0.25, 0.28),
        });
      });

      const outBytes = await pdfDoc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(URL.createObjectURL(blob));
      showToast(`Added page numbers to ${total} page(s)`);
    } catch {
      showToast('Failed to add page numbers', 'error');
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
          <label>Number Position</label>
          <select className="form-control" value={position} onChange={(e) => setPosition(e.target.value)}>
            <option value="bottom-center">Bottom Center</option>
            <option value="bottom-right">Bottom Right</option>
            <option value="bottom-left">Bottom Left</option>
            <option value="top-right">Top Right</option>
            <option value="top-center">Top Center</option>
          </select>
        </div>

        <div className="form-group">
          <label>Label Format</label>
          <select className="form-control" value={formatStyle} onChange={(e) => setFormatStyle(e.target.value)}>
            <option value="page-of">Page 1 of N</option>
            <option value="slash">1 / N</option>
            <option value="number">1 (Number Only)</option>
          </select>
        </div>

        <div className="form-group">
          <label>Starting Number</label>
          <input
            type="number"
            min="1"
            className="form-control"
            value={startNumber}
            onChange={(e) => setStartNumber(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Font Size (pt)</label>
          <input
            type="number"
            min="8"
            max="28"
            className="form-control"
            value={fontSize}
            onChange={(e) => setFontSize(e.target.value)}
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={addPageNumbers} disabled={!file || processing} className="btn btn-primary">
          <ListOrdered size={18} /> {processing ? 'Numbering...' : 'Add Page Numbers'}
        </button>

        {downloadUrl && (
          <a href={downloadUrl} download={`numbered-${file?.name || 'document.pdf'}`} className="btn btn-secondary">
            <Download size={18} /> Download Numbered PDF
          </a>
        )}
      </div>
    </div>
  );
}