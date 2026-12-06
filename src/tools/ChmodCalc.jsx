import React, { useState } from 'react';
import { Copy, Terminal } from 'lucide-react';

const ROLES = [
  { key: 'owner', label: 'Owner (User)' },
  { key: 'group', label: 'Group' },
  { key: 'public', label: 'Public (Others)' },
];

const BITS = [
  { key: 'r', label: 'Read (4)', val: 4, char: 'r' },
  { key: 'w', label: 'Write (2)', val: 2, char: 'w' },
  { key: 'x', label: 'Execute (1)', val: 1, char: 'x' },
];

export default function ChmodCalc({ showToast }) {
  const [perms, setPerms] = useState({
    owner: { r: true, w: true, x: true },
    group: { r: true, w: false, x: true },
    public: { r: true, w: false, x: true },
  });
  const [octalInput, setOctalInput] = useState('755');
  const [targetPath, setTargetPath] = useState('deploy.sh');

  const computeOctal = (state) =>
    ROLES.map(({ key }) =>
      BITS.reduce((sum, b) => sum + (state[key][b.key] ? b.val : 0), 0)
    ).join('');

  const computeSymbolic = (state) =>
    '-' +
    ROLES.map(({ key }) =>
      BITS.map((b) => (state[key][b.key] ? b.char : '-')).join('')
    ).join('');

  const toggleBit = (role, bit) => {
    const updated = {
      ...perms,
      [role]: { ...perms[role], [bit]: !perms[role][bit] },
    };
    setPerms(updated);
    setOctalInput(computeOctal(updated));
  };

  const handleOctalChange = (val) => {
    const cleaned = val.replace(/[^0-7]/g, '').slice(0, 3);
    setOctalInput(cleaned);
    if (cleaned.length === 3) {
      const next = {};
      ROLES.forEach((role, idx) => {
        const digit = parseInt(cleaned[idx], 10);
        next[role.key] = {
          r: Boolean(digit & 4),
          w: Boolean(digit & 2),
          x: Boolean(digit & 1),
        };
      });
      setPerms(next);
    }
  };

  const numericValue = computeOctal(perms);
  const symbolicValue = computeSymbolic(perms);
  const commandValue = `chmod ${numericValue} ${targetPath.trim() || 'file'}`;

  const copyText = (text, label) => {
    navigator.clipboard?.writeText(text);
    showToast(`Copied ${label}`);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '24px' }}>
        {ROLES.map((role) => (
          <div
            key={role.key}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '14px',
              padding: '18px',
            }}
          >
            <h3 style={{ fontSize: '1.05rem', marginBottom: '12px' }}>{role.label}</h3>
            {BITS.map((bit) => (
              <label
                key={bit.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  marginBottom: '10px',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={perms[role.key][bit.key]}
                  onChange={() => toggleBit(role.key, bit.key)}
                  style={{ width: '18px', height: '18px' }}
                />
                <span>{bit.label}</span>
              </label>
            ))}
          </div>
        ))}
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Octal Value (e.g. 755, 644)</label>
          <input
            type="text"
            className="form-control"
            style={{ fontFamily: 'monospace', fontSize: '1.1rem' }}
            value={octalInput}
            onChange={(e) => handleOctalChange(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Symbolic Notation</label>
          <input
            type="text"
            readOnly
            className="form-control"
            style={{ fontFamily: 'monospace', fontSize: '1.1rem' }}
            value={symbolicValue}
          />
        </div>
        <div className="form-group">
          <label>Target File / Directory</label>
          <input
            type="text"
            className="form-control"
            style={{ fontFamily: 'monospace' }}
            value={targetPath}
            onChange={(e) => setTargetPath(e.target.value)}
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={() => copyText(commandValue, commandValue)} className="btn btn-primary">
          <Terminal size={18} /> Copy: {commandValue}
        </button>
        <button onClick={() => copyText(symbolicValue, symbolicValue)} className="btn btn-secondary">
          <Copy size={18} /> Copy Symbolic ({symbolicValue})
        </button>
      </div>
    </div>
  );
}