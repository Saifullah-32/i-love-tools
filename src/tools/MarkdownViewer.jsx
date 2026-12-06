import React, { useState, useMemo, useEffect } from 'react';
import { FileCode2, Copy, Download } from 'lucide-react';

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseInlineMarkdown(text) {
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  out = out.replace(/_([^_]+)_/g, '<em>$1</em>');
  out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, rawUrl) => {
    const safeUrl = /^(https?:\/\/|mailto:|\/|#)/i.test(rawUrl.trim()) ? rawUrl.trim() : '#';
    return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });
  return out;
}

function markdownToSanitizedHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const html = [];
  let inCodeBlock = false;
  let codeLines = [];
  let listType = null;

  const closeList = () => {
    if (listType) {
      html.push(`</${listType}>`);
      listType = null;
    }
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      closeList();
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLines = [];
      } else {
        html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        inCodeBlock = false;
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      closeList();
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      closeList();
      html.push('<hr />');
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      closeList();
      const level = headingMatch[1].length;
      html.push(`<h${level}>${parseInlineMarkdown(headingMatch[2])}</h${level}>`);
      continue;
    }

    if (trimmed.startsWith('>')) {
      closeList();
      html.push(`<blockquote>${parseInlineMarkdown(trimmed.replace(/^>\s?/, ''))}</blockquote>`);
      continue;
    }

    const ulMatch = trimmed.match(/^[-*+]\s+(.*)$/);
    if (ulMatch) {
      if (listType !== 'ul') {
        closeList();
        listType = 'ul';
        html.push('<ul>');
      }
      html.push(`<li>${parseInlineMarkdown(ulMatch[1])}</li>`);
      continue;
    }

    const olMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (listType !== 'ol') {
        closeList();
        listType = 'ol';
        html.push('<ol>');
      }
      html.push(`<li>${parseInlineMarkdown(olMatch[1])}</li>`);
      continue;
    }

    closeList();
    html.push(`<p>${parseInlineMarkdown(trimmed)}</p>`);
  }

  if (inCodeBlock) {
    html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
  }
  closeList();
  return html.join('\n');
}

const SAMPLE_MD = `# I Love Tools Documentation

Write **Markdown** on the left and inspect the live rendered output on the right.

## Key Features
- 100% client-side execution
- Zero server uploads
- Instant \`HTML\` export

> "Privacy is not an option, and it shouldn't be the price we accept for just getting on the Internet."

\`\`\`javascript
const status = 'offline-ready';
console.log(status);
\`\`\``;

export default function MarkdownViewer({ showToast }) {
  const [markdown, setMarkdown] = useState(SAMPLE_MD);
  const [viewTab, setViewTab] = useState('preview');
  const [downloadUrl, setDownloadUrl] = useState(null);

  const renderedHtml = useMemo(() => markdownToSanitizedHtml(markdown), [markdown]);

  useEffect(() => {
    const blob = new Blob([renderedHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    setDownloadUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [renderedHtml]);

  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', gap: '10px', marginBottom: '18px', flexWrap: 'wrap' }}>
        <button
          onClick={() => setViewTab('preview')}
          className={viewTab === 'preview' ? 'btn btn-primary' : 'btn btn-secondary'}
        >
          Live Preview
        </button>
        <button
          onClick={() => setViewTab('html')}
          className={viewTab === 'html' ? 'btn btn-primary' : 'btn btn-secondary'}
        >
          <FileCode2 size="{18}"/> Raw HTML Output
        </button>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Markdown Editor</label>
          <textarea
            rows="15"
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>{viewTab === 'preview' ? 'Rendered Preview' : 'Sanitized HTML Code'}</label>
          {viewTab === 'preview' ? (
            <div
              style={{
                minHeight: '350px',
                padding: '18px',
                borderRadius: '12px',
                border: '1px solid var(--border)',
                background: 'var(--bg-card)',
                lineHeight: '1.7',
                overflowX: 'auto',
              }}
              dangerouslySetInnerHTML={{ __html: renderedHtml }}
            />
          ) : (
            <textarea
              rows="15"
              readOnly
              className="form-control"
              style={{ fontFamily: 'monospace' }}
              value={renderedHtml}
            />
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(renderedHtml);
            showToast('Sanitized HTML copied');
          }}
          className="btn btn-primary"
        >
          <Copy size="{18}"/> Copy HTML
        </button>
        {downloadUrl && (
          <a href={downloadUrl} download="document.html" className="btn btn-secondary">
            <Download size="{18}"/> Download .HTML
          </a>
        )}
      </div>
    </div>
  );
}