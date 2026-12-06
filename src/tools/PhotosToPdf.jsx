import React, { useState, useEffect } from 'react';
import { FilePlus2, Download } from 'lucide-react';

export default function PhotosToPdf({ showToast }) {
  const [imageFiles, setImageFiles] = useState([]);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const handleGeneratePdf = async () => {
    if (imageFiles.length === 0) return;
    setCreating(true);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.create();

      for (const file of imageFiles) {
        const bytes = await file.arrayBuffer();
        const isPng = file.type === 'image/png';
        const embedded = isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
        const page = pdfDoc.addPage([embedded.width, embedded.height]);
        page.drawImage(embedded, {
          x: 0,
          y: 0,
          width: embedded.width,
          height: embedded.height,
        });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      setPdfUrl(URL.createObjectURL(blob));
      showToast('PDF created from images');
    } catch {
      showToast('Use PNG or JPG images for PDF export', 'error');
    }
    setCreating(false);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Select Images (PNG / JPG)</label>
        <input
          type="file"
          accept="image/png,image/jpeg"
          multiple
          onChange={(e) => setImageFiles(Array.from(e.target.files))}
          className="file-input"
        />
      </div>

      {imageFiles.length > 0 && (
        <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
          {imageFiles.length} image(s) selected
        </p>
      )}

      <button onClick={handleGeneratePdf} disabled={imageFiles.length === 0 || creating} className="btn btn-primary">
        <FilePlus2 size={20} /> {creating ? 'Building PDF...' : 'Convert Photos to PDF'}
      </button>

      {pdfUrl && (
        <div style={{ marginTop: '25px' }}>
          <a href={pdfUrl} download="photos.pdf" className="btn btn-secondary">
            <Download size={20} /> Download PDF
          </a>
        </div>
      )}
    </div>
  );
}