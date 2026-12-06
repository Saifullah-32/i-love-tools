import React, { useState, useEffect } from 'react';
import { Database, Copy, Download } from 'lucide-react';

const FIRST_NAMES = [
  'Saifullah', 'Ayesha', 'Bilal', 'Fatima', 'Usman', 'Zainab', 'Hamza', 'Hira',
  'Omar', 'Maryam', 'Tariq', 'Sana', 'Ali', 'Noor', 'Hassan', 'Khadija',
  'Daniyal', 'Mina', 'Zain', 'Amina', 'Kamran', 'Iqra', 'Faisal', 'Laiba',
];

const LAST_NAMES = [
  'Abid', 'Khan', 'Ahmed', 'Malik', 'Raza', 'Sheikh', 'Chaudhry', 'Siddiqui',
  'Mirza', 'Farooq', 'Qureshi', 'Butt', 'Haider', 'Javed', 'Tariq', 'Iqbal',
];

const COMPANIES = [
  'Software Index', 'Apex Systems', 'CloudPulse Labs', 'Vertex Digital',
  'NexaTech Solutions', 'OrbitWorks', 'PrimeGrid Inc', 'BluePeak Studio',
];

const COUNTRIES = [
  'Pakistan', 'United States', 'United Kingdom', 'United Arab Emirates',
  'Germany', 'Canada', 'Australia', 'Singapore',
];

const ROLES = ['Developer', 'Designer', 'Product Manager', 'QA Engineer', 'DevOps', 'Analyst'];

const FIELD_OPTIONS = [
  { key: 'id', label: 'ID' },
  { key: 'fullName', label: 'Full Name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'company', label: 'Company' },
  { key: 'role', label: 'Role' },
  { key: 'country', label: 'Country' },
  { key: 'active', label: 'Active Status' },
];

function rowsToCsv(rows, keys) {
  const escape = (val) => {
    const s = String(val ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = keys.join(',');
  const body = rows.map((row) => keys.map((k) => escape(row[k])).join(','));
  return [header, ...body].join('\n');
}

export default function MockDataGen({ showToast }) {
  const [rowCount, setRowCount] = useState(25);
  const [format, setFormat] = useState('json');
  const [selectedFields, setSelectedFields] = useState({
    id: true,
    fullName: true,
    email: true,
    phone: true,
    company: true,
    role: true,
    country: true,
    active: false,
  });
  const [output, setOutput] = useState('');
  const [downloadUrl, setDownloadUrl] = useState(null);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const toggleField = (key) => {
    setSelectedFields((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const generateData = () => {
    const activeKeys = FIELD_OPTIONS.filter((f) => selectedFields[f.key]).map((f) => f.key);
    if (activeKeys.length === 0) {
      showToast('Select at least one field to generate', 'error');
      return;
    }

    const total = Math.max(1, Math.min(1000, Number(rowCount) || 25));
    const seed = Math.floor(Math.random() * 97) + 1;
    const records = [];

    for (let i = 0; i < total; i++) {
      const id = i + 1;
      const first = FIRST_NAMES[(i * 3 + seed) % FIRST_NAMES.length];
      const last = LAST_NAMES[(i * 5 + seed) % LAST_NAMES.length];
      const fullName = `${first} ${last}`;
      const email = `${first.toLowerCase()}.${last.toLowerCase()}${id}@example.com`;
      const phone = `+1-555-${String(100 + ((i * 17 + seed) % 899)).padStart(3, '0')}-${String(1000 + ((i * 43 + seed) % 8999)).padStart(4, '0')}`;
      const company = COMPANIES[(i + seed) % COMPANIES.length];
      const role = ROLES[(i * 2 + seed) % ROLES.length];
      const country = COUNTRIES[(i * 7 + seed) % COUNTRIES.length];
      const active = (i + seed) % 4 !== 0;

      const fullRecord = { id, fullName, email, phone, company, role, country, active };
      const filtered = {};
      activeKeys.forEach((k) => {
        filtered[k] = fullRecord[k];
      });
      records.push(filtered);
    }

    const formatted =
      format === 'json' ? JSON.stringify(records, null, 2) : rowsToCsv(records, activeKeys);
    setOutput(formatted);

    const mime = format === 'json' ? 'application/json;charset=utf-8' : 'text/csv;charset=utf-8';
    const blob = new Blob([formatted], { type: mime });
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setDownloadUrl(URL.createObjectURL(blob));
    showToast(`Generated ${total} mock record(s)`);
  };

  useEffect(() => {
    generateData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>Number of Rows (1 – 1,000)</label>
          <input
            type="number"
            min="1"
            max="1000"
            className="form-control"
            value={rowCount}
            onChange={(e) => setRowCount(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Export Format</label>
          <select className="form-control" value={format} onChange={(e) => setFormat(e.target.value)}>
            <option value="json">JSON Array (.json)</option>
            <option value="csv">Spreadsheet CSV (.csv)</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '20px' }}>
        {FIELD_OPTIONS.map((f) => (
          <label key={f.key} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={selectedFields[f.key]}
              onChange={() => toggleField(f.key)}
            />
            <span>{f.label}</span>
          </label>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <button onClick={generateData} className="btn btn-primary">
          <Database size={18} /> Generate Mock Data
        </button>
        {output && (
          <>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(output);
                showToast('Mock data copied');
              }}
              className="btn btn-secondary"
            >
              <Copy size={18} /> Copy Output
            </button>
            {downloadUrl && (
              <a href={downloadUrl} download={`mock-users.${format}`} className="btn btn-secondary">
                <Download size={18} /> Download .{format.toUpperCase()}
              </a>
            )}
          </>
        )}
      </div>

      <div className="form-group">
        <label>Generated Dataset</label>
        <textarea
          rows="13"
          readOnly
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          value={output}
        />
      </div>
    </div>
  );
}