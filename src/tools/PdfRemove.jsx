import React, { useState, useEffect } from 'react';
import { FileMinus, Download } from 'lucide-react';

function parseRemovalIndices(spec, totalPages) {
  const toRemove = new Set();
  spec.split(',').forEach((part) => {
    const trimmed = part.trim();
    if (!trimmed) return;
    if (trimmed.includes('-')) {
      const [aStr, bStr] = trimmed.split('-');
      const start = Math.max(1, parseInt(aStr, 10));
      const end = Math.min(totalPages, parseInt(bStr, 10));
      if (!Number.isNaN(start) && !Number.isNaN(end) && start <= end) {
        for (let p = start; p <= end; p++) toRemove.add(p - 1);
      }
    } else {
      const num = parseInt(trimmed, 10);
      if (!Number.isNaN(num) && num >= 1 && num <= totalPages) {
        toRemove.add(num - 1);
      }
    }
  });
  return toRemove;
}

export default function PdfRemove({ showToast }) {
  const [file, setFile] = useState(null);
  const [totalPages, setTotalPages] = useState(0);
  const [pagesToDelete, setPagesToDelete] = useState('1');
  const [processing, setProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const handleFileUpload = async (e) => {
    const selected = e.target.files[0];
    if (!selected) return;
    try {
      const { PDFDocument } = await import('pdf-lib');
      const bytes = await selected.arrayBuffer();
      const doc = await PDFDocument.load(bytes);
      setFile(selected);
      setTotalPages(doc.getPageCount());
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
      showToast(`Loaded PDF (${doc.getPageCount()} pages)`);
    } catch {
      showToast('Invalid or encrypted PDF file', 'error');
    }
  };

  const handleRemovePages = async () => {
    if (!file || !pagesToDelete.trim()) return;
    setProcessing(true);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const bytes = await file.arrayBuffer();
      const srcDoc = await PDFDocument.load(bytes);
      const count = srcDoc.getPageCount();
      const removeSet = parseRemovalIndices(pagesToDelete, count);

      if (removeSet.size === 0) {
        showToast('Enter valid page numbers within 1 – ' + count, 'error');
        setProcessing(false);
        return;
      }

      if (removeSet.size >= count) {
        showToast('Cannot delete every page in the PDF', 'error');
        setProcessing(false);
        return;
      }

      const keepIndices = [];
      for (let i = 0; i < count; i++) {
        if (!removeSet.has(i)) keepIndices.push(i);
      }

      const newDoc = await PDFDocument.create();
      const copiedPages = await newDoc.copyPages(srcDoc, keepIndices);
      copiedPages.forEach((p) => newDoc.addPage(p));

      const outBytes = await newDoc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(URL.createObjectURL(blob));
      showToast(`Removed ${removeSet.size} page(s); ${keepIndices.length} remaining`);
    } catch {
      showToast('Failed to remove pages from PDF', 'error');
    }
    setProcessing(false);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload PDF Document {totalPages > 0 ? `(${totalPages} total pages)` : ''}</label>
        <input type="file" accept="application/pdf,.pdf" onChange={handleFileUpload} className="file-input" />
      </div>

      <div className="form-group">
        <label>Pages to Delete (Comma-separated or ranges, e.g. 2, 4-6)</label>
        <input
          type="text"
          className="form-control"
          placeholder="e.g. 1, 3-5"
          value={pagesToDelete}
          onChange={(e) => setPagesToDelete(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={handleRemovePages} disabled={!file || processing} className="btn btn-primary">
          <FileMinus size={18} /> {processing ? 'Processing...' : 'Remove Selected Pages'}
        </button>

        {downloadUrl && (
          <a href={downloadUrl} download={`trimmed-${file?.name || 'document.pdf'}`} className="btn btn-secondary">
            <Download size={18} /> Download Updated PDF
          </a>
        )}
      </div>
    </div>
  );
}