import React, { useState, useEffect, useCallback } from 'react';
import { Activity, RotateCcw, Copy } from 'lucide-react';

export default function BpmTapper({ showToast }) {
  const [taps, setTaps] = useState([]);
  const [bpm, setBpm] = useState(0);
  const [lastIntervalMs, setLastIntervalMs] = useState(0);

  const registerTap = useCallback(() => {
    const now = performance.now();
    setTaps((prev) => {
      // Reset sequence if pause exceeds 3 seconds
      const recent = prev.length > 0 && now - prev[prev.length - 1] > 3000 ? [] : prev;
      const updated = [...recent, now].slice(-16);

      if (updated.length >= 2) {
        const intervals = [];
        for (let i = 1; i < updated.length; i++) {
          intervals.push(updated[i] - updated[i - 1]);
        }
        const avgMs = intervals.reduce((sum, val) => sum + val, 0) / intervals.length;
        setLastIntervalMs(Math.round(intervals[intervals.length - 1]));
        setBpm(Math.round(60000 / avgMs));
      } else {
        setLastIntervalMs(0);
      }

      return updated;
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        registerTap();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [registerTap]);

  const resetCounter = () => {
    setTaps([]);
    setBpm(0);
    setLastIntervalMs(0);
    showToast('BPM counter reset');
  };

  return (
    <div style={{ width: '100%', textAlign: 'center' }}>
      <div
        style={{
          padding: '36px 20px',
          borderRadius: '18px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          marginBottom: '22px',
        }}
      >
        <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '6px' }}>Detected Tempo</div>
        <div style={{ fontSize: '4rem', fontWeight: '800', fontFamily: 'monospace', lineHeight: 1.1 }}>
          {bpm || '--'} <span style={{ fontSize: '1.3rem', color: 'var(--text-muted)' }}>BPM</span>
        </div>
        <p style={{ margin: '12px 0 0 0', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
          Taps recorded: <strong>{taps.length}</strong> • Last beat interval: <strong>{lastIntervalMs ? `${lastIntervalMs} ms` : '--'}</strong>
        </p>
      </div>

      <button
        onClick={registerTap}
        className="btn btn-primary"
        style={{
          width: '100%',
          maxWidth: '420px',
          padding: '24px',
          fontSize: '1.25rem',
          justifyContent: 'center',
          marginBottom: '18px',
        }}
      >
        <Activity size={24} /> Tap Beat (or Press Spacebar)
      </button>

      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <button onClick={resetCounter} className="btn btn-secondary">
          <RotateCcw size={18} /> Reset
        </button>
        {bpm > 0 && (
          <button
            onClick={() => {
              navigator.clipboard?.writeText(`${bpm} BPM`);
              showToast(`Copied ${bpm} BPM`);
            }}
            className="btn btn-secondary"
          >
            <Copy size={18} /> Copy BPM
          </button>
        )}
      </div>
    </div>
  );
}