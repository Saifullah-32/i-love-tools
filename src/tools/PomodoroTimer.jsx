import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Coffee, CheckCircle2 } from 'lucide-react';

function playCompletionChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.14, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.16);
      osc.stop(ctx.currentTime + idx * 0.16 + 0.46);
    });
  } catch {
    // Ignore autoplay audio restrictions if not interacted
  }
}

export default function PomodoroTimer({ showToast }) {
  const [durations, setDurations] = useState({ focus: 25, short: 5, long: 15 });
  const [mode, setMode] = useState('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [completedPomodoros, setCompletedPomodoros] = useState(0);

  const endTimeRef = useRef(0);

  const switchMode = (nextMode, customDurations = durations) => {
    setRunning(false);
    setMode(nextMode);
    setSecondsLeft(Math.max(1, Number(customDurations[nextMode]) || 25) * 60);
  };

  useEffect(() => {
    if (!running) return;
    endTimeRef.current = Date.now() + secondsLeft * 1000;

    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);

      if (remaining === 0) {
        setRunning(false);
        playCompletionChime();
        if (mode === 'focus') {
          setCompletedPomodoros((c) => c + 1);
          showToast('Focus session complete! Time for a break.');
        } else {
          showToast('Break complete! Ready for the next focus block.');
        }
      }
    }, 250);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode]);

  const handleDurationChange = (key, val) => {
    const mins = Math.max(1, Math.min(120, Number(val) || 1));
    const updated = { ...durations, [key]: mins };
    setDurations(updated);
    if (!running && mode === key) {
      setSecondsLeft(mins * 60);
    }
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const totalModeSeconds = (durations[mode] || 25) * 60;
  const progressPct = Math.min(100, Math.max(0, ((totalModeSeconds - secondsLeft) / totalModeSeconds) * 100));

  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '20px' }}>
        <button
          onClick={() => switchMode('focus')}
          className={mode === 'focus' ? 'btn btn-primary' : 'btn btn-secondary'}
        >
          Focus ({durations.focus}m)
        </button>
        <button
          onClick={() => switchMode('short')}
          className={mode === 'short' ? 'btn btn-primary' : 'btn btn-secondary'}
        >
          <Coffee size={16} /> Short Break ({durations.short}m)
        </button>
        <button
          onClick={() => switchMode('long')}
          className={mode === 'long' ? 'btn btn-primary' : 'btn btn-secondary'}
        >
          Long Break ({durations.long}m)
        </button>
      </div>

      <div
        style={{
          padding: '38px 20px',
          borderRadius: '18px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          textAlign: 'center',
          marginBottom: '22px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
          {mode === 'focus' ? 'Deep Focus Session' : mode === 'short' ? 'Short Recovery Break' : 'Long Recovery Break'}
        </div>
        <div style={{ fontSize: '4.2rem', fontWeight: '800', fontFamily: 'monospace', lineHeight: 1.1 }}>
          {formatted}
        </div>
        <div style={{ marginTop: '14px', color: 'var(--text-muted)', fontSize: '0.92rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <CheckCircle2 size={16} color="#10b981" /> Completed Focus Cycles: <strong>{completedPomodoros}</strong>
        </div>

        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            height: '5px',
            width: `${progressPct}%`,
            background: '#4f46e5',
            transition: 'width 0.3s ease',
          }}
        />
      </div>

      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '26px' }}>
        <button
          onClick={() => setRunning((r) => !r)}
          className="btn btn-primary"
          style={{ minWidth: '150px', justifyContent: 'center' }}
        >
          {running ? <><Pause size={18} /> Pause</> : <><Play size={18} /> Start Timer</>}
        </button>
        <button
          onClick={() => {
            switchMode(mode);
            showToast('Timer reset');
          }}
          className="btn btn-secondary"
        >
          <RotateCcw size={18} /> Reset
        </button>
      </div>

      <div className="responsive-grid">
        <div className="form-group">
          <label>Focus Length (Minutes)</label>
          <input
            type="number"
            min="1"
            max="120"
            className="form-control"
            value={durations.focus}
            onChange={(e) => handleDurationChange('focus', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Short Break (Minutes)</label>
          <input
            type="number"
            min="1"
            max="60"
            className="form-control"
            value={durations.short}
            onChange={(e) => handleDurationChange('short', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Long Break (Minutes)</label>
          <input
            type="number"
            min="1"
            max="60"
            className="form-control"
            value={durations.long}
            onChange={(e) => handleDurationChange('long', e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}