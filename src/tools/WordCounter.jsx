import React, { useState, useMemo } from 'react';
import { Copy, Trash2 } from 'lucide-react';

const STOP_WORDS = new Set([
  'the', 'and', 'to', 'of', 'a', 'in', 'is', 'that', 'for', 'it', 'as', 'was',
  'with', 'on', 'are', 'be', 'this', 'by', 'or', 'from', 'at', 'an', 'have',
]);

export default function WordCounter({ showToast }) {
  const [text, setText] = useState(
    'Building fast, client-side developer tools keeps user data private. Zero server uploads means instant feedback and complete peace of mind.'
  );

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const wordsList = trimmed ? trimmed.split(/\s+/) : [];
    const wordCount = wordsList.length;
    const charWithSpaces = text.length;
    const charNoSpaces = text.replace(/\s/g, '').length;
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length : 0;

    const readSeconds = Math.ceil((wordCount / 200) * 60);
    const speakSeconds = Math.ceil((wordCount / 130) * 60);

    const freq = {};
    wordsList.forEach((raw) => {
      const clean = raw.toLowerCase().replace(/[^a-z0-9'-]/g, '');
      if (clean.length > 2 && !STOP_WORDS.has(clean)) {
        freq[clean] = (freq[clean] || 0) + 1;
      }
    });

    const topKeywords = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      wordCount,
      charWithSpaces,
      charNoSpaces,
      sentences,
      paragraphs,
      readSeconds,
      speakSeconds,
      topKeywords,
    };
  }, [text]);

  const formatDuration = (secs) => {
    if (secs === 0) return '0s';
    if (secs < 60) return `${secs}s`;
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '22px' }}>
        {[
          { label: 'Words', value: stats.wordCount.toLocaleString() },
          { label: 'Characters', value: stats.charWithSpaces.toLocaleString() },
          { label: 'Chars (No Spaces)', value: stats.charNoSpaces.toLocaleString() },
          { label: 'Sentences', value: stats.sentences.toLocaleString() },
          { label: 'Paragraphs', value: stats.paragraphs.toLocaleString() },
          { label: 'Reading Time', value: formatDuration(stats.readSeconds) },
        ].map((box) => (
          <div
            key={box.label}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '14px',
              padding: '16px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '1.7rem', fontWeight: '800', marginBottom: '4px' }}>{box.value}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{box.label}</div>
          </div>
        ))}
      </div>

      <div className="form-group">
        <label>Your Text</label>
        <textarea
          rows="10"
          className="form-control"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Start typing or paste your document here..."
        />
      </div>

      {stats.topKeywords.length > 0 && (
        <div style={{ marginBottom: '20px', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Top Keywords:</span>
          {stats.topKeywords.map(([word, count]) => (
            <span
              key={word}
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                fontSize: '0.85rem',
              }}
            >
              {word} ({count})
            </span>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(text);
            showToast('Text copied');
          }}
          className="btn btn-primary"
        >
          <Copy size="{18}"/> Copy Text
        </button>
        <button
          onClick={() => {
            setText('');
            showToast('Text cleared');
          }}
          className="btn btn-secondary"
        >
          <Trash2 size="{18}"/> Clear
        </button>
      </div>
    </div>
  );
}