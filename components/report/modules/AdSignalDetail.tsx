import React from 'react'
import type { ModuleAdSignalOutput, SliderInputs } from '@/lib/cqi/types'

interface AdSignalDetailProps {
  data: ModuleAdSignalOutput | null
  sliders: SliderInputs
}

export default function AdSignalDetail({ data, sliders }: AdSignalDetailProps) {
  if (!data) {
    return (
      <div className="bg-cqi-surface border border-cqi-border rounded-xl p-8 text-center text-xs text-cqi-muted/50 font-mono">
        Module data unavailable for this audit run.
      </div>
    )
  }

  const {
    passedPixelValue,
    realUnitProfit,
    signalDistortionPercent,
    couponDependencyImpact,
    topContaminationSources,
    dreamStateDescription,
    dreamStateDollarImpact,
    contaminationNarrative,
  } = data

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val)
  }

  const maxVal = Math.max(passedPixelValue, realUnitProfit, 1)
  const pixelBarWidth = `${(passedPixelValue / maxVal) * 100}%`
  const profitBarWidth = `${(realUnitProfit / maxVal) * 100}%`

  const healthScore = Math.max(0, Math.min(100, Math.round(100 - signalDistortionPercent)))

  return (
    <div className="space-y-6">
      {/* Banner / Header */}
      <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
        <div className="space-y-1">
          <span className="text-[10px] font-bold font-mono tracking-widest text-cqi-accent uppercase">
            MODULE 1 | SIGNAL INTEGRITY
          </span>
          <h2 className="text-2xl font-display font-extrabold text-cqi-text">
            Ad Signal Contamination Matrix
          </h2>
          <p className="text-xs text-cqi-muted leading-relaxed font-body">
            Quantifying signal drift between ad network pixel telemetry and raw checkbook unit economics.
          </p>
        </div>
        <div className="flex items-center gap-4 bg-cqi-surface-2 border border-cqi-border rounded-lg p-3 px-5">
          <div className="text-right">
            <span className="text-[9px] font-mono text-cqi-muted uppercase block">Health Index</span>
            <span className="font-mono text-2xl font-bold text-cqi-text">{healthScore}/100</span>
          </div>
          <div className="h-10 w-1 bg-cqi-border" />
          <div>
            <span className="text-[9px] font-mono text-cqi-muted uppercase block">Status</span>
            <span className={`text-xs font-mono font-bold uppercase ${healthScore >= 80 ? 'text-cqi-success' : healthScore >= 50 ? 'text-cqi-warning' : 'text-cqi-danger'}`}>
              {healthScore >= 80 ? 'Optimal' : healthScore >= 50 ? 'Distorted' : 'Critically Leaking'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Left Column: Data Comparisons */}
        <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-6 shadow-sm">
          <div className="space-y-3">
            <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
              Financial Metric Discrepancy
            </h3>
            
            {/* Custom Bar Chart */}
            <div className="space-y-4 bg-cqi-surface-2 border border-cqi-border rounded-lg p-4 font-mono">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-cqi-muted">
                  <span>Reported Pixel Value (ROAS Core)</span>
                  <span className="font-bold text-cqi-text">{formatCurrency(passedPixelValue)}</span>
                </div>
                <div className="w-full h-3.5 bg-cqi-surface-3 rounded overflow-hidden">
                  <div 
                    className="h-full bg-cqi-muted/50 rounded-r transition-all duration-500" 
                    style={{ width: pixelBarWidth }} 
                  />
                </div>
              </div>
              
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-cqi-muted">
                  <span>Real Net Unit Profit (Checkbook Baseline)</span>
                  <span className="font-bold text-cqi-accent">{formatCurrency(realUnitProfit)}</span>
                </div>
                <div className="w-full h-3.5 bg-cqi-surface-3 rounded overflow-hidden">
                  <div 
                    className="h-full bg-cqi-accent rounded-r transition-all duration-500" 
                    style={{ width: profitBarWidth }} 
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase border-b border-cqi-border/50 pb-1.5">
              Current Signal State Indicators
            </h3>
            <div className="grid grid-cols-2 gap-4 font-mono text-xs">
              <div className="bg-cqi-surface-2 border border-cqi-border rounded p-3 text-center">
                <span className="text-[10px] text-cqi-muted block uppercase">Signal Distortion</span>
                <span className="text-lg font-bold text-cqi-danger mt-1 block">
                  {signalDistortionPercent.toFixed(1)}%
                </span>
              </div>
              <div className="bg-cqi-surface-2 border border-cqi-border rounded p-3 text-center">
                <span className="text-[10px] text-cqi-muted block uppercase">Coupon Dependency</span>
                <span className="text-lg font-bold text-cqi-warning mt-1 block">
                  {couponDependencyImpact.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {/* Core Table comparing baseline metrics */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
              Baseline Economic Seed
            </h3>
            <div className="border border-cqi-border rounded-lg overflow-hidden font-mono text-xs">
              <div className="flex justify-between bg-cqi-surface-2 p-2 px-3 border-b border-cqi-border">
                <span className="text-cqi-muted">Average Order Value (AOV)</span>
                <span className="font-semibold text-cqi-text">${sliders.aov}</span>
              </div>
              <div className="flex justify-between p-2 px-3 border-b border-cqi-border">
                <span className="text-cqi-muted">Promo Code Frequency</span>
                <span className="font-semibold text-cqi-text">{Math.round(sliders.promoFrequency * 100)}%</span>
              </div>
              <div className="flex justify-between bg-cqi-surface-2 p-2 px-3 border-b border-cqi-border">
                <span className="text-cqi-muted">Product Return/Refund Rate</span>
                <span className="font-semibold text-cqi-text">{Math.round(sliders.returnRate * 100)}%</span>
              </div>
              <div className="flex justify-between p-2 px-3">
                <span className="text-cqi-muted">Monthly Seed Ad Spend</span>
                <span className="font-semibold text-cqi-text">{formatCurrency(sliders.spend)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Narratives & Recommendations */}
        <div className="space-y-6">
          <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm">
            <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
              Attribution Analysis
            </h3>
            <p className="text-xs text-cqi-muted leading-relaxed whitespace-pre-line font-body">
              {contaminationNarrative || "Telemetry signal contamination occurs when dynamic checkout factors (taxes, shipping surcharges, localized promotional markdowns, and product refund cohorts) are omitted from real-time pixel returns. The ad engines optimize towards artificial revenue figures, pushing bids for inflated profiles."}
            </p>
          </div>

          {topContaminationSources.length > 0 && (
            <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm">
              <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-danger uppercase">
                Contamination Alert Vectors
              </h3>
              <ul className="space-y-2.5 font-mono text-xs text-cqi-muted">
                {topContaminationSources.map((src, idx) => (
                  <li key={idx} className="flex items-start gap-2 bg-cqi-danger-dim/30 border border-cqi-danger/10 rounded p-2.5">
                    <span className="text-cqi-danger mt-0.5">•</span>
                    <span>{src}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
                Recommended Action Plan
              </h3>
              <span className="text-[10px] font-bold font-mono text-cqi-success uppercase">
                Dream Upside: {formatCurrency(dreamStateDollarImpact)}/yr
              </span>
            </div>
            <p className="text-xs text-cqi-muted leading-relaxed font-body">
              {dreamStateDescription}
            </p>
            <div className="border-t border-cqi-border/30 pt-4 space-y-2 text-xs">
              <label className="flex items-start gap-3 text-cqi-muted cursor-pointer select-none">
                <input type="checkbox" className="rounded border-cqi-border text-cqi-accent focus:ring-0 mt-0.5" />
                <span className="font-body leading-tight">Implement margin-based values in server-side pixel returns instead of raw cart totals.</span>
              </label>
              <label className="flex items-start gap-3 text-cqi-muted cursor-pointer select-none">
                <input type="checkbox" className="rounded border-cqi-border text-cqi-accent focus:ring-0 mt-0.5" />
                <span className="font-body leading-tight">Ensure shipping revenue, localized tax brackets, and refund logs are completely deduplicated.</span>
              </label>
              <label className="flex items-start gap-3 text-cqi-muted cursor-pointer select-none">
                <input type="checkbox" className="rounded border-cqi-border text-cqi-accent focus:ring-0 mt-0.5" />
                <span className="font-body leading-tight">Restrict coupon code allocations to high-margin cohorts to minimize profit pollution.</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
