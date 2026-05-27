import React from 'react'
import type { ModuleValuationOutput } from '@/lib/cqi/types'
import { formatCurrency, formatCurrencyCompact } from '@/lib/utils/formatters'

interface ValuationDetailProps {
  data: ModuleValuationOutput | null
}

export default function ValuationDetail({ data }: ValuationDetailProps) {
  if (!data) {
    return (
      <div className="bg-cqi-surface border border-cqi-border rounded-xl p-8 text-center text-xs text-cqi-muted/50 font-mono">
        Module data unavailable for this audit run.
      </div>
    )
  }

  const {
    annualRevenue,
    idealValueBear,
    idealValueBase,
    idealValueBull,
    riskDiscountPercent,
    equityLoss,
    dreamStateDescription,
    dreamStateDollarImpact,
  } = data

  const isHighRisk = riskDiscountPercent > 40
  const riskColorClass = isHighRisk ? 'text-cqi-danger' : 'text-cqi-warning'
  const isHealthy = riskDiscountPercent < 20

  return (
    <div className="space-y-6">
      {/* Banner / Header */}
      <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
        <div className="space-y-1">
          <span className="text-[10px] font-bold font-mono tracking-widest text-cqi-accent uppercase">
            MODULE 5 | ENTERPRISE CAPITALIZATION
          </span>
          <h2 className="text-2xl font-display font-extrabold text-cqi-text">
            Terminal Enterprise Valuation Markdown
          </h2>
          <p className="text-xs text-cqi-muted leading-relaxed font-body">
            Auditing capital efficiency parameters, risk discount factors, and equity reclamation pathways.
          </p>
        </div>
        <div className="flex items-center gap-4 bg-cqi-surface-2 border border-cqi-border rounded-lg p-3 px-5">
          <div className="text-right">
            <span className="text-[9px] font-mono text-cqi-muted uppercase block">Risk Markdown</span>
            <span className={`font-mono text-2xl font-bold ${riskColorClass}`}>-{riskDiscountPercent.toFixed(1)}%</span>
          </div>
          <div className="h-10 w-1 bg-cqi-border" />
          <div>
            <span className="text-[9px] font-mono text-cqi-muted uppercase block">Capital Status</span>
            <span className={`text-xs font-mono font-bold uppercase ${isHealthy ? 'text-cqi-success' : isHighRisk ? 'text-cqi-danger' : 'text-cqi-warning'}`}>
              {isHealthy ? 'Fully Capitalized' : isHighRisk ? 'Capital Under Risk' : 'Moderate Markdown'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Left Column: Current State & Financial Metrics */}
        <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-6 shadow-sm">
          <div className="space-y-3">
            <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
              Current Capital Loss Leakage
            </h3>
            
            <div className="bg-cqi-surface-2 border border-cqi-border rounded-lg p-5">
              <span className="text-[10px] text-cqi-muted uppercase tracking-wider block font-mono">Equity Valuation Loss</span>
              <span className="font-mono text-4xl font-bold text-cqi-danger mt-1 block">
                {formatCurrency(equityLoss)}
              </span>
              <p className="text-[10px] text-cqi-muted mt-2 leading-relaxed font-body">
                Calculated value deducted from pre-discount enterprise benchmarks due to underlying operating leaks.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
              Underlying Financial Seeds
            </h3>
            <div className="border border-cqi-border rounded-lg overflow-hidden font-mono text-xs">
              <div className="flex justify-between bg-cqi-surface-2 p-2.5 px-3 border-b border-cqi-border">
                <span className="text-cqi-muted">Annual Revenue Estimate</span>
                <span className="font-semibold text-cqi-text">{formatCurrencyCompact(annualRevenue)}</span>
              </div>
              <div className="flex justify-between p-2.5 px-3 border-b border-cqi-border">
                <span className="text-cqi-muted">Ideal Enterprise Value (Base)</span>
                <span className="font-semibold text-cqi-text">{formatCurrencyCompact(idealValueBase)}</span>
              </div>
              <div className="flex justify-between bg-cqi-surface-2 p-2.5 px-3">
                <span className="text-cqi-muted">Applied Risk Discount</span>
                <span className={`font-semibold ${riskColorClass}`}>{riskDiscountPercent.toFixed(1)}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Dream State & Reclaim Value */}
        <div className="space-y-6">
          <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm flex flex-col justify-between h-full">
            <div className="space-y-4">
              <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
                Valuation Reclaim Analysis
              </h3>
              <p className="text-xs text-cqi-muted leading-relaxed font-body">
                {dreamStateDescription}
              </p>
            </div>

            <div className="bg-cqi-success-dim border border-cqi-success/20 rounded-lg p-5 mt-4">
              <span className="text-[10px] text-cqi-success uppercase tracking-wider block font-mono font-bold">
                Reclaimed Enterprise Value
              </span>
              <span className="font-mono text-3xl font-bold text-cqi-success mt-1 block">
                +{formatCurrency(dreamStateDollarImpact)}
              </span>
              <p className="text-[10px] text-cqi-muted mt-2 leading-normal font-body">
                Capitalized equity value unlocked by successfully closing ad telemetry gaps, stockout conflicts, and indexing structures.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Valuation Bands */}
      <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm">
        <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
          Ideal Enterprise Valuation Bands (Pre-Discount)
        </h3>
        <div className="grid grid-cols-3 gap-4 text-center sm:text-left">
          <div className="space-y-1 bg-cqi-surface-2 border border-cqi-border rounded-lg p-4">
            <div className="text-[10px] font-bold text-cqi-muted uppercase tracking-[0.16em] font-mono flex items-center gap-1.5 justify-center sm:justify-start">
              <span className="h-1.5 w-1.5 rounded-full bg-cqi-text-faint" />
              Bear Case
            </div>
            <div className="font-mono text-lg sm:text-xl font-bold text-cqi-text mt-1">
              {formatCurrencyCompact(idealValueBear)}
            </div>
            <p className="text-[9px] text-cqi-muted font-body mt-1">Lower industry multiples</p>
          </div>

          <div className="space-y-1 bg-cqi-accent-dim/30 border border-cqi-accent/10 rounded-lg p-4">
            <div className="text-[10px] font-bold text-cqi-accent uppercase tracking-[0.16em] font-mono flex items-center gap-1.5 justify-center sm:justify-start">
              <span className="h-1.5 w-1.5 rounded-full bg-cqi-accent animate-pulse" />
              Base Case
            </div>
            <div className="font-mono text-lg sm:text-xl font-bold text-cqi-accent mt-1">
              {formatCurrencyCompact(idealValueBase)}
            </div>
            <p className="text-[9px] text-cqi-muted font-body mt-1">Mid market averages</p>
          </div>

          <div className="space-y-1 bg-cqi-success-dim border border-cqi-success/10 rounded-lg p-4">
            <div className="text-[10px] font-bold text-cqi-success uppercase tracking-[0.16em] font-mono flex items-center gap-1.5 justify-center sm:justify-start">
              <span className="h-1.5 w-1.5 rounded-full bg-cqi-success" />
              Bull Case
            </div>
            <div className="font-mono text-lg sm:text-xl font-bold text-cqi-success mt-1">
              {formatCurrencyCompact(idealValueBull)}
            </div>
            <p className="text-[9px] text-cqi-muted font-body mt-1">Premium market multiples</p>
          </div>
        </div>
      </div>
    </div>
  )
}
