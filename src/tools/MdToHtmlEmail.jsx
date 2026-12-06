import React, { useState, useMemo } from 'react';
import { Mail, Copy } from 'lucide-react';

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function inlineEmailMd(text, accent) {
  let out = esc(text);
  out = out.replace(
    /`([^`]+)`/g,
    '<code style="background:#f1f5f9;color:#0f172a;padding:2px 6px;border-radius:4px;font-family:Consolas,Monaco,monospace;font-size:13px;">$1</code>'
  );
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong style="font-weight:700;color:#0f172a;">$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em style="font-style:italic;">$1</em>');
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, rawUrl) => {
    const safeUrl = /^(https?:\/\/|mailto:)/i.test(rawUrl.trim()) ? rawUrl.trim() : '#';
    return `<a href="${safeUrl}" style="color:${accent};text-decoration:underline;font-weight:600;">${label}</a>`;
  });
  return out;
}

function buildInlineEmailHtml(md, accent) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let listTag = null;

  const closeList = () => {
    if (listTag) {
      blocks.push(`</${listTag}>`);
      listTag = null;
    }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      closeList();
      continue;
    }

    if (/^---+$/.test(line)) {
      closeList();
      blocks.push('<hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />');
      continue;
    }

    const hMatch = line.match(/^(#{1,3})\s+(.*)$/);
    if (hMatch) {
      closeList();
      const lvl = hMatch[1].length;
      const sizes = { 1: '24px', 2: '19px', 3: '16px' };
      blocks.push(
        `<h${lvl} style="margin:0 0 12px 0;font-size:${sizes[lvl]};line-height:1.3;color:#0f172a;font-weight:700;">${inlineEmailMd(hMatch[2], accent)}</h${lvl}>`
      );
      continue;
    }

    if (line.startsWith('>')) {
      closeList();
      blocks.push(
        `<blockquote style="margin:14px 0;padding:10px 16px;border-left:4px solid ${accent};background:#f8fafc;color:#334155;font-style:italic;">${inlineEmailMd(line.replace(/^>\s?/, ''), accent)}</blockquote>`
      );
      continue;
    }

    const ul = line.match(/^[-*]\s+(.*)$/);
    if (ul) {
      if (listTag !== 'ul') {
        closeList();
        listTag = 'ul';
        blocks.push('<ul style="margin:0 0 14px 0;padding-left:22px;color:#334155;">');
      }
      blocks.push(`<li style="margin-bottom:6px;line-height:1.6;">${inlineEmailMd(ul[1], accent)}</li>`);
      continue;
    }

    const ol = line.match(/^\d+\.\s+(.*)$/);
    if (ol) {
      if (listTag !== 'ol') {
        closeList();
        listTag = 'ol';
        blocks.push('<ol style="margin:0 0 14px 0;padding-left:22px;color:#334155;">');
      }
      blocks.push(`<li style="margin-bottom:6px;line-height:1.6;">${inlineEmailMd(ol[1], accent)}</li>`);
      continue;
    }

    closeList();
    blocks.push(
      `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#334155;">${inlineEmailMd(line, accent)}</p>`
    );
  }
  closeList();

  return `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#ffffff;color:#334155;border:1px solid #e2e8f0;border-radius:10px;">\n${blocks.join('\n')}\n</div>`;
}

const SAMPLE_EMAIL = `# Weekly Project Update

Hi Team,

Here is our progress summary for this sprint:

- Completed **client-side PDF & Developer utilities**
- Reduced bundle load time with route-level code splitting
- Deployed staging build to [I Love Tools](https://ilovetools.dev)

> Next milestone: Finalize Business & Utility tools before Friday.

Best regards,
**Saifullah Abid**`;

export default function MdToHtmlEmail({ showToast }) {
  const [markdown, setMarkdown] = useState(SAMPLE_EMAIL);
  const [accentColor, setAccentColor] = useState('#4f46e5');

  const emailHtml = useMemo(() => buildInlineEmailHtml(markdown, accentColor), [markdown, accentColor]);

  const copyRichEmail = async () => {
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        const htmlBlob = new Blob([emailHtml], { type: 'text/html' });
        const textBlob = new Blob([markdown], { type: 'text/plain' });
        await navigator.clipboard.write([
          new ClipboardItem({ 'text/html': htmlBlob, 'text/plain': textBlob }),
        ]);
        showToast('Copied formatted email! Paste directly into Gmail or Outlook');
        return;
      }
    } catch {
      // Fallback to raw HTML copy
    }
    navigator.clipboard?.writeText(emailHtml);
    showToast('Inline HTML copied');
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Brand Link & Accent Color</label>
        <input
          type="color"
          className="form-control"
          style={{ height: '48px', width: '120px', padding: '6px' }}
          value={accentColor}
          onChange={(e) => setAccentColor(e.target.value)}
        />
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Markdown Email Draft</label>
          <textarea
            rows="14"
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Email Client Preview</label>
          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              border: '1px solid var(--border)',
              background: '#f1f5f9',
              minHeight: '330px',
            }}
            dangerouslySetInnerHTML={{ __html: emailHtml }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={copyRichEmail} className="btn btn-primary">
          <Mail size="{18}"/> Copy Formatted Email (For Gmail / Outlook)
        </button>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(emailHtml);
            showToast('Raw inline HTML copied');
          }}
          className="btn btn-secondary"
        >
          <Copy size="{18}"/> Copy Inline HTML Code
        </button>
      </div>
    </div>
  );
}