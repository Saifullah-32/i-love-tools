import React, { useState } from 'react';
import { Sparkles, Copy } from 'lucide-react';

export default function TextCleaner({ showToast }) {
  const [text, setText] = useState(
    '  Hello\u200B   world!!   \n\n\n  “Smart quotes”   and   extra   spaces.\n  “Smart quotes”   and   extra   spaces.  '
  );
  const [opts, setOpts] = useState({
    collapseSpaces: true,
    trimLines: true,
    collapseBlankLines: true,
    stripInvisible: true,
    normalizeQuotes: true,
    stripHtml: false,
    dedupeLines: false,
  });

  const toggleOpt = (key) => {
    setOpts((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleClean = () => {
    let res = text;

    if (opts.stripInvisible) {
      res = res.replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '');
    }
    if (opts.stripHtml) {
      res = res.replace(/<[^>]*>/g, '');
    }
    if (opts.normalizeQuotes) {
      res = res
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2013\u2014]/g, '-');
    }

    let lines = res.split(/\r?\n/);

    if (opts.collapseSpaces) {
      lines = lines.map((l) => l.replace(/[ \t]{2,}/g, ' '));
    }
    if (opts.trimLines) {
      lines = lines.map((l) => l.trim());
    }
    if (opts.dedupeLines) {
      const seen = new Set();
      lines = lines.filter((l) => {
        if (l === '') return true;
        if (seen.has(l)) return false;
        seen.add(l);
        return true;
      });
    }

    res = lines.join('\n');

    if (opts.collapseBlankLines) {
      res = res.replace(/\n{3,}/g, '\n\n').trim();
    }

    setText(res);
    showToast('Text cleaned');
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '18px' }}>
        {[
          { key: 'collapseSpaces', label: 'Collapse Multiple Spaces' },
          { key: 'trimLines', label: 'Trim Leading & Trailing Spaces' },
          { key: 'collapseBlankLines', label: 'Remove Extra Blank Lines' },
          { key: 'stripInvisible', label: 'Remove Zero-Width / Invisible Chars' },
          { key: 'normalizeQuotes', label: 'Convert Smart Quotes & Em-Dashes' },
          { key: 'stripHtml', label: 'Strip HTML Tags' },
          { key: 'dedupeLines', label: 'Remove Duplicate Lines' },
        ].map((rule) => (
          <label key={rule.key} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={opts[rule.key]}
              onChange={() => toggleOpt(rule.key)}
            />
            <span>{rule.label}</span>
          </label>
        ))}
      </div>

      <div className="form-group">
        <label>Text Workspace</label>
        <textarea
          rows="9"
          className="form-control"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste messy text here..."
        />
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={handleClean} className="btn btn-primary">
          <Sparkles size="{18}"/> Clean Text
        </button>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(text);
            showToast('Cleaned text copied');
          }}
          className="btn btn-secondary"
        >
          <Copy size="{18}"/> Copy Text
        </button>
      </div>
    </div>
  );
}