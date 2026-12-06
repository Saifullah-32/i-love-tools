import React, { useState } from 'react';
import { Database, Sparkles, Copy } from 'lucide-react';

function parseObjectId(id) {
  const clean = id.trim();
  if (!/^[0-9a-fA-F]{24}$/.test(clean)) return null;

  const timestampHex = clean.slice(0, 8);
  const randomHex = clean.slice(8, 18);
  const counterHex = clean.slice(18, 24);

  const epochSec = parseInt(timestampHex, 16);
  const date = new Date(epochSec * 1000);
  const counterDec = parseInt(counterHex, 16);

  return {
    clean: clean.toLowerCase(),
    timestampHex,
    epochSec,
    isoString: date.toISOString(),
    localString: date.toLocaleString(),
    randomHex,
    counterHex,
    counterDec,
  };
}

function generateSampleObjectId() {
  const ts = Math.floor(Date.now() / 1000).toString(16).padStart(8, '0');
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const rest = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return ts + rest;
}

export default function MongoIdParser({ showToast }) {
  const [objectId, setObjectId] = useState('67527c80a9b3c14f2e819042');
  const parsed = parseObjectId(objectId);

  const handleGenerateSample = () => {
    const sample = generateSampleObjectId();
    setObjectId(sample);
    showToast('Generated fresh ObjectId');
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>MongoDB ObjectId (24-character Hex String)</label>
        <input
          type="text"
          maxLength={24}
          className="form-control"
          style={{ fontFamily: 'monospace', fontSize: '1.1rem' }}
          placeholder="e.g. 507f1f77bcf86cd799439011"
          value={objectId}
          onChange={(e) => setObjectId(e.target.value)}
        />
      </div>

      <div style={{ marginBottom: '24px' }}>
        <button onClick={handleGenerateSample} className="btn btn-secondary">
          <Sparkles size={18} /> Generate Sample ObjectId
        </button>
      </div>

      {parsed ? (
        <div className="responsive-grid">
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', marginBottom: '8px' }}>
              <Database size={16} /> <span>Creation Timestamp (UTC)</span>
            </div>
            <div style={{ fontFamily: 'monospace', fontSize: '1.05rem', fontWeight: 'bold', marginBottom: '6px' }}>
              {parsed.isoString}
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Local: {parsed.localString}
            </div>
          </div>

          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '18px' }}>
            <div style={{ color: 'var(--text-muted)', marginBottom: '8px' }}>Unix Epoch Seconds</div>
            <div style={{ fontFamily: 'monospace', fontSize: '1.05rem', fontWeight: 'bold', marginBottom: '6px' }}>
              {parsed.epochSec}
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontFamily: 'monospace' }}>
              Hex Bytes [0..3]: 0x{parsed.timestampHex}
            </div>
          </div>

          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '18px' }}>
            <div style={{ color: 'var(--text-muted)', marginBottom: '8px' }}>Random Machine / Process ID</div>
            <div style={{ fontFamily: 'monospace', fontSize: '1.05rem', fontWeight: 'bold', marginBottom: '6px' }}>
              0x{parsed.randomHex}
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              5-Byte Unique Node Value
            </div>
          </div>

          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '18px' }}>
            <div style={{ color: 'var(--text-muted)', marginBottom: '8px' }}>Incrementing Counter</div>
            <div style={{ fontFamily: 'monospace', fontSize: '1.05rem', fontWeight: 'bold', marginBottom: '6px' }}>
              {parsed.counterDec.toLocaleString()}
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontFamily: 'monospace' }}>
              Hex Bytes [9..11]: 0x{parsed.counterHex}
            </div>
          </div>
        </div>
      ) : (
        <p style={{ color: '#ef4444' }}>Enter a valid 24-character hexadecimal ObjectId.</p>
      )}

      {parsed && (
        <div style={{ marginTop: '20px' }}>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(parsed.isoString);
              showToast('ISO timestamp copied');
            }}
            className="btn btn-primary"
          >
            <Copy size={18} /> Copy ISO Timestamp
          </button>
        </div>
      )}
    </div>
  );
}