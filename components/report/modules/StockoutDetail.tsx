import React from 'react'
import type { ModuleStockoutOutput } from '@/lib/cqi/types'

interface StockoutDetailProps {
  data: ModuleStockoutOutput | null
}

export default function StockoutDetail({ data }: StockoutDetailProps) {
  if (!data) {
    return (
      <div className="bg-cqi-surface border border-cqi-border rounded-xl p-8 text-center text-xs text-cqi-muted/50 font-mono">
        Module data unavailable for this audit run.
      </div>
    )
  }

  const {
    conflictUrls,
    variantDeficitShare,
    estimatedMonthlyWaste,
    dreamStateDescription,
    dreamStateDollarImpact,
  } = data

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val)
  }

  const truncateUrl = (url: string) => {
    if (!url) return ''
    try {
      const parsed = new URL(url.startsWith('http') ? url : `https://${url}`)
      const displayStr = parsed.hostname + parsed.pathname
      return displayStr.length > 40 ? displayStr.slice(0, 37) + '...' : displayStr
    } catch {
      return url.length > 40 ? url.slice(0, 37) + '...' : url
    }
  }

  const isCritical = estimatedMonthlyWaste > 0
  const stockoutHealth = Math.max(0, Math.min(100, Math.round(100 - variantDeficitShare * 100)))

  return (
    <div className="space-y-6">
      {/* Banner / Header */}
      <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
        <div className="space-y-1">
          <span className="text-[10px] font-bold font-mono tracking-widest text-cqi-accent uppercase">
            MODULE 2 | INVENTORY ALIGNMENT
          </span>
          <h2 className="text-2xl font-display font-extrabold text-cqi-text">
            Best-Seller Stockout Conflict Ledger
          </h2>
          <p className="text-xs text-cqi-muted leading-relaxed font-body">
            Detecting active ad destination URLs pointing to variants with stockout anomalies.
          </p>
        </div>
        <div className="flex items-center gap-4 bg-cqi-surface-2 border border-cqi-border rounded-lg p-3 px-5">
          <div className="text-right">
            <span className="text-[9px] font-mono text-cqi-muted uppercase block">Availability Index</span>
            <span className="font-mono text-2xl font-bold text-cqi-text">{stockoutHealth}%</span>
          </div>
          <div className="h-10 w-1 bg-cqi-border" />
          <div>
            <span className="text-[9px] font-mono text-cqi-muted uppercase block">Conflict Profile</span>
            <span className={`text-xs font-mono font-bold uppercase ${isCritical ? 'text-cqi-danger' : 'text-cqi-success'}`}>
              {isCritical ? 'Budget Leaking' : 'Healthy Inventory'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Metric Cards */}
        <div className="bg-cqi-surface border border-cqi-border rounded-xl p-5 text-center shadow-sm">
          <span className="text-[10px] font-mono text-cqi-muted uppercase tracking-wider block">Wasted Ad Spend</span>
          <span className={`font-mono text-2xl font-bold mt-1.5 block ${isCritical ? 'text-cqi-danger' : 'text-cqi-success'}`}>
            {formatCurrency(estimatedMonthlyWaste)}/mo
          </span>
          <p className="text-[10px] text-cqi-muted mt-2 leading-relaxed font-body">
            Estimated capital wasted driving traffic to out-of-stock variations.
          </p>
        </div>

        <div className="bg-cqi-surface border border-cqi-border rounded-xl p-5 text-center shadow-sm">
          <span className="text-[10px] font-mono text-cqi-muted uppercase tracking-wider block">Variant Deficit Share</span>
          <span className="font-mono text-2xl font-bold text-cqi-text mt-1.5 block">
            {Math.round(variantDeficitShare * 100)}% OOS
          </span>
          <p className="text-[10px] text-cqi-muted mt-2 leading-relaxed font-body">
            Percentage of product variations currently marked out of stock.
          </p>
        </div>

        <div className="bg-cqi-surface border border-cqi-border rounded-xl p-5 text-center shadow-sm">
          <span className="text-[10px] font-mono text-cqi-muted uppercase tracking-wider block">Conflict Link Count</span>
          <span className={`font-mono text-2xl font-bold mt-1.5 block ${isCritical ? 'text-cqi-warning' : 'text-cqi-success'}`}>
            {conflictUrls.length} links
          </span>
          <p className="text-[10px] text-cqi-muted mt-2 leading-relaxed font-body">
            Number of target ad landing pages returning severe OOS parameters.
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Left: Conflict Links Table */}
        <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm">
          <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
            Identified Inventory Conflict Nodes
          </h3>
          
          {conflictUrls.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-cqi-border text-[10px] text-cqi-muted uppercase">
                    <th className="py-2.5 font-bold">Landing Page URL</th>
                    <th className="py-2.5 font-bold text-center">Network</th>
                    <th className="py-2.5 font-bold text-right">OOS Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cqi-border/50 text-cqi-text">
                  {conflictUrls.map((item, idx) => (
                    <tr key={idx} className="hover:bg-cqi-surface-2 transition-colors">
                      <td className="py-3 font-medium truncate max-w-[200px]" title={item.url}>
                        <a 
                          href={item.url.startsWith('http') ? item.url : `https://${item.url}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="hover:text-cqi-accent hover:underline"
                        >
                          {truncateUrl(item.url)}
                        </a>
                      </td>
                      <td className="py-3 text-center text-[10px] font-semibold text-cqi-muted uppercase">
                        {item.adNetwork}
                      </td>
                      <td className="py-3 text-right font-bold text-cqi-danger">
                        {Math.round(item.stockoutRatio * 100)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="bg-cqi-success-dim border border-cqi-success/20 rounded-lg p-8 text-center text-xs text-cqi-success font-mono font-medium">
              ✓ No active ad-inventory conflict nodes found on crawled storefront nodes.
            </div>
          )}
        </div>

        {/* Right: Narrative and Priority actions */}
        <div className="space-y-6">
          <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm">
            <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
              Inventory Leak Dynamics
            </h3>
            <p className="text-xs text-cqi-muted leading-relaxed font-body">
              When paid acquisition campaigns drive traffic to product pages with low size/variant availability, conversion rates plunge while customer acquisition cost (CAC) spikes. The ad platforms continue attribution reporting based on standard pixel hits, ignoring the underlying bounce rate vectors of depleted SKU inventories.
            </p>
          </div>

          <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
                Inventory Action Plan
              </h3>
              <span className="text-[10px] font-bold font-mono text-cqi-success uppercase">
                Upside: {formatCurrency(dreamStateDollarImpact)}/mo
              </span>
            </div>
            <p className="text-xs text-cqi-muted leading-relaxed font-body">
              {dreamStateDescription}
            </p>
            
            <div className="border-t border-cqi-border/30 pt-4 space-y-3.5 text-xs text-cqi-muted">
              <div className="flex items-start gap-3">
                <span className="h-4 w-4 flex-shrink-0 rounded border border-cqi-border bg-cqi-surface-2 flex items-center justify-center font-mono text-[9px] font-bold text-cqi-accent">
                  1
                </span>
                <p className="font-body leading-tight">
                  Pause or deprioritize campaigns pointing to landing pages with OOS rates exceeding 30%.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="h-4 w-4 flex-shrink-0 rounded border border-cqi-border bg-cqi-surface-2 flex items-center justify-center font-mono text-[9px] font-bold text-cqi-accent">
                  2
                </span>
                <p className="font-body leading-tight">
                  Configure automated collection rerouting scripts so users see in-stock variations by default.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="h-4 w-4 flex-shrink-0 rounded border border-cqi-border bg-cqi-surface-2 flex items-center justify-center font-mono text-[9px] font-bold text-cqi-accent">
                  3
                </span>
                <p className="font-body leading-tight">
                  Synchronize Shopify inventory levels directly with meta catalog data feeds every 4 hours.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
