import React, { useState, useEffect } from 'react';
import { ListTree, Copy } from 'lucide-react';

const VOCAB = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
  'integer', 'nec', 'odio', 'praesent', 'libero', 'cursus', 'ante', 'dapibus',
  'diam', 'sed', 'nisi', 'nulla', 'quis', 'sem', 'nibh', 'elementum',
  'imperdiet', 'duis', 'sagittis', 'mauris', 'fusce', 'tellus', 'augue',
  'semper', 'porta', 'massa', 'vestibulum', 'lacinia', 'arcu', 'eget',
  'class', 'aptent', 'taciti', 'sociosqu', 'ad', 'litora', 'torquent', 'per',
  'conubia', 'nostra', 'inceptos', 'himenaeos', 'curabitur', 'sodales', 'ligula',
  'dignissim', 'convallis', 'aenean', 'vel', 'tortor', 'purus', 'aliquet',
];

function buildSentence(seedOffset, wordLen = 11) {
  const words = [];
  for (let i = 0; i < wordLen; i++) {
    words.push(VOCAB[(seedOffset + i * 7) % VOCAB.length]);
  }
  words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
  return words.join(' ') + '.';
}

export default function LoremIpsum({ showToast }) {
  const [unit, setUnit] = useState('paragraphs');
  const [amount, setAmount] = useState(3);
  const [wrapHtml, setWrapHtml] = useState(false);
  const [output, setOutput] = useState('');

  const generateText = () => {
    const count = Math.max(1, Math.min(50, Number(amount) || 3));
    const seed = Math.floor(Math.random() * VOCAB.length);

    if (unit === 'words') {
      const words = Array.from({ length: count }, (_, i) => VOCAB[(seed + i * 3) % VOCAB.length]);
      words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
      const joined = words.join(' ') + '.';
      setOutput(wrapHtml ? `<p>${joined}</p>` : joined);
      return;
    }

    if (unit === 'sentences') {
      const sentences = Array.from({ length: count }, (_, i) =>
        buildSentence(seed + i * 13, 9 + (i % 6))
      );
      const joined = sentences.join(' ');
      setOutput(wrapHtml ? `<p>${joined}</p>` : joined);
      return;
    }

    const paragraphs = Array.from({ length: count }, (_, pIdx) => {
      const sentences = Array.from({ length: 4 }, (_, sIdx) =>
        buildSentence(seed + pIdx * 19 + sIdx * 11, 10 + ((pIdx + sIdx) % 5))
      );
      const para = sentences.join(' ');
      return wrapHtml ? `<p>${para}</p>` : para;
    });

    setOutput(paragraphs.join('\n\n'));
  };

  useEffect(() => {
    generateText();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>Count (1 – 50)</label>
          <input
            type="number"
            min="1"
            max="50"
            className="form-control"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Unit Type</label>
          <select className="form-control" value={unit} onChange={(e) => setUnit(e.target.value)}>
            <option value="paragraphs">Paragraphs</option>
            <option value="sentences">Sentences</option>
            <option value="words">Words</option>
          </select>
        </div>
        <div className="form-group" style={{ display: 'flex', alignItems: 'center', paddingTop: '24px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input type="checkbox" checked={wrapHtml} onChange={(e) => setWrapHtml(e.target.checked)} />
            <span>Wrap in &lt;p&gt; Tags</span>
          </label>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <button
          onClick={() => {
            generateText();
            showToast('Generated dummy text');
          }}
          className="btn btn-primary"
        >
          <ListTree size="{18}"/> Generate Text
        </button>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(output);
            showToast('Placeholder text copied');
          }}
          className="btn btn-secondary"
        >
          <Copy size="{18}"/> Copy Output
        </button>
      </div>

      <div className="form-group">
        <label>Generated Output</label>
        <textarea
          rows="11"
          readOnly
          className="form-control"
          value={output}
        />
      </div>
    </div>
  );
}