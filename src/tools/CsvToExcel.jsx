import React, { useState } from 'react';
import { FileSpreadsheet, Download } from 'lucide-react';

function parseDelimitedText(text, delimiter = ',') {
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
    } else if (ch === delimiter) {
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

  return rows
    .filter((r) => !(r.length === 1 && r[0].trim() === ''))
    .map((r, rIdx) =>
      r.map((cell) => {
        if (rIdx === 0) return cell.trim();
        const trimmed = cell.trim();
        if (trimmed !== '' && !Number.isNaN(Number(trimmed))) return Number(trimmed);
        if (trimmed.toLowerCase() === 'true') return true;
        if (trimmed.toLowerCase() === 'false') return false;
        return cell;
      })
    );
}

const SAMPLE_CSV = `ID,Employee Name,Department,Salary,Active
101,Saifullah Abid,Engineering,125000,true
102,Ayesha Khan,Product Design,110000,true
103,Bilal Ahmed,Quality Assurance,95000,false`;

export default function CsvToExcel({ showToast }) {
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [delimiter, setDelimiter] = useState(',');
  const [sheetName, setSheetName] = useState('Sheet1');
  const [fileName, setFileName] = useState('converted-data');

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const content = await file.text();
    setCsvText(content);
    setFileName(file.name.replace(/\.[^/.]+$/, '') || 'converted-data');
    showToast(`Loaded "${file.name}"`);
  };

  const handleExportXlsx = async () => {
    if (!csvText.trim()) return;
    try {
      const XLSX = await import('xlsx');
      const matrix = parseDelimitedText(csvText, delimiter);
      if (matrix.length === 0) {
        showToast('No rows found in CSV', 'error');
        return;
      }

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(matrix);
      const safeSheet = sheetName.replace(/[\\/?*[\]]/g, '').trim() || 'Sheet1';
      XLSX.utils.book_append_sheet(wb, ws, safeSheet);

      const safeFile = fileName.trim() || 'converted-data';
      XLSX.writeFile(wb, `${safeFile}.xlsx`);
      showToast(`Exported ${matrix.length} row(s) to ${safeFile}.xlsx`);
    } catch {
      showToast('Failed to generate Excel workbook', 'error');
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload CSV File (Optional)</label>
        <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="file-input" />
      </div>

      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>Delimiter</label>
          <select className="form-control" value={delimiter} onChange={(e) => setDelimiter(e.target.value)}>
            <option value=",">Comma (,)</option>
            <option value=";">Semicolon (;)</option>
            <option value={'\t'}>Tab (\t)</option>
          </select>
        </div>

        <div className="form-group">
          <label>Worksheet Name</label>
          <input
            type="text"
            className="form-control"
            value={sheetName}
            onChange={(e) => setSheetName(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Output File Name</label>
          <input
            type="text"
            className="form-control"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
          />
        </div>
      </div>

      <div className="form-group">
        <label>CSV Data</label>
        <textarea
          rows="11"
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
        />
      </div>

      <button onClick={handleExportXlsx} className="btn btn-primary">
        <FileSpreadsheet size="{18}"/> <Download size="{18}"/> Convert & Download .XLSX
      </button>
    </div>
  );
}