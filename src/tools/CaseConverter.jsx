import React, { useState } from 'react';
import { Copy } from 'lucide-react';

function splitWords(str) {
  return str
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export default function CaseConverter({ showToast }) {
  const [text, setText] = useState('client side developer utilities');

  const applyTransform = (type) => {
    if (!text.trim()) return;
    let next = text;

    if (type === 'upper') {
      next = text.toUpperCase();
    } else if (type === 'lower') {
      next = text.toLowerCase();
    } else if (type === 'title') {
      next = text
        .toLowerCase()
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
    } else if (type === 'sentence') {
      next = text
        .toLowerCase()
        .replace(/(^\s*\w|[.!?]\s+\w)/g, (ch) => ch.toUpperCase());
    } else if (type === 'camel') {
      const words = splitWords(text);
      next = words
        .map((w, i) =>
          i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
        )
        .join('');
    } else if (type === 'pascal') {
      const words = splitWords(text);
      next = words
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join('');
    } else if (type === 'snake') {
      next = splitWords(text)
        .map((w) => w.toLowerCase())
        .join('_');
    } else if (type === 'kebab') {
      next = splitWords(text)
        .map((w) => w.toLowerCase())
        .join('-');
    } else if (type === 'constant') {
      next = splitWords(text)
        .map((w) => w.toUpperCase())
        .join('_');
    }

    setText(next);
    showToast(`Converted to ${type}`);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Input / Converted Text</label>
        <textarea
          rows="7"
          className="form-control"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter text or identifier to convert..."
        />
      </div>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <button onClick={() => applyTransform('upper')} className="btn btn-secondary">UPPERCASE</button>
        <button onClick={() => applyTransform('lower')} className="btn btn-secondary">lowercase</button>
        <button onClick={() => applyTransform('title')} className="btn btn-secondary">Title Case</button>
        <button onClick={() => applyTransform('sentence')} className="btn btn-secondary">Sentence case</button>
        <button onClick={() => applyTransform('camel')} className="btn btn-secondary">camelCase</button>
        <button onClick={() => applyTransform('pascal')} className="btn btn-secondary">PascalCase</button>
        <button onClick={() => applyTransform('snake')} className="btn btn-secondary">snake_case</button>
        <button onClick={() => applyTransform('kebab')} className="btn btn-secondary">kebab-case</button>
        <button onClick={() => applyTransform('constant')} className="btn btn-secondary">CONSTANT_CASE</button>
      </div>

      <button
        onClick={() => {
          navigator.clipboard?.writeText(text);
          showToast('Converted text copied');
        }}
        className="btn btn-primary"
      >
        <Copy size="{18}"/> Copy Result
      </button>
    </div>
  );
}