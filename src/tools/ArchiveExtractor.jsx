import React, { useState, useRef } from 'react';
import { FolderOpen, Download, Eye } from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, idx)).toFixed(idx === 0 ? 0 : 2)} ${units[idx]}`;
}

const TEXT_EXTENSIONS = /\.(txt|md|json|js|jsx|ts|tsx|css|html|xml|yml|yaml|csv|sql|env|log|py|cpp|c|java|sh)$/i;

export default function ArchiveExtractor({ showToast }) {
  const [archiveName, setArchiveName] = useState('');
  const [entries, setEntries] = useState([]);
  const [previewFile, setPreviewFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const zipInstanceRef = useRef(null);

  const handleZipUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    setPreviewFile(null);
    setArchiveName(file.name);

    try {
      const JSZip = (await import('jszip')).default;
      const zip = await JSZip.loadAsync(await file.arrayBuffer());
      zipInstanceRef.current = zip;

      const parsed = [];
      zip.forEach((relativePath, entry) => {
        if (!entry.dir) {
          const uncompressed = entry._data?.uncompressedSize ?? 0;
          const compressed = entry._data?.compressedSize ?? 0;
          parsed.push({
            path: relativePath,
            name: relativePath.split('/').pop(),
            uncompressed,
            compressed,
            date: entry.date ? entry.date.toLocaleDateString() : '',
            isText: TEXT_EXTENSIONS.test(relativePath),
          });
        }
      });

      setEntries(parsed);
      showToast(`Extracted ${parsed.length} file entry(ies) from ${file.name}`);
    } catch {
      setEntries([]);
      showToast('Failed to read ZIP archive (corrupted or unsupported format)', 'error');
    }
    setLoading(false);
  };

  const downloadSingleEntry = async (entryPath, fileName) => {
    const zip = zipInstanceRef.current;
    if (!zip) return;
    try {
      const fileObj = zip.file(entryPath);
      if (!fileObj) return;
      const blob = await fileObj.async('blob');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Downloaded ${fileName}`);
    } catch {
      showToast('Failed to extract file', 'error');
    }
  };

  const previewSingleEntry = async (entryPath) => {
    const zip = zipInstanceRef.current;
    if (!zip) return;
    try {
      const fileObj = zip.file(entryPath);
      if (!fileObj) return;
      const text = await fileObj.async('string');
      setPreviewFile({ path: entryPath, content: text.slice(0, 25000) });
    } catch {
      showToast('Unable to preview file as text', 'error');
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload ZIP Archive (.zip)</label>
        <input type="file" accept=".zip,application/zip,application/x-zip-compressed" onChange={handleZipUpload} className="file-input" />
      </div>

      {loading && <p style={{ color: 'var(--text-muted)' }}>Reading archive directory...</p>}

      {entries.length > 0 && (
        <div style={{ marginTop: '16px' }}>
          <div style={{ marginBottom: '12px', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            <FolderOpen size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
            Archive: <strong>{archiveName}</strong> — <strong>{entries.length}</strong> file(s) inside
          </div>

          <div style={{ border: '1px solid var(--border)', borderRadius: '14px', overflow: 'hidden', marginBottom: '22px' }}>
            {entries.map((item, idx) => (
              <div
                key={item.path}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 16px',
                  borderBottom: idx < entries.length - 1 ? '1px solid var(--border)' : 'none',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontFamily: 'monospace', fontSize: '0.92rem', fontWeight: '600' }}>{item.path}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Size: {formatBytes(item.uncompressed)} {item.date ? `• Modified: ${item.date}` : ''}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  {item.isText && (
                    <button onClick={() => previewSingleEntry(item.path)} className="btn btn-secondary" style={{ padding: '7px 12px', fontSize: '0.85rem' }}>
                      <Eye size={15} /> Preview
                    </button>
                  )}
                  <button
                    onClick={() => downloadSingleEntry(item.path, item.name)}
                    className="btn btn-primary"
                    style={{ padding: '7px 12px', fontSize: '0.85rem' }}
                  >
                    <Download size={15} /> Extract
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {previewFile && (
        <div className="form-group">
          <label>Inline Preview: {previewFile.path}</label>
          <textarea
            rows="12"
            readOnly
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={previewFile.content}
          />
        </div>
      )}
    </div>
  );
}