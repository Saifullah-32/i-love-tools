import React, { useState, useMemo } from 'react';
import { Copy, RotateCcw } from 'lucide-react';

export default function UtmBuilder({ showToast }) {
  const [baseUrl, setBaseUrl] = useState('https://ilovetools.dev');
  const [source, setSource] = useState('twitter');
  const [medium, setMedium] = useState('social');
  const [campaign, setCampaign] = useState('product_launch');
  const [term, setTerm] = useState('');
  const [content, setContent] = useState('');

  const { finalUrl, error } = useMemo(() => {
    const trimmed = baseUrl.trim();
    if (!trimmed) return { finalUrl: '', error: null };
    try {
      const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      const urlObj = new URL(normalized);
      if (source.trim()) urlObj.searchParams.set('utm_source', source.trim());
      if (medium.trim()) urlObj.searchParams.set('utm_medium', medium.trim());
      if (campaign.trim()) urlObj.searchParams.set('utm_campaign', campaign.trim());
      if (term.trim()) urlObj.searchParams.set('utm_term', term.trim());
      if (content.trim()) urlObj.searchParams.set('utm_content', content.trim());
      return { finalUrl: urlObj.toString(), error: null };
    } catch {
      return { finalUrl: '', error: 'Enter a valid destination website URL' };
    }
  }, [baseUrl, source, medium, campaign, term, content]);

  const applyPreset = (src, med, camp) => {
    setSource(src);
    setMedium(med);
    setCampaign(camp);
    showToast(`Applied ${src} preset`);
  };

  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '18px' }}>
        <button onClick={() => applyPreset('newsletter', 'email', 'weekly_digest')} className="btn btn-secondary">
          Preset: Email Newsletter
        </button>
        <button onClick={() => applyPreset('google', 'cpc', 'search_brand')} className="btn btn-secondary">
          Preset: Google Ads CPC
        </button>
        <button onClick={() => applyPreset('linkedin', 'social', 'founder_post')} className="btn btn-secondary">
          Preset: LinkedIn Post
        </button>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Website Destination URL *</label>
          <input
            type="url"
            className="form-control"
            placeholder="https://example.com/landing"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Campaign Source (utm_source) *</label>
          <input
            type="text"
            className="form-control"
            placeholder="e.g. google, newsletter, twitter"
            value={source}
            onChange={(e) => setSource(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Campaign Medium (utm_medium) *</label>
          <input
            type="text"
            className="form-control"
            placeholder="e.g. cpc, email, social"
            value={medium}
            onChange={(e) => setMedium(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Campaign Name (utm_campaign) *</label>
          <input
            type="text"
            className="form-control"
            placeholder="e.g. spring_sale"
            value={campaign}
            onChange={(e) => setCampaign(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Campaign Term (utm_term — Optional)</label>
          <input
            type="text"
            className="form-control"
            placeholder="Paid search keyword"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Campaign Content (utm_content — Optional)</label>
          <input
            type="text"
            className="form-control"
            placeholder="e.g. hero_cta_button"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </div>
      </div>

      {error ? (
        <p style={{ color: '#ef4444' }}>{error}</p>
      ) : (
        <div className="form-group">
          <label>Generated Campaign Tracking URL</label>
          <textarea
            rows="3"
            readOnly
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={finalUrl}
          />
        </div>
      )}

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button
          disabled={!finalUrl}
          onClick={() => {
            navigator.clipboard?.writeText(finalUrl);
            showToast('Campaign URL copied');
          }}
          className="btn btn-primary"
        >
          <Copy size={18} /> Copy Tracking URL
        </button>
        <button
          onClick={() => {
            setSource('');
            setMedium('');
            setCampaign('');
            setTerm('');
            setContent('');
            showToast('UTM fields cleared');
          }}
          className="btn btn-secondary"
        >
          <RotateCcw size={18} /> Clear Parameters
        </button>
      </div>
    </div>
  );
}