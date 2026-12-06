import React, { useState } from 'react';
import { RefreshCw, Copy } from 'lucide-react';

function xmlToObj(node) {
  const children = Array.from(node.children);
  if (children.length === 0) {
    const text = node.textContent.trim();
    if (text === 'true') return true;
    if (text === 'false') return false;
    if (text !== '' && !Number.isNaN(Number(text))) return Number(text);
    return text;
  }
  const obj = {};
  for (const child of children) {
    const val = xmlToObj(child);
    if (Object.prototype.hasOwnProperty.call(obj, child.nodeName)) {
      if (!Array.isArray(obj[child.nodeName])) obj[child.nodeName] = [obj[child.nodeName]];
      obj[child.nodeName].push(val);
    } else {
      obj[child.nodeName] = val;
    }
  }
  return obj;
}

function objToXml(val, tagName = 'root', indent = '') {
  if (Array.isArray(val)) {
    return val.map((item) => objToXml(item, tagName, indent)).join('\n');
  }
  if (val && typeof val === 'object') {
    const inner = Object.entries(val)
      .map(([k, v]) => objToXml(v, k, indent + '  '))
      .join('\n');
    return `${indent}<${tagName}>\n${inner}\n${indent}</${tagName}>`;
  }
  const escaped = String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return `${indent}<${tagName}>${escaped}</${tagName}>`;
}

function objToYaml(val, indent = 0) {
  const pad = '  '.repeat(indent);
  if (val === null || val === undefined) return 'null';
  if (typeof val !== 'object') {
    if (typeof val === 'string') {
      return /[:#\n"']/.test(val) || val === '' ? JSON.stringify(val) : val;
    }
    return String(val);
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return '[]';
    return val
      .map((item) => {
        if (item && typeof item === 'object') {
          const nested = objToYaml(item, indent + 1).trimStart();
          return `${pad}- ${nested}`;
        }
        return `${pad}- ${objToYaml(item, 0)}`;
      })
      .join('\n');
  }
  const entries = Object.entries(val);
  if (entries.length === 0) return '{}';
  return entries
    .map(([k, v]) => {
      if (v && typeof v === 'object') {
        return `${pad}${k}:\n${objToYaml(v, indent + 1)}`;
      }
      return `${pad}${k}: ${objToYaml(v, 0)}`;
    })
    .join('\n');
}

function parseScalar(raw) {
  const s = raw.trim();
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === 'null' || s === '~') return null;
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  if (s !== '' && !Number.isNaN(Number(s))) return Number(s);
  return s;
}

function yamlToObj(yamlText) {
  const lines = yamlText
    .split('\n')
    .map((l) => l.replace(/#.*$/, ''))
    .filter((l) => l.trim().length > 0);

  let idx = 0;
  function parseBlock(minIndent) {
    let result = null;
    while (idx < lines.length) {
      const line = lines[idx];
      const indent = line.search(/\S/);
      if (indent < minIndent) break;
      const trimmed = line.trim();

      if (trimmed.startsWith('- ')) {
        if (result === null) result = [];
        idx++;
        const rest = trimmed.slice(2).trim();
        if (!rest) {
          result.push(parseBlock(indent + 2));
        } else if (rest.includes(':')) {
          const colonIdx = rest.indexOf(':');
          const k = rest.slice(0, colonIdx).trim();
          const v = rest.slice(colonIdx + 1).trim();
          const itemObj = { [k]: v ? parseScalar(v) : parseBlock(indent + 2) };
          while (idx < lines.length && lines[idx].search(/\S/) > indent && !lines[idx].trim().startsWith('- ')) {
            const sub = parseBlock(indent + 2);
            Object.assign(itemObj, sub);
          }
          result.push(itemObj);
        } else {
          result.push(parseScalar(rest));
        }
      } else {
        if (result === null) result = {};
        const colonIdx = trimmed.indexOf(':');
        if (colonIdx === -1) throw new Error(`Invalid YAML line: ${trimmed}`);
        const key = trimmed.slice(0, colonIdx).trim();
        const after = trimmed.slice(colonIdx + 1).trim();
        idx++;
        if (after === '') {
          result[key] = parseBlock(indent + 2);
        } else {
          result[key] = parseScalar(after);
        }
      }
    }
    return result ?? {};
  }

  return parseBlock(0);
}

export default function XmlYamlJson({ showToast }) {
  const [fromFmt, setFromFmt] = useState('json');
  const [toFmt, setToFmt] = useState('yaml');
  const [input, setInput] = useState(
    JSON.stringify({ service: 'audit-iq', version: 2, active: true, regions: ['us-east', 'eu-west'] }, null, 2)
  );
  const [output, setOutput] = useState('');

  const handleConvert = () => {
    try {
      let data;
      if (fromFmt === 'json') {
        data = JSON.parse(input);
      } else if (fromFmt === 'xml') {
        const doc = new DOMParser().parseFromString(input, 'application/xml');
        const errNode = doc.querySelector('parsererror');
        if (errNode) throw new Error('Invalid XML syntax');
        data = { [doc.documentElement.nodeName]: xmlToObj(doc.documentElement) };
      } else {
        data = yamlToObj(input);
      }

      if (toFmt === 'json') setOutput(JSON.stringify(data, null, 2));
      else if (toFmt === 'xml') setOutput(objToXml(data, 'root'));
      else setOutput(objToYaml(data));

      showToast(`Converted ${fromFmt.toUpperCase()} → ${toFmt.toUpperCase()}`);
    } catch (err) {
      showToast(err.message || 'Conversion error', 'error');
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Source Format</label>
          <select className="form-control" value={fromFmt} onChange={(e) => setFromFmt(e.target.value)}>
            <option value="json">JSON</option>
            <option value="yaml">YAML</option>
            <option value="xml">XML</option>
          </select>
        </div>
        <div className="form-group">
          <label>Target Format</label>
          <select className="form-control" value={toFmt} onChange={(e) => setToFmt(e.target.value)}>
            <option value="yaml">YAML</option>
            <option value="json">JSON</option>
            <option value="xml">XML</option>
          </select>
        </div>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Input ({fromFmt.toUpperCase()})</label>
          <textarea
            rows="12"
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Output ({toFmt.toUpperCase()})</label>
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
          <RefreshCw size={18} /> Convert Format
        </button>
        {output && (
          <button
            onClick={() => {
              navigator.clipboard?.writeText(output);
              showToast('Converted output copied');
            }}
            className="btn btn-secondary"
          >
            <Copy size={18} /> Copy Output
          </button>
        )}
      </div>
    </div>
  );
}