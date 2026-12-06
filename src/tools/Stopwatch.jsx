import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Flag, Copy } from 'lucide-react';

function formatDuration(ms) {
  const totalMs = Math.max(0, Math.floor(ms));
  const hours = Math.floor(totalMs / 3600000);
  const minutes = Math.floor((totalMs % 3600000) / 60000);
  const seconds = Math.floor((totalMs % 60000) / 1000);
  const centiseconds = Math.floor((totalMs % 1000) / 10);

  const prefix = hours > 0 ? `${String(hours).padStart(2, '0')}:` : '';
  return `${prefix}${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
}

export default function Stopwatch({ showToast }) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState([]);

  const startTimeRef = useRef(0);
  const accumulatedRef = useRef(0);
  const rafRef = useRef(null);

  useEffect(() => {
    if (!running) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    startTimeRef.current = performance.now();
    const tick = (now) => {
      setElapsedMs(accumulatedRef.current + (now - startTimeRef.current));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [running]);

  const toggleRun = () => {
    if (running) {
      accumulatedRef.current += performance.now() - startTimeRef.current;
      setElapsedMs(accumulatedRef.current);
      setRunning(false);
    } else {
      setRunning(true);
    }
  };

  const recordLap = () => {
    if (elapsedMs === 0) return;
    const prevTotal = laps.length > 0 ? laps[0].totalMs : 0;
    const splitMs = elapsedMs - prevTotal;
    setLaps((prev) => [
      {
        lapNumber: prev.length + 1,
        splitMs,
        totalMs: elapsedMs,
      },
      ...prev,
    ]);
  };

  const resetAll = () => {
    setRunning(false);
    accumulatedRef.current = 0;
    setElapsedMs(0);
    setLaps([]);
    showToast('Stopwatch reset');
  };

  const copyLaps = () => {
    const lines = laps
      .slice()
      .reverse()
      .map((l) => `Lap ${l.lapNumber}: Split ${formatDuration(l.splitMs)} | Total ${formatDuration(l.totalMs)}`);
    navigator.clipboard?.writeText(lines.join('\n'));
    showToast('Lap times copied');
  };

  const splitValues = laps.map((l) => l.splitMs);
  const fastestSplit = splitValues.length > 1 ? Math.min(...splitValues) : null;
  const slowestSplit = splitValues.length > 1 ? Math.max(...splitValues) : null;

  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          padding: '38px 20px',
          borderRadius: '18px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          textAlign: 'center',
          marginBottom: '22px',
        }}
      >
        <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Elapsed Time</div>
        <div style={{ fontSize: '3.8rem', fontWeight: '800', fontFamily: 'monospace', letterSpacing: '0.02em' }}>
          {formatDuration(elapsedMs)}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '24px' }}>
        <button onClick={toggleRun} className="btn btn-primary" style={{ minWidth: '140px', justifyContent: 'center' }}>
          {running ? <><Pause size={18} /> Pause</> : <><Play size={18} /> {elapsedMs > 0 ? 'Resume' : 'Start'}</>}
        </button>

        <button onClick={recordLap} disabled={!running && elapsedMs === 0} className="btn btn-secondary">
          <Flag size={18} /> Lap
        </button>

        <button onClick={resetAll} disabled={elapsedMs === 0 && laps.length === 0} className="btn btn-secondary">
          <RotateCcw size={18} /> Reset
        </button>

        {laps.length > 0 && (
          <button onClick={copyLaps} className="btn btn-secondary">
            <Copy size={18} /> Copy Laps
          </button>
        )}
      </div>

      {laps.length > 0 && (
        <div style={{ border: '1px solid var(--border)', borderRadius: '14px', overflow: 'hidden' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              padding: '12px 16px',
              background: 'var(--bg-card)',
              borderBottom: '1px solid var(--border)',
              fontWeight: '700',
              fontSize: '0.88rem',
              color: 'var(--text-muted)',
            }}
          >
            <span>Lap</span>
            <span>Split Time</span>
            <span style={{ textAlign: 'right' }}>Overall Time</span>
          </div>

          {laps.map((lap) => {
            const isFastest = fastestSplit !== null && lap.splitMs === fastestSplit;
            const isSlowest = slowestSplit !== null && lap.splitMs === slowestSplit;
            const badgeColor = isFastest ? '#10b981' : isSlowest ? '#ef4444' : 'inherit';

            return (
              <div
                key={lap.lapNumber}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr',
                  padding: '12px 16px',
                  borderBottom: '1px solid var(--border)',
                  fontFamily: 'monospace',
                  fontSize: '0.95rem',
                  color: badgeColor,
                }}
              >
                <span>
                  Lap {lap.lapNumber} {isFastest ? '(Best)' : isSlowest ? '(Slowest)' : ''}
                </span>
                <span>{formatDuration(lap.splitMs)}</span>
                <span style={{ textAlign: 'right' }}>{formatDuration(lap.totalMs)}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}