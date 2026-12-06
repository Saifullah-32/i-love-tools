import React, { useState, useEffect } from 'react';
import { FileArchive, Download, Trash2 } from 'lucide-react';

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, idx)).toFixed(idx === 0 ? 0 : 2)} ${units[idx]}`;
}

export default function ZipDocs({ showToast }) {
  const [files, setFiles] = useState([]);
  const [archiveName, setArchiveName] = useState('bundle');
  const [compressionLevel, setCompressionLevel] = useState(6);
  const [zipping, setZipping] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [zipSize, setZipSize] = useState(0);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const handleAddFiles = (e) => {
    const incoming = Array.from(e.target.files);
    if (incoming.length === 0) return;
    setFiles((prev) => [...prev, ...incoming]);
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setDownloadUrl(null);
  };

  const removeFileAt = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setDownloadUrl(null);
  };

  const totalRawBytes = files.reduce((sum, f) => sum + f.size, 0);

  const createZipArchive = async () => {
    if (files.length === 0) return;
    setZipping(true);
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();

      const usedNames = new Map();
      for (const file of files) {
        let targetName = file.name;
        if (usedNames.has(targetName)) {
          const count = usedNames.get(targetName) + 1;
          usedNames.set(targetName, count);
          const dotIdx = targetName.lastIndexOf('.');
          targetName =
            dotIdx > 0
              ? `${targetName.slice(0, dotIdx)}_${count}${targetName.slice(dotIdx)}`
              : `${targetName}_${count}`;
        } else {
          usedNames.set(targetName, 1);
        }
        const buf = await file.arrayBuffer();
        zip.file(targetName, buf);
      }

      const level = Number(compressionLevel);
      const blob = await zip.generateAsync({
        type: 'blob',
        compression: level === 0 ? 'STORE' : 'DEFLATE',
        compressionOptions: { level: Math.max(1, level) },
      });

      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(URL.createObjectURL(blob));
      setZipSize(blob.size);
      showToast(`Created ZIP archive with ${files.length} file(s)`);
    } catch {
      showToast('Failed to create ZIP archive', 'error');
    }
    setZipping(false);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Select Files to Compress (Multiple selections supported)</label>
        <input type="file" multiple onChange={handleAddFiles} className="file-input" />
      </div>

      <div className="responsive-grid" style={{ marginBottom: '18px' }}>
        <div className="form-group">
          <label>Archive Filename</label>
          <input
            type="text"
            className="form-control"
            value={archiveName}
            onChange={(e) => setArchiveName(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Compression Level</label>
          <select
            className="form-control"
            value={compressionLevel}
            onChange={(e) => setCompressionLevel(Number(e.target.value))}
          >
            <option value={0}>0 — Store Only (Fastest, No Compression)</option>
            <option value={6}>6 — Balanced DEFLATE (Recommended)</option>
            <option value={9}>9 — Maximum Compression</option>
          </select>
        </div>
      </div>

      {files.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            <span>
              Queued Files: <strong>{files.length}</strong> ({formatBytes(totalRawBytes)} uncompressed)
            </span>
            <button
              onClick={() => {
                setFiles([]);
                if (downloadUrl) URL.revokeObjectURL(downloadUrl);
                setDownloadUrl(null);
              }}
              style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontWeight: '600' }}
            >
              Clear All
            </button>
          </div>

          <div style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden' }}>
            {files.map((file, idx) => (
              <div
                key={`${file.name}-${idx}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 14px',
                  borderBottom: idx < files.length - 1 ? '1px solid var(--border)' : 'none',
                }}
              >
                <span style={{ fontFamily: 'monospace', fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {file.name}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{formatBytes(file.size)}</span>
                  <button
                    onClick={() => removeFileAt(idx)}
                    style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                    title="Remove file"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={createZipArchive} disabled={files.length === 0 || zipping} className="btn btn-primary">
          <FileArchive size={18} /> {zipping ? 'Compressing...' : 'Create ZIP Archive'}
        </button>

        {downloadUrl && (
          <a
            href={downloadUrl}
            download={`${archiveName.trim() || 'bundle'}.zip`}
            className="btn btn-secondary"
          >
            <Download size={18} /> Download .ZIP ({formatBytes(zipSize)})
          </a>
        )}
      </div>
    </div>
  );
}