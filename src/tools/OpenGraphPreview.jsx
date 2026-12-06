import React, { useState, useEffect } from 'react';
import { Copy } from 'lucide-react';

export default function OpenGraphPreview({ showToast }) {
  const [title, setTitle] = useState('I Love Tools — 100+ Free Browser-Based Utilities');
  const [description, setDescription] = useState(
    'Zero-server PDF tools, image compressors, code formatters, and cryptographic utilities running locally in your browser.'
  );
  const [url, setUrl] = useState('https://ilovetools.dev');
  const [siteName, setSiteName] = useState('I Love Tools');
  const [imageUrl, setImageUrl] = useState('');
  const [localPreviewUrl, setLocalPreviewUrl] = useState(null);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  const handleLocalImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setLocalPreviewUrl(URL.createObjectURL(file));
    showToast('Loaded local preview image');
  };

  const activeImg = localPreviewUrl || imageUrl.trim();
  const domain = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return 'ilovetools.dev';
    }
  })();

  const ogSnippet = [
    `<meta property="og:site_name" content="${siteName.replace(/"/g, '&quot;')}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${url.replace(/"/g, '&quot;')}" />`,
    `<meta property="og:title" content="${title.replace(/"/g, '&quot;')}" />`,
    `<meta property="og:description" content="${description.replace(/"/g, '&quot;')}" />`,
    `<meta property="og:image" content="${(imageUrl || 'https://example.com/og-image.png').replace(/"/g, '&quot;')}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${title.replace(/"/g, '&quot;')}" />`,
    `<meta name="twitter:description" content="${description.replace(/"/g, '&quot;')}" />`,
    `<meta name="twitter:image" content="${(imageUrl || 'https://example.com/og-image.png').replace(/"/g, '&quot;')}" />`,
  ].join('\n');

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '26px' }}>
        {/* X / Twitter Card Preview */}
        <div>
          <div style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>
            X / Twitter Large Card Preview
          </div>
          <div
            style={{
              borderRadius: '16px',
              overflow: 'hidden',
              border: '1px solid #cfd9de',
              background: '#ffffff',
              color: '#0f1419',
              textAlign: 'left',
            }}
          >
            <div
              style={{
                width: '100%',
                aspectRatio: '1.91 / 1',
                background: 'linear-gradient(135deg, #4f46e5 0%, #0ea5e9 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: '700',
                overflow: 'hidden',
              }}
            >
              {activeImg ? (
                <img src={activeImg} alt="OG Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span>1200 × 630 OpenGraph Banner</span>
              )}
            </div>
            <div style={{ padding: '12px 14px' }}>
              <div style={{ fontSize: '0.82rem', color: '#536471', marginBottom: '2px' }}>{domain}</div>
              <div style={{ fontSize: '0.98rem', fontWeight: '700', marginBottom: '4px', lineHeight: 1.3 }}>
                {title || 'Link Title'}
              </div>
              <div style={{ fontSize: '0.88rem', color: '#536471', lineHeight: 1.35 }}>
                {description.slice(0, 115) || 'Description snippet'}
              </div>
            </div>
          </div>
        </div>

        {/* iMessage Rich Link Bubble Preview */}
        <div>
          <div style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>
            iMessage Rich Link Preview
          </div>
          <div
            style={{
              borderRadius: '18px',
              overflow: 'hidden',
              background: '#e9e9eb',
              color: '#000000',
              textAlign: 'left',
              maxWidth: '380px',
            }}
          >
            <div
              style={{
                width: '100%',
                aspectRatio: '1.91 / 1',
                background: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#cbd5e1',
                fontWeight: '600',
                overflow: 'hidden',
              }}
            >
              {activeImg ? (
                <img src={activeImg} alt="iMessage Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span>1200 × 630 Social Preview</span>
              )}
            </div>
            <div style={{ padding: '12px 14px' }}>
              <div style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '4px', lineHeight: 1.3 }}>
                {title || 'Page Title'}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{domain}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>OG Title</label>
          <input type="text" className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Site Name</label>
          <input type="text" className="form-control" value={siteName} onChange={(e) => setSiteName(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Destination URL</label>
          <input type="url" className="form-control" value={url} onChange={(e) => setUrl(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Image URL (og:image)</label>
          <input
            type="url"
            className="form-control"
            placeholder="https://example.com/banner.png"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
          />
        </div>
      </div>

      <div className="form-group">
        <label>Or Test a Local Image File in the Preview Cards</label>
        <input type="file" accept="image/*" onChange={handleLocalImage} className="file-input" />
      </div>

      <div className="form-group">
        <label>OG Description</label>
        <textarea rows="2" className="form-control" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <button
        onClick={() => {
          navigator.clipboard?.writeText(ogSnippet);
          showToast('OpenGraph meta tags copied');
        }}
        className="btn btn-primary"
      >
        <Copy size={18} /> Copy OpenGraph Meta Tags
      </button>
    </div>
  );
}