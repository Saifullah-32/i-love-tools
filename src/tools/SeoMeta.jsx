import React, { useState } from 'react';
import { Copy } from 'lucide-react';

function escAttr(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export default function SeoMeta({ showToast }) {
  const [title, setTitle] = useState('I Love Tools — 100+ Free Client-Side Developer & PDF Utilities');
  const [description, setDescription] = useState(
    'Process PDFs, images, JSON, and encryption keys 100% locally in your browser. Fast, private, and zero server uploads.'
  );
  const [url, setUrl] = useState('https://ilovetools.dev');
  const [keywords, setKeywords] = useState('developer tools, pdf tools, json formatter, client-side utilities');
  const [author, setAuthor] = useState('Software Index');
  const [robots, setRobots] = useState('index, follow');
  const [ogImage, setOgImage] = useState('https://ilovetools.dev/og-banner.png');

  const cleanDomain = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return 'example.com';
    }
  })();

  const metaTags = [
    `<!-- Primary Meta Tags -->`,
    `<title>${escAttr(title)}</title>`,
    `<meta name="title" content="${escAttr(title)}" />`,
    `<meta name="description" content="${escAttr(description)}" />`,
    keywords.trim() ? `<meta name="keywords" content="${escAttr(keywords)}" />` : null,
    author.trim() ? `<meta name="author" content="${escAttr(author)}" />` : null,
    `<meta name="robots" content="${escAttr(robots)}" />`,
    url.trim() ? `<link rel="canonical" href="${escAttr(url)}" />` : null,
    ``,
    `<!-- Open Graph / Facebook -->`,
    `<meta property="og:type" content="website" />`,
    url.trim() ? `<meta property="og:url" content="${escAttr(url)}" />` : null,
    `<meta property="og:title" content="${escAttr(title)}" />`,
    `<meta property="og:description" content="${escAttr(description)}" />`,
    ogImage.trim() ? `<meta property="og:image" content="${escAttr(ogImage)}" />` : null,
    ``,
    `<!-- Twitter -->`,
    `<meta property="twitter:card" content="summary_large_image" />`,
    url.trim() ? `<meta property="twitter:url" content="${escAttr(url)}" />` : null,
    `<meta property="twitter:title" content="${escAttr(title)}" />`,
    `<meta property="twitter:description" content="${escAttr(description)}" />`,
    ogImage.trim() ? `<meta property="twitter:image" content="${escAttr(ogImage)}" />` : null,
  ]
    .filter((line) => line !== null)
    .join('\n');

  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          padding: '22px',
          borderRadius: '16px',
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          marginBottom: '26px',
          textAlign: 'left',
        }}
      >
        <div style={{ fontSize: '0.78rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>
          Google Search Result Preview
        </div>
        <div style={{ fontSize: '0.88rem', color: '#202124', marginBottom: '2px' }}>{cleanDomain}</div>
        <div style={{ fontSize: '0.8rem', color: '#4d5156', marginBottom: '6px' }}>{url || 'https://example.com'}</div>
        <div style={{ fontSize: '1.25rem', color: '#1a0dab', fontWeight: '500', marginBottom: '6px', lineHeight: 1.3 }}>
          {title.slice(0, 65) || 'Page Title'}
        </div>
        <div style={{ fontSize: '0.92rem', color: '#4d5156', lineHeight: 1.5 }}>
          {description.slice(0, 165) || 'Meta description snippet appears here in search results.'}
        </div>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>Page Title ({title.length} / 60 recommended)</label>
          <input type="text" className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="form-group">
          <label>Canonical URL</label>
          <input type="url" className="form-control" value={url} onChange={(e) => setUrl(e.target.value)} />
        </div>

        <div className="form-group">
          <label>Author</label>
          <input type="text" className="form-control" value={author} onChange={(e) => setAuthor(e.target.value)} />
        </div>

        <div className="form-group">
          <label>Robots Indexing</label>
          <select className="form-control" value={robots} onChange={(e) => setRobots(e.target.value)}>
            <option value="index, follow">index, follow (Default)</option>
            <option value="noindex, follow">noindex, follow</option>
            <option value="index, nofollow">index, nofollow</option>
            <option value="noindex, nofollow">noindex, nofollow</option>
          </select>
        </div>

        <div className="form-group">
          <label>Keywords (Comma-separated)</label>
          <input type="text" className="form-control" value={keywords} onChange={(e) => setKeywords(e.target.value)} />
        </div>

        <div className="form-group">
          <label>Social Preview Image URL (og:image)</label>
          <input type="url" className="form-control" value={ogImage} onChange={(e) => setOgImage(e.target.value)} />
        </div>
      </div>

      <div className="form-group">
        <label>Meta Description ({description.length} / 160 recommended)</label>
        <textarea
          rows="3"
          className="form-control"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label>Generated HTML &lt;head&gt; Tags</label>
        <textarea
          rows="13"
          readOnly
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          value={metaTags}
        />
      </div>

      <button
        onClick={() => {
          navigator.clipboard?.writeText(metaTags);
          showToast('SEO meta tags copied');
        }}
        className="btn btn-primary"
      >
        <Copy size={18} /> Copy HTML Meta Tags
      </button>
    </div>
  );
}