import React, { useState } from 'react';
import { KeyRound, Copy } from 'lucide-react';

function decodeBase64Url(segment) {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfOTg3NjU0IiwibmFtZSI6IlNhaWZ1bGxhaCBBYmlkIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzMzNDY0ODAwLCJleHAiOjE5MjQ5OTIwMDB9.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';

export default function JwtDecoder({ showToast }) {
  const [token, setToken] = useState(SAMPLE_JWT);

  const decoded = (() => {
    const parts = token.trim().split('.');
    if (parts.length < 2) return { error: 'JWT must contain at least Header and Payload segments separated by dots.' };
    try {
      const headerObj = JSON.parse(decodeBase64Url(parts[0]));
      const payloadObj = JSON.parse(decodeBase64Url(parts[1]));
      return {
        header: JSON.stringify(headerObj, null, 2),
        payload: JSON.stringify(payloadObj, null, 2),
        payloadObj,
        signature: parts[2] || '(Unsigned)',
        error: null,
      };
    } catch {
      return { error: 'Could not decode Base64URL JSON segments.' };
    }
  })();

  const expTimestamp = decoded.payloadObj?.exp ? Number(decoded.payloadObj.exp) * 1000 : null;
  const iatTimestamp = decoded.payloadObj?.iat ? Number(decoded.payloadObj.iat) * 1000 : null;
  const isExpired = expTimestamp ? Date.now() > expTimestamp : false;

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Paste Encoded JWT Token</label>
        <textarea
          rows="4"
          className="form-control"
          style={{ fontFamily: 'monospace' }}
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
      </div>

      {decoded.error ? (
        <p style={{ color: '#ef4444' }}>{decoded.error}</p>
      ) : (
        <>
          {(expTimestamp || iatTimestamp) && (
            <div
              style={{
                display: 'flex',
                gap: '16px',
                flexWrap: 'wrap',
                alignItems: 'center',
                padding: '12px 16px',
                borderRadius: '12px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                marginBottom: '20px',
              }}
            >
              <KeyRound size={18} />
              {iatTimestamp && (
                <span>
                  Issued: <strong>{new Date(iatTimestamp).toLocaleString()}</strong>
                </span>
              )}
              {expTimestamp && (
                <span>
                  Expires: <strong>{new Date(expTimestamp).toLocaleString()}</strong>{' '}
                  <span
                    style={{
                      marginLeft: '8px',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      fontSize: '0.8rem',
                      fontWeight: 'bold',
                      background: isExpired ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.15)',
                      color: isExpired ? '#ef4444' : '#10b981',
                    }}
                  >
                    {isExpired ? 'EXPIRED' : 'ACTIVE'}
                  </span>
                </span>
              )}
            </div>
          )}

          <div className="responsive-grid" style={{ marginBottom: '20px' }}>
            <div className="form-group">
              <label>Header (Algorithm & Token Type)</label>
              <textarea
                rows="10"
                readOnly
                className="form-control"
                style={{ fontFamily: 'monospace' }}
                value={decoded.header}
              />
            </div>
            <div className="form-group">
              <label>Payload (Claims Data)</label>
              <textarea
                rows="10"
                readOnly
                className="form-control"
                style={{ fontFamily: 'monospace' }}
                value={decoded.payload}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(decoded.payload);
                showToast('Decoded payload copied');
              }}
              className="btn btn-primary"
            >
              <Copy size={18} /> Copy Payload JSON
            </button>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(decoded.header);
                showToast('Decoded header copied');
              }}
              className="btn btn-secondary"
            >
              <Copy size={18} /> Copy Header JSON
            </button>
          </div>
        </>
      )}
    </div>
  );
}