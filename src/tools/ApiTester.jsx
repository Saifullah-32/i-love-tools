import React, { useState } from 'react';
import { Send, Copy } from 'lucide-react';

export default function ApiTester({ showToast }) {
  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState('https://jsonplaceholder.typicode.com/todos/1');
  const [headersJson, setHeadersJson] = useState('{\n  "Accept": "application/json"\n}');
  const [bodyJson, setBodyJson] = useState('{\n  "title": "Test Item",\n  "completed": false\n}');
  const [loading, setLoading] = useState(false);
  const [responseMeta, setResponseMeta] = useState(null);
  const [responseBody, setResponseBody] = useState('');

  const sendRequest = async () => {
    if (!url.trim()) return;
    let parsedHeaders = {};
    if (headersJson.trim()) {
      try {
        parsedHeaders = JSON.parse(headersJson);
      } catch {
        showToast('Headers must be valid JSON', 'error');
        return;
      }
    }

    const opts = { method, headers: parsedHeaders };
    if (method !== 'GET' && method !== 'HEAD' && bodyJson.trim()) {
      opts.body = bodyJson;
      if (!Object.keys(parsedHeaders).some((k) => k.toLowerCase() === 'content-type')) {
        opts.headers['Content-Type'] = 'application/json';
      }
    }

    setLoading(true);
    const start = performance.now();
    try {
      const res = await fetch(url.trim(), opts);
      const elapsed = Math.round(performance.now() - start);
      const rawText = await res.text();
      let formatted = rawText;
      try {
        formatted = JSON.stringify(JSON.parse(rawText), null, 2);
      } catch {
        // Leave as plain text if not JSON
      }

      setResponseMeta({
        status: res.status,
        statusText: res.statusText,
        ok: res.ok,
        timeMs: elapsed,
      });
      setResponseBody(formatted);
      showToast(`HTTP ${res.status} (${elapsed} ms)`);
    } catch (err) {
      setResponseMeta(null);
      setResponseBody(`Request blocked or failed (check CORS / network):\n${err.message}`);
      showToast('Request failed (CORS or network error)', 'error');
    }
    setLoading(false);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '15px' }}>
        <div className="form-group">
          <label>HTTP Method</label>
          <select className="form-control" value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="PATCH">PATCH</option>
            <option value="DELETE">DELETE</option>
          </select>
        </div>
        <div className="form-group">
          <label>Endpoint URL</label>
          <input
            type="url"
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            placeholder="https://api.example.com/v1/resource"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </div>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Request Headers (JSON)</label>
          <textarea
            rows="6"
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={headersJson}
            onChange={(e) => setHeadersJson(e.target.value)}
          />
        </div>
        {method !== 'GET' && method !== 'DELETE' && (
          <div className="form-group">
            <label>Request Body (JSON / Raw)</label>
            <textarea
              rows="6"
              className="form-control"
              style={{ fontFamily: 'monospace' }}
              value={bodyJson}
              onChange={(e) => setBodyJson(e.target.value)}
            />
          </div>
        )}
      </div>

      <button onClick={sendRequest} disabled={loading} className="btn btn-primary">
        <Send size={18} /> {loading ? 'Sending...' : 'Send Request'}
      </button>

      {(responseMeta || responseBody) && (
        <div style={{ marginTop: '25px' }}>
          {responseMeta && (
            <p style={{ marginBottom: '10px', color: 'var(--text-muted)' }}>
              Status:{' '}
              <strong style={{ color: responseMeta.ok ? '#10b981' : '#ef4444' }}>
                {responseMeta.status} {responseMeta.statusText}
              </strong>{' '}
              • Time: <strong>{responseMeta.timeMs} ms</strong>
            </p>
          )}
          <textarea
            rows="12"
            readOnly
            className="form-control"
            style={{ fontFamily: 'monospace', marginBottom: '12px' }}
            value={responseBody}
          />
          <button
            onClick={() => {
              navigator.clipboard?.writeText(responseBody);
              showToast('Response copied');
            }}
            className="btn btn-secondary"
          >
            <Copy size={18} /> Copy Response
          </button>
        </div>
      )}
    </div>
  );
}