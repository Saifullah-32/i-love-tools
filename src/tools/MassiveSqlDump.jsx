import React, { useState, useEffect } from 'react';
import { Database, Download, Copy } from 'lucide-react';

const FIRST_NAMES = ['Saifullah', 'Ayesha', 'Bilal', 'Fatima', 'Usman', 'Zainab', 'Hamza', 'Hira', 'Omar', 'Maryam', 'Tariq', 'Sana'];
const LAST_NAMES = ['Abid', 'Khan', 'Ahmed', 'Malik', 'Raza', 'Sheikh', 'Chaudhry', 'Siddiqui', 'Mirza', 'Farooq', 'Qureshi', 'Butt'];
const ROLES = ['user', 'admin', 'editor', 'moderator', 'viewer'];
const CITIES = ['Rawalpindi', 'Islamabad', 'Lahore', 'Karachi', 'Faisalabad', 'Multan', 'Peshawar', 'Sialkot'];

export default function MassiveSqlDump({ showToast }) {
  const [tableName, setTableName] = useState('users');
  const [rowCount, setRowCount] = useState(250);
  const [batchSize, setBatchSize] = useState(50);
  const [previewSql, setPreviewSql] = useState('');
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [totalGenerated, setTotalGenerated] = useState(0);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const generateDump = () => {
    const cleanTable = tableName.replace(/[^a-zA-Z0-9_]/g, '') || 'users';
    const count = Math.max(1, Math.min(25000, Number(rowCount) || 100));
    const chunk = Math.max(1, Math.min(1000, Number(batchSize) || 50));

    const statements = [];
    const baseEpoch = Date.UTC(2025, 0, 1);

    for (let start = 0; start < count; start += chunk) {
      const end = Math.min(count, start + chunk);
      const rows = [];

      for (let i = start; i < end; i++) {
        const id = i + 1;
        const first = FIRST_NAMES[i % FIRST_NAMES.length];
        const last = LAST_NAMES[(i * 7) % LAST_NAMES.length];
        const fullName = `${first} ${last}`;
        const email = `${first.toLowerCase()}.${last.toLowerCase()}${id}@example.com`;
        const role = ROLES[i % ROLES.length];
        const city = CITIES[(i * 3) % CITIES.length];
        const balance = ((i * 37.5) % 9500).toFixed(2);
        const isActive = i % 5 !== 0;
        const createdAt = new Date(baseEpoch + i * 3600_000).toISOString().slice(0, 19).replace('T', ' ');

        rows.push(
          `  (${id}, '${fullName}', '${email}', '${role}', '${city}', ${balance}, ${isActive}, '${createdAt}')`
        );
      }

      statements.push(
        `INSERT INTO ${cleanTable} (id, full_name, email, role, city, balance, is_active, created_at) VALUES\n${rows.join(',\n')};`
      );
    }

    const fullSql = statements.join('\n\n');
    const previewLines = fullSql.split('\n').slice(0, 30).join('\n');
    setPreviewSql(fullSql.split('\n').length > 30 ? `${previewLines}\n-- ... (${count} total rows generated)` : fullSql);
    setTotalGenerated(count);

    const blob = new Blob([fullSql], { type: 'application/sql;charset=utf-8' });
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setDownloadUrl(URL.createObjectURL(blob));
    showToast(`Generated ${count.toLocaleString()} SQL rows`);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Table Name</label>
          <input type="text" className="form-control" style={{ fontFamily: 'monospace' }} value={tableName} onChange={(e) => setTableName(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Number of Rows (1 – 25,000)</label>
          <input type="number" min="1" max="25000" className="form-control" value={rowCount} onChange={(e) => setRowCount(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Rows per INSERT Batch</label>
          <input type="number" min="1" max="1000" className="form-control" value={batchSize} onChange={(e) => setBatchSize(e.target.value)} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <button onClick={generateDump} className="btn btn-primary">
          <Database size={18} /> Generate SQL Dump
        </button>
        {downloadUrl && (
          <>
            <a href={downloadUrl} download={`${tableName || 'seed'}_${totalGenerated}_rows.sql`} className="btn btn-secondary">
              <Download size={18} /> Download .SQL File
            </a>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(previewSql);
                showToast('Preview SQL copied');
              }}
              className="btn btn-secondary"
            >
              <Copy size={18} /> Copy Preview
            </button>
          </>
        )}
      </div>

      {previewSql && (
        <div className="form-group">
          <label>SQL Preview</label>
          <textarea rows="13" readOnly className="form-control" style={{ fontFamily: 'monospace' }} value={previewSql} />
        </div>
      )}
    </div>
  );
}