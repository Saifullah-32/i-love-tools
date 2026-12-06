import React, { useState, useEffect } from 'react';
import { ArrowLeftRight, Copy, Download } from 'lucide-react';

function flattenRow(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj || {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      flattenRow(v, key, out);
    } else if (Array.isArray(v)) {
      out[key] = JSON.stringify(v);
    } else {
      out[key] = v ?? '';
    }
  }
  return out;
}

function jsonToCsv(jsonStr) {
  const parsed = JSON.parse(jsonStr);
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  if (rows.length === 0) return '';

  const flatRows = rows.map((r) => (r && typeof r === 'object' ? flattenRow(r) : { value: r }));
  const headers = Array.from(new Set(flatRows.flatMap((r) => Object.keys(r))));

  const escapeCell = (val) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.map(escapeCell).join(',')];
  for (const row of flatRows) {
    lines.push(headers.map((h) => escapeCell(row[h])).join(','));
  }
  return lines.join('\n');
}

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
}

function csvToJson(csvStr) {
  const matrix = parseCsvRows(csvStr);
  if (matrix.length < 2) throw new Error('CSV must contain a header row and at least one data row');
  const headers = matrix[0].map((h) => h.trim());

  const coerce = (val) => {
    const trimmed = val.trim();
    if (trimmed === 'true') return true;
    if (trimmed === 'false') return false;
    if (trimmed === 'null') return null;
    if (trimmed !== '' && !Number.isNaN(Number(trimmed))) return Number(trimmed);
    return val;
  };

  const result = matrix.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h || `column_${idx + 1}`] = coerce(cols[idx] ?? '');
    });
    return obj;
  });

  return JSON.stringify(result, null, 2);
}

export default function JsonCsv({ showToast }) {
  const [mode, setMode] = useState('json-to-csv');
  const [input, setInput] = useState(
    JSON.stringify(
      [
        { id: 1, name: 'Ali Raza', role: 'Frontend Dev', active: true },
        { id: 2, name: 'Sara Khan', role: 'QA Engineer', active: false },
      ],
      null,
      2
    )
  );
  const [output, setOutput] = useState('');
  const [downloadUrl, setDownloadUrl] = useState(null);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const handleConvert = () => {
    try {
      const converted = mode === 'json-to-csv' ? jsonToCsv(input) : csvToJson(input);
      setOutput(converted);
      const mime = mode === 'json-to-csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8';
      const blob = new Blob([converted], { type: mime });
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(URL.createObjectURL(blob));
      showToast('Conversion complete');
    } catch (err) {
      showToast(err.message || 'Invalid input format', 'error');
    }
  };

  const outExt = mode === 'json-to-csv' ? 'csv' : 'json';

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Conversion Direction</label>
        <select className="form-control" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="json-to-csv">JSON → CSV</option>
          <option value="csv-to-json">CSV → JSON</option>
        </select>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>{mode === 'json-to-csv' ? 'Input JSON Array' : 'Input CSV Data'}</label>
          <textarea
            rows="12"
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>{mode === 'json-to-csv' ? 'Output CSV' : 'Output JSON'}</label>
          <textarea
            rows="12"
            readOnly
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={output}
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={handleConvert} className="btn btn-primary">
          <ArrowLeftRight size={18} /> Convert
        </button>
        {output && (
          <>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(output);
                showToast('Output copied');
              }}
              className="btn btn-secondary"
            >
              <Copy size={18} /> Copy Output
            </button>
            {downloadUrl && (
              <a href={downloadUrl} download={`converted.${outExt}`} className="btn btn-secondary">
                <Download size={18} /> Download .{outExt.toUpperCase()}
              </a>
            )}
          </>
        )}
      </div>
    </div>
  );
}