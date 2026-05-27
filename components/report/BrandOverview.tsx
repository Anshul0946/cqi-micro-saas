import React from 'react'
import type { NormalizedAuditResult } from '@/lib/cqi/types'

type BrandOverviewProps = {
  result: NormalizedAuditResult
}

export default function BrandOverview({ result }: BrandOverviewProps) {
  const { store, brandOverview } = result

  if (!brandOverview) {
    return null
  }

  const {
    niche,
    category,
    brandDescription,
    primaryAudience,
    mainProductTypes,
    bestSellerProducts,
    onsitePopups,
  } = brandOverview

  return (
    <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cqi-border/55 pb-5">
        <div>
          <h4 className="text-[10px] font-mono font-bold text-cqi-accent tracking-[0.2em] uppercase">
            BRAND INTELLIGENCE CONTEXT
          </h4>
          <h3 className="text-xl font-display font-extrabold text-cqi-text mt-1">
            {store.brandName || store.domain} Overview
          </h3>
          <p className="text-xs text-cqi-muted font-mono mt-0.5">{niche}</p>
        </div>
        <div>
          <span className="inline-flex items-center rounded bg-cqi-accent-dim border border-cqi-accent/20 px-3 py-1.5 text-xs font-semibold font-mono text-cqi-accent uppercase tracking-wider">
            Category: {category}
          </span>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Left Column: Descriptions */}
        <div className="space-y-4">
          <div>
            <h4 className="text-[10px] font-semibold text-cqi-muted uppercase tracking-wider mb-1.5 font-mono">
              Brand Description
            </h4>
            <p className="text-sm text-cqi-text leading-relaxed">
              {brandDescription || 'No brand description available.'}
            </p>
          </div>

          <div>
            <h4 className="text-[10px] font-semibold text-cqi-muted uppercase tracking-wider mb-1.5 font-mono">
              Primary Audience (Demographics & Psychographics)
            </h4>
            <p className="text-sm text-cqi-text leading-relaxed">
              {primaryAudience || 'Primary audience insights unavailable.'}
            </p>
          </div>
        </div>

        {/* Right Column: Products & Conversion */}
        <div className="space-y-4">
          <div>
            <h4 className="text-[10px] font-semibold text-cqi-muted uppercase tracking-wider mb-1.5 font-mono">
              Main Product Categories
            </h4>
            <p className="text-sm text-cqi-text leading-relaxed">
              {mainProductTypes || 'Product category info unavailable.'}
            </p>
          </div>

          {bestSellerProducts && bestSellerProducts.length > 0 && (
            <div>
              <h4 className="text-[10px] font-semibold text-cqi-muted uppercase tracking-wider mb-1.5 font-mono">
                Best-Seller Candidates
              </h4>
              <div className="flex flex-wrap gap-2">
                {bestSellerProducts.map((prod: string, idx: number) => (
                  <span
                    key={idx}
                    className="bg-cqi-surface-2 border border-cqi-border text-xs text-cqi-text px-2.5 py-1 rounded font-medium"
                  >
                    {prod}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <h4 className="text-[10px] font-semibold text-cqi-muted uppercase tracking-wider mb-1.5 font-mono">
              On-Site Popups & Conversion Elements
            </h4>
            <p className="text-sm text-cqi-text leading-relaxed italic bg-cqi-surface-2/40 border border-cqi-border/50 rounded-lg p-3">
              {onsitePopups || 'On-site popup information unavailable from current crawl'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
