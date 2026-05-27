import React from 'react'
import type { ModuleOutputs } from '@/lib/cqi/types'
import { formatCurrency } from '@/lib/utils/formatters'

interface ResolutionPlanDetailProps {
  modules: ModuleOutputs
}

interface ActionPriority {
  moduleKey: 'ad-signal' | 'stockout' | 'tech-stack' | 'ai-visibility'
  title: string
  estimatedImpact: number
  timeline: string
  whyItMatters: string
  actions: string[]
}

export default function ResolutionPlanDetail({ modules }: ResolutionPlanDetailProps) {
  // Build priorities based on active leak parameters in modules
  const priorities: ActionPriority[] = []

  // 1. Ad Signal
  if (modules.adSignal && modules.adSignal.signalDistortionPercent > 10) {
    priorities.push({
      moduleKey: 'ad-signal',
      title: 'Align Ad Network Attribution Signals',
      estimatedImpact: modules.adSignal.dreamStateDollarImpact || 0,
      timeline: 'Days 1–15 (Urgent)',
      whyItMatters: `Your current ad pixels are optimizing campaigns based on a distorted revenue signal of ${modules.adSignal.signalDistortionPercent.toFixed(1)}%. Real profit checkbook data is omitted from bidder learning models.`,
      actions: [
        'Sync net checkout profit values directly into Facebook Conversions API and Google Ads server triggers.',
        'Implement contribution margin value rules in ad account optimization settings rather than raw cart values.',
        'De-escalate coupon frequency or restrict discount codes to high-margin buyer profiles.'
      ]
    })
  }

  // 2. Stockout
  if (modules.stockout && modules.stockout.estimatedMonthlyWaste > 0) {
    priorities.push({
      moduleKey: 'stockout',
      title: 'Pause Depleted Variant Campaign Links',
      estimatedImpact: modules.stockout.estimatedMonthlyWaste * 12,
      timeline: 'Days 1–15 (Urgent)',
      whyItMatters: `Active campaigns are driving traffic to landing pages where ${Math.round(modules.stockout.variantDeficitShare * 100)}% of variants are out of stock, wasting approximately ${formatCurrency(modules.stockout.estimatedMonthlyWaste)} monthly.`,
      actions: [
        'Establish automated script alerts to pause ad groups with destination URLs displaying OOS rates > 30%.',
        'Configure collections redirect logic to route landers to equivalent available variation SKU profiles.',
        'Synchronize active storefront stock ledgers with meta catalog database feeds every 4 hours.'
      ]
    })
  }

  // 3. AI Visibility
  if (modules.aiVisibility && modules.aiVisibility.indexScore < 95) {
    priorities.push({
      moduleKey: 'ai-visibility',
      title: 'Inject Structured Search Crawling Tags',
      estimatedImpact: modules.aiVisibility.dreamStateDollarImpact || 0,
      timeline: 'Days 16–30 (Medium)',
      whyItMatters: `Your Conversational Index score is ${modules.aiVisibility.indexScore}/100. Critical search schema elements (JSON-LD) are unverified, limiting LLM crawling coverage.`,
      actions: [
        'Verify Organization, Product, and Review schema definitions directly inside storefront templates.',
        'Configure crawlable raw-text reviews modules to allow search engine bots to read verified rating lists.',
        'Submit cleaned sitemap XML files containing custom schema metadata to Bing and Google webmaster consoles.'
      ]
    })
  }

  // 4. Tech Stack Redundancy
  if (modules.techStack && modules.techStack.leaksExistDespiteTools) {
    priorities.push({
      moduleKey: 'tech-stack',
      title: 'Consolidate Tech Stack Redundancies',
      estimatedImpact: modules.techStack.dreamStateDollarImpact || 0,
      timeline: 'Days 31–60 (Standard)',
      whyItMatters: `Your brand operates with an estimated SaaS overhead of ${formatCurrency(modules.techStack.estimatedAnnualSaasSpend)}/yr, yet attribution alignment and inventory leaks remain active.`,
      actions: [
        'Consolidate single-feature subscription tools (e.g. separate SMS, email, reviews widgets).',
        'Audit legacy telemetry pixel script files to clean storefront load speed constraints.',
        'Sync marketing automation segment rules with real-time SKU inventory checks.'
      ]
    })
  }

  // Sort priorities by estimated impact descending
  priorities.sort((a, b) => b.estimatedImpact - a.estimatedImpact)

  return (
    <div className="space-y-6">
      {/* Banner / Header */}
      <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
        <div className="space-y-1">
          <span className="text-[10px] font-bold font-mono tracking-widest text-cqi-accent uppercase">
            ROADMAP | VALUE RECLAMATION
          </span>
          <h2 className="text-2xl font-display font-extrabold text-cqi-text">
            30–60 Day Resolution Plan
          </h2>
          <p className="text-xs text-cqi-muted leading-relaxed font-body">
            A prioritized checklist designed to close active operational leaks, correct attribution telemetry, and protect valuation margins.
          </p>
        </div>
        <div className="bg-cqi-accent-dim/30 border border-cqi-accent/15 rounded-lg p-3 px-5 text-right font-mono min-w-[150px]">
          <span className="text-[9px] text-cqi-accent uppercase block font-bold">Total Upside Target</span>
          <span className="text-xl font-bold text-cqi-text block mt-0.5">
            {formatCurrency(priorities.reduce((acc, p) => acc + p.estimatedImpact, 0))}
          </span>
        </div>
      </div>

      {priorities.length === 0 ? (
        <div className="bg-cqi-surface border border-cqi-success/20 rounded-xl p-8 text-center space-y-3 shadow-sm">
          <h3 className="font-mono text-sm uppercase tracking-wider text-cqi-success font-bold">✓ Resolution Inactive</h3>
          <p className="text-xs text-cqi-muted max-w-md mx-auto leading-relaxed">
            No critical capital leaks were identified across your ad signals, inventory routes, tech stacks, or search crawling nodes. Your capitalization margins are fully protected.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {priorities.map((p, idx) => (
            <div key={p.moduleKey} className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cqi-border/30 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold font-mono text-cqi-accent uppercase bg-cqi-accent-dim px-2 py-0.5 rounded border border-cqi-accent/10">
                      Priority {idx + 1}
                    </span>
                    <span className="text-[10px] font-bold font-mono text-cqi-muted uppercase">
                      {p.timeline}
                    </span>
                  </div>
                  <h3 className="text-lg font-display font-bold text-cqi-text">
                    {p.title}
                  </h3>
                </div>
                <div className="text-left sm:text-right font-mono">
                  <span className="text-[9px] text-cqi-muted uppercase block">Estimated Upside</span>
                  <span className="text-base font-bold text-cqi-success">{formatCurrency(p.estimatedImpact)}/yr</span>
                </div>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <span className="text-[9px] font-mono text-cqi-text uppercase tracking-wider font-bold block mb-1">
                    Leak Diagnostics
                  </span>
                  <p className="text-cqi-muted leading-relaxed font-body">
                    {p.whyItMatters}
                  </p>
                </div>

                <div className="border-t border-cqi-border/30 pt-4 space-y-3">
                  <span className="text-[9px] font-mono text-cqi-text uppercase tracking-wider font-bold block">
                    Execution Plan Checklist
                  </span>
                  <div className="space-y-2.5">
                    {p.actions.map((act, actIdx) => (
                      <label key={actIdx} className="flex items-start gap-3 text-cqi-muted cursor-pointer select-none">
                        <input type="checkbox" className="rounded border-cqi-border text-cqi-accent focus:ring-0 mt-0.5" />
                        <span className="font-body leading-relaxed">{act}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
