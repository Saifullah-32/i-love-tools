import React, { useState, useEffect } from 'react';
import { FileJson, Copy, Download } from 'lucide-react';

export default function ExcelToJson({ showToast }) {
  const [workbook, setWorkbook] = useState(null);
  const [sheetNames, setSheetNames] = useState([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [jsonOutput, setJsonOutput] = useState('');
  const [rowCount, setRowCount] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [fileName, setFileName] = useState('spreadsheet');

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const convertSheet = async (wb, sheetName) => {
    const XLSX = await import('xlsx');
    const worksheet = wb.Sheets[sheetName];
    if (!worksheet) return;
    const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
    const formatted = JSON.stringify(rows, null, 2);

    setJsonOutput(formatted);
    setRowCount(rows.length);

    const blob = new Blob([formatted], { type: 'application/json;charset=utf-8' });
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setDownloadUrl(URL.createObjectURL(blob));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const XLSX = await import('xlsx');
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });

      setWorkbook(wb);
      setSheetNames(wb.SheetNames);
      setFileName(file.name.replace(/\.[^/.]+$/, '') || 'spreadsheet');

      const firstSheet = wb.SheetNames[0];
      setSelectedSheet(firstSheet);
      await convertSheet(wb, firstSheet);
      showToast(`Loaded "${file.name}"`);
    } catch {
      showToast('Failed to parse spreadsheet file', 'error');
    }
  };

  const handleSheetChange = async (nextSheet) => {
    setSelectedSheet(nextSheet);
    if (workbook) {
      await convertSheet(workbook, nextSheet);
      showToast(`Switched to sheet "${nextSheet}"`);
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload Excel File (.xlsx, .xls, .ods)</label>
        <input
          type="file"
          accept=".xlsx,.xls,.ods,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          onChange={handleFileUpload}
          className="file-input"
        />
      </div>

      {sheetNames.length > 0 && (
        <div className="form-group">
          <label>Select Worksheet ({rowCount} row{rowCount === 1 ? '' : 's'})</label>
          <select
            className="form-control"
            value={selectedSheet}
            onChange={(e) => handleSheetChange(e.target.value)}
          >
            {sheetNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
      )}

      {jsonOutput && (
        <>
          <div className="form-group">
            <label>Converted JSON Output</label>
            <textarea
              rows="13"
              readOnly
              className="form-control"
              style={{ fontFamily: 'monospace' }}
              value={jsonOutput}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(jsonOutput);
                showToast('JSON copied');
              }}
              className="btn btn-primary"
            >
              <Copy size="{18}"/> Copy JSON
            </button>
            {downloadUrl && (
              <a href={downloadUrl} download={`${fileName}-${selectedSheet}.json`} className="btn btn-secondary">
                <Download size="{18}"/> Download .JSON
              </a>
            )}
          </div>
        </>
      )}

      {!jsonOutput && (
        <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px' }}>
          <FileJson size="{18}"/>
          <span>Upload a workbook to inspect sheets and convert rows into structured JSON.</span>
        </div>
      )}
    </div>
  );
}