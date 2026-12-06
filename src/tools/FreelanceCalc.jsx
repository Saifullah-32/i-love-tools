import React, { useState, useMemo } from 'react';
import { Copy } from 'lucide-react';

export default function FreelanceCalc({ showToast }) {
  const [currency, setCurrency] = useState('$');
  const [hourlyRate, setHourlyRate] = useState(35);
  const [hoursPerWeek, setHoursPerWeek] = useState(30);
  const [billableWeeks, setBillableWeeks] = useState(48);
  const [platformFeePct, setPlatformFeePct] = useState(10);
  const [taxRatePct, setTaxRatePct] = useState(15);
  const [monthlyExpenses, setMonthlyExpenses] = useState(120);

  const metrics = useMemo(() => {
    const rate = Math.max(0, Number(hourlyRate) || 0);
    const hrs = Math.max(0, Number(hoursPerWeek) || 0);
    const weeks = Math.max(0, Number(billableWeeks) || 0);
    const feePct = Math.max(0, Math.min(100, Number(platformFeePct) || 0));
    const taxPct = Math.max(0, Math.min(100, Number(taxRatePct) || 0));
    const annualExpenses = Math.max(0, Number(monthlyExpenses) || 0) * 12;

    const grossAnnual = rate * hrs * weeks;
    const platformFees = grossAnnual * (feePct / 100);
    const taxableIncome = Math.max(0, grossAnnual - platformFees - annualExpenses);
    const estimatedTaxes = taxableIncome * (taxPct / 100);
    const netAnnual = grossAnnual - platformFees - annualExpenses - estimatedTaxes;
    const netMonthly = netAnnual / 12;
    const effectiveHourly = hrs * weeks > 0 ? netAnnual / (hrs * weeks) : 0;

    return {
      grossAnnual,
      platformFees,
      annualExpenses,
      estimatedTaxes,
      netAnnual,
      netMonthly,
      effectiveHourly,
    };
  }, [hourlyRate, hoursPerWeek, billableWeeks, platformFeePct, taxRatePct, monthlyExpenses]);

  const fmt = (val) => `${currency}${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const copyBreakdown = () => {
    const summary = [
      `Freelance Earnings Breakdown (${currency}${hourlyRate}/hr @ ${hoursPerWeek} hrs/wk for ${billableWeeks} wks)`,
      `Gross Annual Revenue: ${fmt(metrics.grossAnnual)}`,
      `Platform / Gateway Fees (${platformFeePct}%): -${fmt(metrics.platformFees)}`,
      `Annual Software/Overhead Expenses: -${fmt(metrics.annualExpenses)}`,
      `Estimated Taxes (${taxRatePct}%): -${fmt(metrics.estimatedTaxes)}`,
      `Net Annual Take-Home: ${fmt(metrics.netAnnual)} (${fmt(metrics.netMonthly)}/mo)`,
      `Effective Net Hourly Rate: ${fmt(metrics.effectiveHourly)}/hr`,
    ].join('\n');
    navigator.clipboard?.writeText(summary);
    showToast('Earnings breakdown copied');
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="responsive-grid" style={{ marginBottom: '22px' }}>
        <div className="form-group">
          <label>Currency Symbol</label>
          <select className="form-control" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option value="$">USD ($)</option>
            <option value="PKR ">PKR (Rs)</option>
            <option value="€">EUR (€)</option>
            <option value="£">GBP (£)</option>
            <option value="AED ">AED</option>
          </select>
        </div>

        <div className="form-group">
          <label>Hourly Rate ({currency})</label>
          <input type="number" min="0" className="form-control" value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} />
        </div>

        <div className="form-group">
          <label>Billable Hours / Week</label>
          <input type="number" min="0" max="168" className="form-control" value={hoursPerWeek} onChange={(e) => setHoursPerWeek(e.target.value)} />
        </div>

        <div className="form-group">
          <label>Billable Weeks / Year</label>
          <input type="number" min="1" max="52" className="form-control" value={billableWeeks} onChange={(e) => setBillableWeeks(e.target.value)} />
        </div>

        <div className="form-group">
          <label>Platform / Payout Fee (%)</label>
          <input type="number" min="0" max="100" step="0.5" className="form-control" value={platformFeePct} onChange={(e) => setPlatformFeePct(e.target.value)} />
        </div>

        <div className="form-group">
          <label>Estimated Tax Rate (%)</label>
          <input type="number" min="0" max="100" step="0.5" className="form-control" value={taxRatePct} onChange={(e) => setTaxRatePct(e.target.value)} />
        </div>

        <div className="form-group">
          <label>Monthly Overhead / Tools ({currency})</label>
          <input type="number" min="0" className="form-control" value={monthlyExpenses} onChange={(e) => setMonthlyExpenses(e.target.value)} />
        </div>
      </div>

      <div className="responsive-grid" style={{ marginBottom: '22px' }}>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '18px' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '6px' }}>Gross Annual Revenue</div>
          <div style={{ fontSize: '1.65rem', fontWeight: '800', fontFamily: 'monospace' }}>{fmt(metrics.grossAnnual)}</div>
        </div>

        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '18px' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '6px' }}>Net Annual Take-Home</div>
          <div style={{ fontSize: '1.65rem', fontWeight: '800', fontFamily: 'monospace', color: '#10b981' }}>
            {fmt(metrics.netAnnual)}
          </div>
        </div>

        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '18px' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '6px' }}>Net Monthly Average</div>
          <div style={{ fontSize: '1.65rem', fontWeight: '800', fontFamily: 'monospace' }}>{fmt(metrics.netMonthly)}</div>
        </div>

        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '18px' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '6px' }}>Effective Net Hourly</div>
          <div style={{ fontSize: '1.65rem', fontWeight: '800', fontFamily: 'monospace' }}>{fmt(metrics.effectiveHourly)}/hr</div>
        </div>
      </div>

      <button onClick={copyBreakdown} className="btn btn-primary">
        <Copy size={18} /> Copy Financial Breakdown
      </button>
    </div>
  );
}