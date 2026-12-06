import React, { useState, useEffect } from 'react';
import { FileText, Copy, Download } from 'lucide-react';

function decodePdfLiteral(raw) {
  return raw
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');
}

function extractTextFromContentStream(streamText) {
  const chunks = [];
  const tjMatches = streamText.matchAll(/\((?:\\.|[^\\()])*\)\s*Tj/g);
  for (const m of tjMatches) {
    const inner = m[0].replace(/\)\s*Tj$/, '').slice(1);
    chunks.push(decodePdfLiteral(inner));
  }
  const arrayMatches = streamText.matchAll(/\[((?:[^[\]]|\((?:\\.|[^\\()])*\))*)\]\s*TJ/g);
  for (const m of arrayMatches) {
    const parts = m[1].matchAll(/\((?:\\.|[^\\()])*\)/g);
    let line = '';
    for (const p of parts) {
      line += decodePdfLiteral(p[0].slice(1, -1));
    }
    if (line) chunks.push(line);
  }
  return chunks.join(' ');
}

async function fallbackExtractPdfText(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const collected = [];
  let cursor = 0;

  while (cursor < latin1.length) {
    const streamStart = latin1.indexOf('stream', cursor);
    if (streamStart === -1) break;
    let dataStart = streamStart + 6;
    if (latin1[dataStart] === '\r' && latin1[dataStart + 1] === '\n') dataStart += 2;
    else if (latin1[dataStart] === '\n' || latin1[dataStart] === '\r') dataStart += 1;

    const streamEnd = latin1.indexOf('endstream', dataStart);
    if (streamEnd === -1) break;
    cursor = streamEnd + 9;

    const slice = bytes.slice(dataStart, streamEnd);
    let decodedStream = '';

    if (typeof DecompressionStream !== 'undefined') {
      try {
        const ds = new DecompressionStream('deflate');
        const writer = ds.writable.getWriter();
        writer.write(slice);
        writer.close();
        const outBuf = await new Response(ds.readable).arrayBuffer();
        decodedStream = new TextDecoder('latin1').decode(outBuf);
      } catch {
        decodedStream = new TextDecoder('latin1').decode(slice);
      }
    } else {
      decodedStream = new TextDecoder('latin1').decode(slice);
    }

    if (decodedStream.includes('Tj') || decodedStream.includes('TJ')) {
      const text = extractTextFromContentStream(decodedStream);
      if (text.trim()) collected.push(text.trim());
    }
  }

  return collected.join('\n\n');
}

export default function PdfToText({ showToast }) {
  const [extractedText, setExtractedText] = useState('');
  const [pageInfo, setPageInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [baseName, setBaseName] = useState('extracted');

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const handlePdfUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    setBaseName(file.name.replace(/\.[^/.]+$/, '') || 'extracted');

    try {
      const buffer = await file.arrayBuffer();
      let fullText = '';
      let pagesLabel = '';

      try {
        const pdfjs = await import('pdfjs-dist');
        if (pdfjs.GlobalWorkerOptions && !pdfjs.GlobalWorkerOptions.workerSrc) {
          pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
        }
        const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
        const pdf = await loadingTask.promise;
        const pageTexts = [];

        for (let p = 1; p <= pdf.numPages; p++) {
          const page = await pdf.getPage(p);
          const content = await page.getTextContent();
          const line = content.items.map((item) => item.str).join(' ');
          pageTexts.push(`--- Page ${p} ---\n${line}`);
        }
        fullText = pageTexts.join('\n\n');
        pagesLabel = `${pdf.numPages} page(s) processed`;
      } catch {
        fullText = await fallbackExtractPdfText(buffer);
        pagesLabel = 'Extracted via local stream parser';
      }

      if (!fullText.trim()) {
        showToast('No selectable text found (PDF may be scanned images — try OCR)', 'error');
        setExtractedText('');
        setPageInfo('');
      } else {
        setExtractedText(fullText);
        setPageInfo(pagesLabel);
        const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
        if (downloadUrl) URL.revokeObjectURL(downloadUrl);
        setDownloadUrl(URL.createObjectURL(blob));
        showToast('Text extracted from PDF');
      }
    } catch {
      showToast('Failed to read PDF file', 'error');
    }
    setLoading(false);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload PDF Document</label>
        <input type="file" accept="application/pdf,.pdf" onChange={handlePdfUpload} className="file-input" />
      </div>

      {loading && <p style={{ color: 'var(--text-muted)' }}>Extracting text layers locally...</p>}

      {extractedText && (
        <>
          <p style={{ color: 'var(--text-muted)', marginBottom: '12px' }}>
            <FileText size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
            {pageInfo}
          </p>

          <div className="form-group">
            <label>Extracted Plain Text</label>
            <textarea
              rows="14"
              className="form-control"
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(extractedText);
                showToast('Extracted text copied');
              }}
              className="btn btn-primary"
            >
              <Copy size={18} /> Copy Text
            </button>
            {downloadUrl && (
              <a href={downloadUrl} download={`${baseName}.txt`} className="btn btn-secondary">
                <Download size={18} /> Download .TXT
              </a>
            )}
          </div>
        </>
      )}
    </div>
  );
}