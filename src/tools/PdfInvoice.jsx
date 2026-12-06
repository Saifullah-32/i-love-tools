import React, { useState, useEffect } from 'react';
import { Receipt, Plus, Trash2, Download } from 'lucide-react';

export default function PdfInvoice({ showToast }) {
  const [invoiceNumber, setInvoiceNumber] = useState('INV-2026-001');
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));
  const [currency, setCurrency] = useState('$');

  const [senderName, setSenderName] = useState('Software Index');
  const [senderDetails, setSenderDetails] = useState('Rawalpindi, Pakistan\nbilling@softwareindex.dev');
  const [clientName, setClientName] = useState('Acme Corporation');
  const [clientDetails, setClientDetails] = useState('742 Evergreen Terrace\nfinance@acmecorp.com');

  const [items, setItems] = useState([
    { id: 1, description: 'Custom Web Application Development', qty: 1, rate: 850 },
    { id: 2, description: 'UI/UX Design & Responsive Prototyping', qty: 10, rate: 45 },
  ]);
  const [taxPct, setTaxPct] = useState(0);
  const [notes, setNotes] = useState('Thank you for your business. Please include the invoice number on wire transfers.');
  const [generating, setGenerating] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const addItem = () => {
    setItems((prev) => [...prev, { id: Date.now(), description: 'Service Item', qty: 1, rate: 100 }]);
  };

  const updateItem = (id, field, value) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  };

  const removeItem = (id) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const subtotal = items.reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.rate) || 0), 0);
  const taxAmount = subtotal * ((Number(taxPct) || 0) / 100);
  const grandTotal = subtotal + taxAmount;

  const fmt = (n) => `${currency}${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const generateInvoicePdf = async () => {
    setGenerating(true);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([595.28, 841.89]); // A4
      const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      const { width, height } = page.getSize();
      const margin = 48;
      const dark = rgb(0.1, 0.12, 0.18);
      const muted = rgb(0.42, 0.45, 0.52);
      const accent = rgb(0.31, 0.27, 0.9);
      const lineCol = rgb(0.88, 0.9, 0.94);

      // Header Banner
      page.drawText('INVOICE', { x: margin, y: height - 68, size: 28, font: fontBold, color: accent });
      page.drawText(senderName || 'Sender', { x: margin, y: height - 96, size: 13, font: fontBold, color: dark });

      let yLeft = height - 114;
      senderDetails.split('\n').forEach((line) => {
        page.drawText(line.trim(), { x: margin, y: yLeft, size: 10, font: fontRegular, color: muted });
        yLeft -= 14;
      });

      // Right Metadata
      const metaX = width - margin - 180;
      page.drawText(`Invoice #: ${invoiceNumber}`, { x: metaX, y: height - 68, size: 11, font: fontBold, color: dark });
      page.drawText(`Issue Date: ${issueDate}`, { x: metaX, y: height - 86, size: 10, font: fontRegular, color: muted });
      page.drawText(`Due Date: ${dueDate}`, { x: metaX, y: height - 102, size: 10, font: fontRegular, color: muted });

      // Bill To
      const billTop = Math.min(yLeft - 18, height - 165);
      page.drawText('BILL TO', { x: margin, y: billTop, size: 9, font: fontBold, color: accent });
      page.drawText(clientName || 'Client', { x: margin, y: billTop - 16, size: 12, font: fontBold, color: dark });
      let yBill = billTop - 32;
      clientDetails.split('\n').forEach((line) => {
        page.drawText(line.trim(), { x: margin, y: yBill, size: 10, font: fontRegular, color: muted });
        yBill -= 14;
      });

      // Table Header
      let tableY = yBill - 24;
      page.drawRectangle({
        x: margin,
        y: tableY - 6,
        width: width - margin * 2,
        height: 24,
        color: rgb(0.96, 0.97, 0.99),
      });
      page.drawText('DESCRIPTION', { x: margin + 8, y: tableY + 2, size: 9, font: fontBold, color: muted });
      page.drawText('QTY', { x: width - margin - 205, y: tableY + 2, size: 9, font: fontBold, color: muted });
      page.drawText('RATE', { x: width - margin - 145, y: tableY + 2, size: 9, font: fontBold, color: muted });
      page.drawText('AMOUNT', { x: width - margin - 75, y: tableY + 2, size: 9, font: fontBold, color: muted });

      tableY -= 26;
      items.forEach((it) => {
        const qty = Number(it.qty) || 0;
        const rate = Number(it.rate) || 0;
        const lineTotal = qty * rate;

        page.drawText(String(it.description || '').slice(0, 52), {
          x: margin + 8,
          y: tableY,
          size: 10,
          font: fontRegular,
          color: dark,
        });
        page.drawText(String(qty), { x: width - margin - 205, y: tableY, size: 10, font: fontRegular, color: dark });
        page.drawText(fmt(rate), { x: width - margin - 145, y: tableY, size: 10, font: fontRegular, color: dark });
        page.drawText(fmt(lineTotal), { x: width - margin - 75, y: tableY, size: 10, font: fontBold, color: dark });

        page.drawLine({
          start: { x: margin, y: tableY - 8 },
          end: { x: width - margin, y: tableY - 8 },
          thickness: 0.7,
          color: lineCol,
        });
        tableY -= 24;
      });

      // Totals Section
      const totalsX = width - margin - 200;
      tableY -= 12;
      page.drawText(`Subtotal:`, { x: totalsX, y: tableY, size: 10, font: fontRegular, color: muted });
      page.drawText(fmt(subtotal), { x: width - margin - 85, y: tableY, size: 10, font: fontBold, color: dark });

      tableY -= 18;
      page.drawText(`Tax (${taxPct}%):`, { x: totalsX, y: tableY, size: 10, font: fontRegular, color: muted });
      page.drawText(fmt(taxAmount), { x: width - margin - 85, y: tableY, size: 10, font: fontBold, color: dark });

      tableY -= 24;
      page.drawText(`TOTAL DUE:`, { x: totalsX, y: tableY, size: 12, font: fontBold, color: accent });
      page.drawText(fmt(grandTotal), { x: width - margin - 85, y: tableY, size: 12, font: fontBold, color: accent });

      // Notes Footer
      if (notes.trim()) {
        page.drawText('NOTES', { x: margin, y: 110, size: 9, font: fontBold, color: muted });
        page.drawText(notes.trim().slice(0, 110), { x: margin, y: 94, size: 9.5, font: fontRegular, color: muted });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(URL.createObjectURL(blob));
      showToast('PDF invoice generated');
    } catch {
      showToast('Failed to generate invoice PDF', 'error');
    }
    setGenerating(false);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '18px' }}>
        <div className="form-group">
          <label>Invoice Number</label>
          <input type="text" className="form-control" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Currency</label>
          <select className="form-control" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option value="$">USD ($)</option>
            <option value="PKR ">PKR (Rs)</option>
            <option value="EUR ">EUR (€)</option>
            <option value="GBP ">GBP (£)</option>
          </select>
        </div>
        <div className="form-group">
          <label>Issue Date</label>
          <input type="date" className="form-control" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Due Date</label>
          <input type="date" className="form-control" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div>
          <div className="form-group">
            <label>From (Your Business / Name)</label>
            <input type="text" className="form-control" value={senderName} onChange={(e) => setSenderName(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Your Address / Contact</label>
            <textarea rows="2" className="form-control" value={senderDetails} onChange={(e) => setSenderDetails(e.target.value)} />
          </div>
        </div>

        <div>
          <div className="form-group">
            <label>Bill To (Client Name)</label>
            <input type="text" className="form-control" value={clientName} onChange={(e) => setClientName(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Client Address / Email</label>
            <textarea rows="2" className="form-control" value={clientDetails} onChange={(e) => setClientDetails(e.target.value)} />
          </div>
        </div>
      </div>

      <div style={{ marginBottom: '18px' }}>
        <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600' }}>Line Items</label>
        {items.map((item) => (
          <div
            key={item.id}
            style={{
              display: 'grid',
              gridTemplateColumns: '2fr 90px 120px 42px',
              gap: '10px',
              marginBottom: '10px',
              alignItems: 'center',
            }}
          >
            <input
              type="text"
              className="form-control"
              placeholder="Item description"
              value={item.description}
              onChange={(e) => updateItem(item.id, 'description', e.target.value)}
            />
            <input
              type="number"
              min="1"
              className="form-control"
              placeholder="Qty"
              value={item.qty}
              onChange={(e) => updateItem(item.id, 'qty', e.target.value)}
            />
            <input
              type="number"
              min="0"
              className="form-control"
              placeholder="Rate"
              value={item.rate}
              onChange={(e) => updateItem(item.id, 'rate', e.target.value)}
            />
            <button
              onClick={() => removeItem(item.id)}
              disabled={items.length <= 1}
              className="btn btn-secondary"
              style={{ padding: '10px', justifyContent: 'center' }}
              title="Remove line item"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button onClick={addItem} className="btn btn-secondary">
          <Plus size={16} /> Add Line Item
        </button>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Tax Rate (%)</label>
          <input type="number" min="0" max="100" step="0.5" className="form-control" value={taxPct} onChange={(e) => setTaxPct(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Payment Notes</label>
          <input type="text" className="form-control" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>

      <div
        style={{
          padding: '16px 20px',
          borderRadius: '14px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <span>Subtotal: <strong>{fmt(subtotal)}</strong></span>
        <span>Tax ({taxPct}%): <strong>{fmt(taxAmount)}</strong></span>
        <span style={{ color: '#10b981', fontSize: '1.1rem' }}>Total Due: <strong>{fmt(grandTotal)}</strong></span>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={generateInvoicePdf} disabled={generating} className="btn btn-primary">
          <Receipt size={18} /> {generating ? 'Generating PDF...' : 'Generate PDF Invoice'}
        </button>

        {downloadUrl && (
          <a href={downloadUrl} download={`${invoiceNumber || 'invoice'}.pdf`} className="btn btn-secondary">
            <Download size={18} /> Download Invoice PDF
          </a>
        )}
      </div>
    </div>
  );
}