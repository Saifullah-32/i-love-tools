import React, { useState } from 'react';
import { Code2, Copy } from 'lucide-react';

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

function beautifyHtml(raw, step) {
  const tokens = raw.replace(/>\s+</g, '><').trim().split(/(<[^>]+>)/g).filter(Boolean);
  let level = 0;
  const lines = [];

  for (const token of tokens) {
    const trimmed = token.trim();
    if (!trimmed) continue;

    if (trimmed.startsWith('</')) {
      level = Math.max(0, level - 1);
      lines.push(step.repeat(level) + trimmed);
    } else if (trimmed.startsWith('<') && !trimmed.startsWith('<!')) {
      const tagMatch = trimmed.match(/^<([a-zA-Z0-9-]+)/);
      const tagName = tagMatch ? tagMatch[1].toLowerCase() : '';
      const selfClosing = trimmed.endsWith('/>') || VOID_TAGS.has(tagName);
      lines.push(step.repeat(level) + trimmed);
      if (!selfClosing) level++;
    } else {
      lines.push(step.repeat(level) + trimmed);
    }
  }
  return lines.join('\n');
}

function beautifyCss(raw, step) {
  const cleaned = raw
    .replace(/\s*{\s*/g, ' {\n')
    .replace(/;\s*/g, ';\n')
    .replace(/\s*}\s*/g, '\n}\n');

  let level = 0;
  return cleaned
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.startsWith('}')) level = Math.max(0, level - 1);
      const out = step.repeat(level) + line;
      if (line.endsWith('{')) level++;
      return out;
    })
    .join('\n');
}

function beautifyBraceLang(raw, step) {
  const strings = [];
  const masked = raw.replace(/(`(?:\\[\s\S]|[^\\`])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g, (m) => {
    const id = strings.push(m) - 1;
    return `__CODE_STR_${id}__`;
  });

  const expanded = masked
    .replace(/\s*{\s*/g, ' {\n')
    .replace(/;\s*/g, ';\n')
    .replace(/\s*}\s*/g, '\n}\n');

  let level = 0;
  const formatted = expanded
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.startsWith('}')) level = Math.max(0, level - 1);
      const indented = step.repeat(level) + line;
      if (line.endsWith('{')) level++;
      return indented;
    })
    .join('\n');

  return formatted.replace(/__CODE_STR_(\d+)__/g, (_, i) => strings[Number(i)]);
}

export default function CodeBeautifier({ showToast }) {
  const [language, setLanguage] = useState('html');
  const [indentSize, setIndentSize] = useState(2);
  const [code, setCode] = useState(
    '<div class="card"><img src="logo.png" alt="Logo"><h2>I Love Tools</h2><p>Fast client-side utilities.</p></div>'
  );

  const handleBeautify = () => {
    if (!code.trim()) return;
    const step = ' '.repeat(Number(indentSize));
    let result = code;
    if (language === 'html') result = beautifyHtml(code, step);
    else if (language === 'css') result = beautifyCss(code, step);
    else result = beautifyBraceLang(code, step);

    setCode(result);
    showToast('Code formatted');
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>Language</label>
          <select className="form-control" value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="html">HTML / XML</option>
            <option value="css">CSS / SCSS</option>
            <option value="js">JavaScript / C-Style</option>
          </select>
        </div>
        <div className="form-group">
          <label>Indent Width</label>
          <select className="form-control" value={indentSize} onChange={(e) => setIndentSize(e.target.value)}>
            <option value="2">2 Spaces</option>
            <option value="4">4 Spaces</option>
          </select>
        </div>
      </div>

      <div className="form-group">
        <label>Code Snippet</label>
        <textarea
          rows="13"
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={handleBeautify} className="btn btn-primary">
          <Code2 size={18} /> Beautify Code
        </button>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(code);
            showToast('Code copied');
          }}
          className="btn btn-secondary"
        >
          <Copy size={18} /> Copy Code
        </button>
      </div>
    </div>
  );
}