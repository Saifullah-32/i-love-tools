import React, { useState, useMemo } from 'react';
import { GraduationCap, Copy } from 'lucide-react';

export default function CgpaForecaster({ showToast }) {
  const [scale, setScale] = useState(4.0);
  const [currentCgpa, setCurrentCgpa] = useState(3.48);
  const [completedCredits, setCompletedCredits] = useState(51);
  const [totalDegreeCredits, setTotalDegreeCredits] = useState(136);
  const [targetCgpa, setTargetCgpa] = useState(3.65);

  const forecast = useMemo(() => {
    const maxScale = Number(scale) || 4.0;
    const curr = Math.max(0, Math.min(maxScale, Number(currentCgpa) || 0));
    const done = Math.max(0, Number(completedCredits) || 0);
    const total = Math.max(done + 1, Number(totalDegreeCredits) || 136);
    const target = Math.max(0, Math.min(maxScale, Number(targetCgpa) || 0));

    const remaining = total - done;
    const currentPoints = curr * done;
    const targetPoints = target * total;
    const neededPoints = targetPoints - currentPoints;
    const requiredAvgGpa = neededPoints / remaining;

    const maxPossibleCgpa = (currentPoints + maxScale * remaining) / total;
    const minPossibleCgpa = currentPoints / total;

    return {
      remaining,
      requiredAvgGpa,
      maxPossibleCgpa,
      minPossibleCgpa,
      isAchievable: requiredAvgGpa <= maxScale,
      alreadyMet: requiredAvgGpa <= 0,
      maxScale,
    };
  }, [scale, currentCgpa, completedCredits, totalDegreeCredits, targetCgpa]);

  const summaryText = `Current CGPA: ${Number(currentCgpa).toFixed(2)} (${completedCredits} cr) | Target: ${Number(targetCgpa).toFixed(2)} (${totalDegreeCredits} cr) -> Required GPA over remaining ${forecast.remaining} credits: ${Math.max(0, forecast.requiredAvgGpa).toFixed(2)} / ${forecast.maxScale.toFixed(1)}`;

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Grading Scale</label>
          <select className="form-control" value={scale} onChange={(e) => setScale(Number(e.target.value))}>
            <option value={4.0}>4.0 Scale (Standard)</option>
            <option value={5.0}>5.0 Scale</option>
            <option value={10.0}>10.0 Scale</option>
          </select>
        </div>

        <div className="form-group">
          <label>Current CGPA</label>
          <input
            type="number"
            step="0.01"
            min="0"
            max={scale}
            className="form-control"
            value={currentCgpa}
            onChange={(e) => setCurrentCgpa(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Completed Credit Hours</label>
          <input
            type="number"
            min="0"
            max="300"
            className="form-control"
            value={completedCredits}
            onChange={(e) => setCompletedCredits(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Total Degree Credit Hours</label>
          <input
            type="number"
            min="1"
            max="400"
            className="form-control"
            value={totalDegreeCredits}
            onChange={(e) => setTotalDegreeCredits(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Target Final CGPA</label>
          <input
            type="number"
            step="0.01"
            min="0"
            max={scale}
            className="form-control"
            value={targetCgpa}
            onChange={(e) => setTargetCgpa(e.target.value)}
          />
        </div>
      </div>

      <div
        style={{
          padding: '28px 22px',
          borderRadius: '16px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          textAlign: 'center',
          marginBottom: '22px',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', marginBottom: '8px' }}>
          <GraduationCap size="{20}"/>
          <span>Required Average GPA Across Remaining {forecast.remaining} Credit Hours</span>
        </div>

        <div
          style={{
            fontSize: '3rem',
            fontWeight: '800',
            fontFamily: 'monospace',
            color: forecast.isAchievable ? '#10b981' : '#ef4444',
            marginBottom: '8px',
          }}
        >
          {forecast.alreadyMet ? '0.00' : forecast.requiredAvgGpa.toFixed(2)}
          <span style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}> / {forecast.maxScale.toFixed(1)}</span>
        </div>

        <p style={{ margin: 0, color: 'var(--text-muted)' }}>
          {!forecast.isAchievable
            ? `Target exceeds maximum scale. Even scoring ${forecast.maxScale.toFixed(1)} in all remaining credits yields a ${forecast.maxPossibleCgpa.toFixed(2)} CGPA.`
            : forecast.alreadyMet
            ? 'Your current earned grade points already exceed your target threshold.'
            : `Achievable! Your maximum possible graduation CGPA is ${forecast.maxPossibleCgpa.toFixed(2)}.`}
        </p>
      </div>

      <button
        onClick={() => {
          navigator.clipboard?.writeText(summaryText);
          showToast('Forecast summary copied');
        }}
        className="btn btn-primary"
      >
        <Copy size="{18}"/> Copy Forecast Summary
      </button>
    </div>
  );
}