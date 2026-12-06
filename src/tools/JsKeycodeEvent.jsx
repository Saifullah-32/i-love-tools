import React, { useState, useEffect } from 'react';
import { Keyboard, Copy } from 'lucide-react';

const LOCATION_NAMES = {
  0: '0 (Standard)',
  1: '1 (Left)',
  2: '2 (Right)',
  3: '3 (Numpad)',
};

export default function JsKeycodeEvent({ showToast }) {
  const [eventInfo, setEventInfo] = useState(null);
  const [preventDefault, setPreventDefault] = useState(true);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (preventDefault && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
      }
      setEventInfo({
        key: e.key === ' ' ? '(Space)' : e.key,
        rawKey: e.key,
        code: e.code,
        keyCode: e.keyCode || e.which,
        location: LOCATION_NAMES[e.location] || String(e.location),
        ctrlKey: e.ctrlKey,
        shiftKey: e.shiftKey,
        altKey: e.altKey,
        metaKey: e.metaKey,
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [preventDefault]);

  const copyVal = (val, label) => {
    navigator.clipboard?.writeText(String(val));
    showToast(`Copied ${label}: ${val}`);
  };

  return (
    <div style={{ width: '100%' }}>
      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
          <input type="checkbox" checked={preventDefault} onChange={(e) => setPreventDefault(e.target.checked)} />
          <span>Prevent default browser shortcuts (Tab, Space, Arrows, F-keys) while inspecting</span>
        </label>
      </div>

      {!eventInfo ? (
        <div
          style={{
            padding: '64px 20px',
            borderRadius: '18px',
            border: '2px dashed var(--border)',
            textAlign: 'center',
            color: 'var(--text-muted)',
          }}
        >
          <Keyboard size={42} style={{ marginBottom: '12px', opacity: 0.75 }} />
          <h3 style={{ margin: '0 0 8px 0', color: 'var(--text-main)' }}>Press any key on your keyboard</h3>
          <p style={{ margin: 0 }}>Real-time JavaScript KeyboardEvent properties will appear here.</p>
        </div>
      ) : (
        <>
          <div
            style={{
              padding: '36px 20px',
              borderRadius: '18px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              textAlign: 'center',
              marginBottom: '24px',
            }}
          >
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '6px' }}>event.keyCode</div>
            <div style={{ fontSize: '3.5rem', fontWeight: '800', fontFamily: 'monospace', lineHeight: 1.1 }}>
              {eventInfo.keyCode}
            </div>
          </div>

          <div className="responsive-grid" style={{ marginBottom: '20px' }}>
            {[
              { label: 'event.key', value: eventInfo.key, copy: eventInfo.rawKey },
              { label: 'event.code', value: eventInfo.code, copy: eventInfo.code },
              { label: 'event.which / keyCode', value: eventInfo.keyCode, copy: eventInfo.keyCode },
              { label: 'event.location', value: eventInfo.location, copy: eventInfo.location },
            ].map((card) => (
              <div
                key={card.label}
                onClick={() => copyVal(card.copy, card.label)}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: '14px',
                  padding: '18px',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '8px' }}>
                  <span>{card.label}</span>
                  <Copy size={14} />
                </div>
                <div style={{ fontFamily: 'monospace', fontSize: '1.2rem', fontWeight: '700' }}>{card.value}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {[
              { name: 'Ctrl', active: eventInfo.ctrlKey },
              { name: 'Shift', active: eventInfo.shiftKey },
              { name: 'Alt / Option', active: eventInfo.altKey },
              { name: 'Meta / Win / Cmd', active: eventInfo.metaKey },
            ].map((mod) => (
              <span
                key={mod.name}
                style={{
                  padding: '6px 14px',
                  borderRadius: '999px',
                  fontSize: '0.88rem',
                  fontWeight: '600',
                  border: '1px solid var(--border)',
                  background: mod.active ? '#4f46e5' : 'var(--bg-card)',
                  color: mod.active ? '#ffffff' : 'var(--text-muted)',
                }}
              >
                {mod.name}: {mod.active ? 'ON' : 'OFF'}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}