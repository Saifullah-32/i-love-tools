import React, { useState } from 'react';
import { Minimize2, Copy } from 'lucide-react';

function minifyHtml(code) {
  return code
    .replace(/<!--(?!\[if)[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function minifyCss(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*([{}:;,>+~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .replace(/\s+/g, ' ')
    .trim();
}

function minifyJs(code) {
  // Preserve strings and template literals while stripping comments & extra whitespace
  const tokenRegex = /(`(?:\\[\s\S]|[^\\`])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\/\/[^\n]*|\/\*[\s\S]*?\*\//g;
  const stripped = code.replace(tokenRegex, (match, strLiteral) => (strLiteral ? strLiteral : ''));
  return stripped
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
    .replace(/\s*([=+\-*/%<>!&|?:;,{}()[\]])\s*/g, (match, punct, offset, full) => {
      // Keep space if removing it would merge identifiers/keywords
      const prev = full[offset - 1] || '';
      const next = full[offset + match.length] || '';
      if (/[a-zA-Z0-9_$]/.test(prev) && /[a-zA-Z0-9_$]/.test(next)) return ' ';
      return punct;
    })
    .replace(/\n+/g, ';')
    .replace(/;;+/g, ';')
    .replace(/\{;/g, '{')
    .replace(/;\}/g, '}')
    .trim();
}

export default function CodeMinifier({ showToast }) {
  const [lang, setLang] = useState('css');
  const [input, setInput] = useState(
    `/* Card layout */\n.card-box {\n  display: flex;\n  flex-direction: column;\n  padding: 24px;\n  border-radius: 12px;\n}`
  );
  const [output, setOutput] = useState('');
  const [savings, setSavings] = useState(null);

  const handleMinify = () => {
    if (!input.trim()) return;
    let res = '';
    if (lang === 'html') res = minifyHtml(input);
    else if (lang === 'css') res = minifyCss(input);
    else res = minifyJs(input);

    setOutput(res);
    const origBytes = new Blob([input]).size;
    const minBytes = new Blob([res]).size;
    const pct = origBytes > 0 ? Math.max(0, Math.round(((origBytes - minBytes) / origBytes) * 100)) : 0;
    setSavings({ origBytes, minBytes, pct });
    showToast(`Minified (${pct}% smaller)`);
  };

  const copyMinified = () => {
    if (!output) return;
    navigator.clipboard?.writeText(output);
    showToast('Minified code copied');
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Language</label>
        <select className="form-control" value={lang} onChange={(e) => setLang(e.target.value)}>
          <option value="html">HTML</option>
          <option value="css">CSS</option>
          <option value="js">JavaScript</option>
        </select>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Source Code</label>
          <textarea
            rows="11"
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Minified Output</label>
          <textarea
            rows="11"
            readOnly
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={output}
          />
        </div>
      </div>

      {savings && (
        <p style={{ color: 'var(--text-muted)', marginBottom: '15px' }}>
          Size: <strong>{savings.origBytes} B</strong> → <strong>{savings.minBytes} B</strong> ({savings.pct}% saved)
        </p>
      )}

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={handleMinify} className="btn btn-primary">
          <Minimize2 size={18} /> Minify Code
        </button>
        {output && (
          <button onClick={copyMinified} className="btn btn-secondary">
            <Copy size={18} /> Copy Output
          </button>
        )}
      </div>
    </div>
  );
}