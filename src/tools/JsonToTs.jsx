import React, { useState } from 'react';
import { Braces, Copy } from 'lucide-react';

function toPascalCase(str) {
  const cleaned = str.replace(/[^a-zA-Z0-9]+/g, ' ').trim();
  if (!cleaned) return 'Item';
  return cleaned
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function generateTsInterfaces(data, rootName = 'RootObject') {
  const interfaces = new Map();

  function inferType(val, nameHint) {
    if (val === null) return 'null';
    if (Array.isArray(val)) {
      if (val.length === 0) return 'any[]';
      const elemTypes = Array.from(new Set(val.map((item) => inferType(item, `${nameHint}Item`))));
      const union = elemTypes.length > 1 ? `(${elemTypes.join(' | ')})` : elemTypes[0];
      return `${union}[]`;
    }
    if (typeof val === 'object') {
      const ifaceName = toPascalCase(nameHint);
      const entries = Object.entries(val);
      const lines = entries.map(([k, v]) => {
        const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
        const childType = inferType(v, k);
        return `  ${safeKey}: ${childType};`;
      });
      interfaces.set(ifaceName, `export interface ${ifaceName} {\n${lines.join('\n')}\n}`);
      return ifaceName;
    }
    return typeof val;
  }

  const topType = inferType(data, rootName);
  const blocks = Array.from(interfaces.values());
  if (!interfaces.has(toPascalCase(rootName))) {
    blocks.unshift(`export type ${toPascalCase(rootName)} = ${topType};`);
  }
  return blocks.join('\n\n');
}

export default function JsonToTs({ showToast }) {
  const [rootName, setRootName] = useState('UserProfile');
  const [jsonInput, setJsonInput] = useState(
    JSON.stringify(
      {
        id: 1042,
        username: 'saifullah',
        isActive: true,
        roles: ['founder', 'developer'],
        profile: { city: 'Rawalpindi', semester: 3 },
      },
      null,
      2
    )
  );
  const [tsOutput, setTsOutput] = useState('');

  const handleConvert = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      const code = generateTsInterfaces(parsed, rootName || 'RootObject');
      setTsOutput(code);
      showToast('TypeScript interfaces generated');
    } catch {
      showToast('Invalid JSON input', 'error');
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Root Interface Name</label>
        <input
          type="text"
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          value={rootName}
          onChange={(e) => setRootName(e.target.value)}
        />
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Sample JSON</label>
          <textarea
            rows="12"
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>TypeScript Interfaces</label>
          <textarea
            rows="12"
            readOnly
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={tsOutput}
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={handleConvert} className="btn btn-primary">
          <Braces size={18} /> Generate TypeScript
        </button>
        {tsOutput && (
          <button
            onClick={() => {
              navigator.clipboard?.writeText(tsOutput);
              showToast('TypeScript copied');
            }}
            className="btn btn-secondary"
          >
            <Copy size={18} /> Copy Interfaces
          </button>
        )}
      </div>
    </div>
  );
}