import React, { useState, useEffect, useRef } from 'react';
import { QrCode, Download } from 'lucide-react';

// Version 1..10 Error Correction Level L specification: [totalCodewords, dataCodewords, ecPerBlock, numBlocksGroup1, dataPerBlockG1, numBlocksGroup2, dataPerBlockG2]
const QR_VERSIONS_L = [
  null,
  [26, 19, 7, 1, 19, 0, 0],
  [44, 34, 10, 1, 34, 0, 0],
  [70, 55, 15, 1, 55, 0, 0],
  [100, 80, 20, 1, 80, 0, 0],
  [134, 108, 26, 1, 108, 0, 0],
  [172, 136, 18, 2, 68, 0, 0],
  [196, 156, 20, 2, 78, 0, 0],
  [242, 194, 24, 2, 97, 0, 0],
  [292, 232, 30, 2, 116, 0, 0],
  [346, 274, 18, 2, 68, 2, 69],
];

const ALIGNMENT_CENTERS = [
  null,
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
];

// Precomputed 15-bit format info for ECC L (01) and masks 0..7
const FORMAT_BITS_L = [0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976];
const VERSION_BITS = { 7: 0x07c94, 8: 0x085bc, 9: 0x09a99, 10: 0x0a4d3 };

function gfMultiply(a, b) {
  let res = 0;
  let x = a;
  let y = b;
  while (y > 0) {
    if (y & 1) res ^= x;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
    y >>= 1;
  }
  return res;
}

function getGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    let root = 1;
    for (let k = 0; k < i; k++) root = gfMultiply(root, 2);
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMultiply(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function computeReedSolomon(data, ecCount) {
  const gen = getGeneratorPoly(ecCount);
  const rem = new Array(ecCount).fill(0);
  for (const byte of data) {
    const factor = byte ^ rem[0];
    rem.shift();
    rem.push(0);
    for (let i = 0; i < ecCount; i++) {
      rem[i] ^= gfMultiply(gen[i + 1], factor);
    }
  }
  return rem;
}

function buildQrMatrix(text) {
  const bytes = new TextEncoder().encode(text);
  let version = 0;
  for (let v = 1; v <= 10; v++) {
    const capacity = QR_VERSIONS_L[v][1] - (v <= 9 ? 2 : 3);
    if (bytes.length <= capacity) {
      version = v;
      break;
    }
  }
  if (!version) throw new Error('Text exceeds 271 bytes maximum for QR v10');

  const [, totalDataCw, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] = QR_VERSIONS_L[version];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);
  pushBits(0, Math.min(4, totalDataCw * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCodewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i + b];
    dataCodewords.push(byte);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataCodewords.length < totalDataCw) {
    dataCodewords.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  const blocks = [];
  let offset = 0;
  for (let i = 0; i < g1Blocks; i++) {
    blocks.push(dataCodewords.slice(offset, offset + g1Data));
    offset += g1Data;
  }
  for (let i = 0; i < g2Blocks; i++) {
    blocks.push(dataCodewords.slice(offset, offset + g2Data));
    offset += g2Data;
  }

  const ecBlocks = blocks.map((blk) => computeReedSolomon(blk, ecPerBlock));
  const interleaved = [];
  const maxDataLen = Math.max(...blocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of blocks) {
      if (i < blk.length) interleaved.push(blk[i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const ec of ecBlocks) interleaved.push(ec[i]);
  }

  const finalBits = [];
  for (const cw of interleaved) {
    for (let b = 7; b >= 0; b--) finalBits.push((cw >> b) & 1);
  }

  const size = version * 4 + 17;
  const modules = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunction = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      modules[r][c] = val ? 1 : 0;
      isFunction[r][c] = 1;
    }
  };

  const drawFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const dark =
          dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunc(top + dr, left + dc, dark);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  const centers = ALIGNMENT_CENTERS[version];
  for (const r of centers) {
    for (const c of centers) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          setFunc(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
  }

  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Reserve format & version areas
  for (let i = 0; i <= 8; i++) {
    setFunc(8, i, 0);
    setFunc(i, 8, 0);
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, 0);
    setFunc(size - 1 - i, 8, 0);
  }
  setFunc(size - 8, 8, 1);

  if (version >= 7) {
    const vBits = VERSION_BITS[version];
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >> i) & 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  // Zigzag placement
  let bitIdx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (!isFunction[r][c]) {
          modules[r][c] = bitIdx < finalBits.length ? finalBits[bitIdx++] : 0;
        }
      }
    }
    upward = !upward;
  }

  // Apply Mask 0 ((r + c) % 2 === 0) and write format bits
  const maskId = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!isFunction[r][c] && (r + c) % 2 === 0) {
        modules[r][c] ^= 1;
      }
    }
  }

  const fmt = FORMAT_BITS_L[maskId];
  for (let i = 0; i <= 5; i++) setFunc(8, i, (fmt >> i) & 1);
  setFunc(8, 7, (fmt >> 6) & 1);
  setFunc(8, 8, (fmt >> 7) & 1);
  setFunc(7, 8, (fmt >> 8) & 1);
  for (let i = 9; i < 15; i++) setFunc(14 - i, 8, (fmt >> i) & 1);

  for (let i = 0; i < 8; i++) setFunc(size - 1 - i, 8, (fmt >> i) & 1);
  for (let i = 8; i < 15; i++) setFunc(8, size - 15 + i, (fmt >> i) & 1);
  setFunc(size - 8, 8, 1);

  return modules;
}

export default function QrCodeGen({ showToast }) {
  const [payload, setPayload] = useState('https://ilovetools.dev');
  const [fgColor, setFgColor] = useState('#0f172a');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [pixelSize, setPixelSize] = useState(320);
  const [errorMsg, setErrorMsg] = useState('');
  const [downloadUrl, setDownloadUrl] = useState(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const content = payload.trim() || 'https://ilovetools.dev';
    try {
      const matrix = buildQrMatrix(content);
      setErrorMsg('');
      const canvas = canvasRef.current;
      if (!canvas) return;

      const count = matrix.length;
      const quietZone = 4;
      const totalModules = count + quietZone * 2;
      const dim = Number(pixelSize) || 320;
      canvas.width = dim;
      canvas.height = dim;

      const ctx = canvas.getContext('2d');
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, dim, dim);

      const cell = dim / totalModules;
      ctx.fillStyle = fgColor;
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (matrix[r][c]) {
            ctx.fillRect(
              Math.floor((c + quietZone) * cell),
              Math.floor((r + quietZone) * cell),
              Math.ceil(cell),
              Math.ceil(cell)
            );
          }
        }
      }

      setDownloadUrl(canvas.toDataURL('image/png'));
    } catch (err) {
      setErrorMsg(err.message || 'Input text too long for QR code');
    }
  }, [payload, fgColor, bgColor, pixelSize]);

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>URL, Plain Text, or Wi-Fi String (Max ~270 characters)</label>
        <input
          type="text"
          className="form-control"
          value={payload}
          onChange={(e) => setPayload(e.target.value)}
          placeholder="https://example.com or WIFI:T:WPA;S:MyWifi;P:Secret123;;"
        />
      </div>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '18px' }}>
        <button
          onClick={() => {
            setPayload('WIFI:T:WPA;S:HomeNetwork;P:MyPassword123;;');
            showToast('Loaded Wi-Fi QR template');
          }}
          className="btn btn-secondary"
        >
          <QrCode size={16} /> Wi-Fi Template
        </button>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '22px' }}>
        <div className="form-group">
          <label>Foreground Color</label>
          <input
            type="color"
            className="form-control"
            style={{ height: '48px', padding: '6px' }}
            value={fgColor}
            onChange={(e) => setFgColor(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Background Color</label>
          <input
            type="color"
            className="form-control"
            style={{ height: '48px', padding: '6px' }}
            value={bgColor}
            onChange={(e) => setBgColor(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Export Resolution</label>
          <select className="form-control" value={pixelSize} onChange={(e) => setPixelSize(Number(e.target.value))}>
            <option value={256}>256 × 256 px</option>
            <option value={320}>320 × 320 px</option>
            <option value={512}>512 × 512 px</option>
            <option value={1024}>1024 × 1024 px (Print HD)</option>
          </select>
        </div>
      </div>

      {errorMsg ? (
        <p style={{ color: '#ef4444' }}>{errorMsg}</p>
      ) : (
        <div style={{ textAlign: 'center', marginTop: '10px' }}>
          <div
            style={{
              display: 'inline-block',
              padding: '16px',
              borderRadius: '18px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              marginBottom: '18px',
            }}
          >
            <canvas ref={canvasRef} style={{ maxWidth: '280px', height: 'auto', display: 'block', borderRadius: '8px' }} />
          </div>
          <br />
          {downloadUrl && (
            <a
              href={downloadUrl}
              download="qrcode.png"
              onClick={() => showToast('Downloading QR code PNG')}
              className="btn btn-primary"
            >
              <Download size={18} /> Download QR Code PNG
            </a>
          )}
        </div>
      )}
    </div>
  );
}