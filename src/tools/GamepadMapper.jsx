import React, { useState, useRef } from 'react';
import { Gamepad2, Trash2, Download, Copy } from 'lucide-react';

const CONTROLLER_BUTTONS = [
  'L-Stick', 'R-Stick', 'A', 'B', 'X', 'Y',
  'LB', 'RB', 'LT', 'RT', 'D-Up', 'D-Down', 'D-Left', 'D-Right', 'Start',
];

export default function GamepadMapper({ showToast }) {
  const [bgImageUrl, setBgImageUrl] = useState(null);
  const [selectedControl, setSelectedControl] = useState('A');
  const [pins, setPins] = useState([
    { id: 1, label: 'L-Stick', xPct: 18, yPct: 72 },
    { id: 2, label: 'R-Stick', xPct: 76, yPct: 68 },
    { id: 3, label: 'RT', xPct: 86, yPct: 44 },
    { id: 4, label: 'A', xPct: 91, yPct: 76 },
  ]);
  const stageRef = useRef(null);

  const handleScreenshotUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (bgImageUrl) URL.revokeObjectURL(bgImageUrl);
    setBgImageUrl(URL.createObjectURL(file));
    showToast('Game HUD screenshot loaded — click anywhere on it to place buttons');
  };

  const handleStageClick = (e) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const xPct = Math.max(3, Math.min(97, Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10));
    const yPct = Math.max(4, Math.min(96, Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10));

    setPins((prev) => [
      ...prev.filter((p) => p.label !== selectedControl),
      { id: Date.now(), label: selectedControl, xPct, yPct },
    ]);
  };

  const removePin = (e, id) => {
    e.stopPropagation();
    setPins((prev) => prev.filter((p) => p.id !== id));
  };

  const exportAnnotatedPng = () => {
    const canvas = document.createElement('canvas');
    const w = 1280;
    const h = 720;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    const drawPinsAndSave = () => {
      pins.forEach((pin) => {
        const cx = (pin.xPct / 100) * w;
        const cy = (pin.yPct / 100) * h;
        const radius = pin.label.includes('Stick') ? 44 : 30;

        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(79, 70, 229, 0.78)';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pin.label, cx, cy);
      });

      const link = document.createElement('a');
      link.download = 'gamepad-hud-map.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      showToast('Exported annotated HUD layout PNG');
    };

    if (bgImageUrl) {
      const img = new Image();
      img.onload = () => {
        canvas.width = img.naturalWidth || w;
        canvas.height = img.naturalHeight || h;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        drawPinsAndSave();
      };
      img.src = bgImageUrl;
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, w - 48, h - 48);
      drawPinsAndSave();
    }
  };

  const copyJsonConfig = () => {
    const profile = {
      profileName: 'OTG Controller Touch Map',
      mappings: pins.map(({ label, xPct, yPct }) => ({
        button: label,
        xPercent: xPct,
        yPercent: yPct,
      })),
    };
    navigator.clipboard?.writeText(JSON.stringify(profile, null, 2));
    showToast('Controller mapping JSON copied');
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '18px' }}>
        <div className="form-group">
          <label>Upload Game HUD Screenshot (Optional)</label>
          <input type="file" accept="image/*" onChange={handleScreenshotUpload} className="file-input" />
        </div>

        <div className="form-group">
          <label>Active Controller Button to Place</label>
          <select
            className="form-control"
            value={selectedControl}
            onChange={(e) => setSelectedControl(e.target.value)}
          >
            {CONTROLLER_BUTTONS.map((btn) => (
              <option key={btn} value={btn}>
                {btn}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '12px' }}>
        <Gamepad2 size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
        Click anywhere on the screen below to place <strong>{selectedControl}</strong>. Click a placed badge to remove it.
      </p>

      <div
        ref={stageRef}
        onClick={handleStageClick}
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          borderRadius: '16px',
          overflow: 'hidden',
          background: bgImageUrl ? '#000' : 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
          border: '2px solid var(--border)',
          cursor: 'crosshair',
          marginBottom: '20px',
          userSelect: 'none',
        }}
      >
        {bgImageUrl ? (
          <img
            src={bgImageUrl}
            alt="Game HUD"
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />
        ) : (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#64748b',
              fontSize: '1rem',
              pointerEvents: 'none',
            }}
          >
            16:9 Mobile Landscape Screen Canvas (Upload a screenshot or click to map zones)
          </div>
        )}

        {pins.map((pin) => {
          const isStick = pin.label.includes('Stick');
          return (
            <div
              key={pin.id}
              onClick={(e) => removePin(e, pin.id)}
              title="Click to remove mapping"
              style={{
                position: 'absolute',
                left: `${pin.xPct}%`,
                top: `${pin.yPct}%`,
                transform: 'translate(-50%, -50%)',
                width: isStick ? '64px' : '44px',
                height: isStick ? '64px' : '44px',
                borderRadius: '50%',
                background: 'rgba(79, 70, 229, 0.85)',
                border: '2px solid #ffffff',
                color: '#ffffff',
                fontWeight: '800',
                fontSize: isStick ? '0.78rem' : '0.85rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 14px rgba(0,0,0,0.45)',
                cursor: 'pointer',
              }}
            >
              {pin.label}
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={exportAnnotatedPng} className="btn btn-primary">
          <Download size={18} /> Export Layout PNG
        </button>
        <button onClick={copyJsonConfig} className="btn btn-secondary">
          <Copy size={18} /> Copy JSON Keymap
        </button>
        <button
          onClick={() => {
            setPins([]);
            showToast('Cleared all mapped buttons');
          }}
          className="btn btn-secondary"
        >
          <Trash2 size={18} /> Clear All
        </button>
      </div>
    </div>
  );
}