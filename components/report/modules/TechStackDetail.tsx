import React from 'react'
import type { ModuleTechStackOutput } from '@/lib/cqi/types'

interface TechStackDetailProps {
  data: ModuleTechStackOutput | null
}

interface ToolMeta {
  category: string
  costTier: 'Premium' | 'Standard' | 'Commodity'
  description: string
}

// Static lookup dictionary to classify common Shopify apps detected by BuiltWith
const TOOL_METADATA: Record<string, ToolMeta> = {
  'Klaviyo': { category: 'Email & SMS Marketing', costTier: 'Premium', description: 'Advanced lifecycle automation and segment databases.' },
  'Triple Whale': { category: 'Attribution & Analytics', costTier: 'Premium', description: 'Real-time profit tracking and pixel attribution nodes.' },
  'Yotpo': { category: 'Reviews & Loyalty', costTier: 'Premium', description: 'Crawlable customer review widgets and loyalty schemes.' },
  'Gorgias': { category: 'Customer Support Console', costTier: 'Premium', description: 'Integrated ticketing desk and automated chat responses.' },
  'Recharge': { category: 'Subscription Management', costTier: 'Premium', description: 'Recurring billing cycles and variant contract engines.' },
  'Attentive': { category: 'SMS Marketing Engine', costTier: 'Premium', description: 'High-frequency broadcast lists and compliance triggers.' },
  'Hotjar': { category: 'Behavioral Analytics', costTier: 'Standard', description: 'Storefront click map tracking and screen recording logs.' },
  'Google Analytics': { category: 'Traffic Telemetry', costTier: 'Standard', description: 'Universal site traffic reports and conversion checks.' },
  'Shopify Inbox': { category: 'Customer Chat Console', costTier: 'Commodity', description: 'Baseline customer interaction chat console.' },
  'Judge.me': { category: 'Review Collection', costTier: 'Standard', description: 'Automated review collection emails and display boxes.' },
  'Loox': { category: 'Visual Review Display', costTier: 'Standard', description: 'Photo review collection pages and inline sliders.' },
}

export default function TechStackDetail({ data }: TechStackDetailProps) {
  if (!data) {
    return (
      <div className="bg-cqi-surface border border-cqi-border rounded-xl p-8 text-center text-xs text-cqi-muted/50 font-mono">
        Module data unavailable for this audit run.
      </div>
    )
  }

  const {
    detectedPremiumTools,
    estimatedAnnualSaasSpend,
    toolsUnderutilized,
    leaksExistDespiteTools,
    dreamStateDescription,
    dreamStateDollarImpact,
    leakNarrative,
  } = data

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val)
  }

  const hasPremiumTools = detectedPremiumTools.length > 0

  const getToolMeta = (name: string): ToolMeta => {
    // Default fallback if app is not in the common dictionary
    return TOOL_METADATA[name] || {
      category: 'Storefront Optimization',
      costTier: 'Standard',
      description: 'Custom app script or integration telemetry node.'
    }
  }

  return (
    <div className="space-y-6">
      {/* Banner / Header */}
      <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
        <div className="space-y-1">
          <span className="text-[10px] font-bold font-mono tracking-widest text-cqi-accent uppercase">
            MODULE 3 | SUBSCRIPTION EFFICIENCY
          </span>
          <h2 className="text-2xl font-display font-extrabold text-cqi-text">
            Tech Stack Redundancy Paradox
          </h2>
          <p className="text-xs text-cqi-muted leading-relaxed font-body">
            Auditing software overhead costs against active operational leak profiles.
          </p>
        </div>
        <div className="flex items-center gap-4 bg-cqi-surface-2 border border-cqi-border rounded-lg p-3 px-5">
          <div className="text-right">
            <span className="text-[9px] font-mono text-cqi-muted uppercase block">Telemetry Overhead</span>
            <span className="font-mono text-2xl font-bold text-cqi-text">
              {formatCurrency(estimatedAnnualSaasSpend)}/yr
            </span>
          </div>
          <div className="h-10 w-1 bg-cqi-border" />
          <div>
            <span className="text-[9px] font-mono text-cqi-muted uppercase block">Efficiency Profile</span>
            <span className={`text-xs font-mono font-bold uppercase ${leaksExistDespiteTools ? 'text-cqi-danger' : 'text-cqi-success'}`}>
              {leaksExistDespiteTools ? 'Overpaying for Leaks' : 'Optimized Stack'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Left Column: Cost Summary and Redundancy Checklist */}
        <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-6 shadow-sm">
          <div className="space-y-2">
            <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase border-b border-cqi-border/50 pb-1.5">
              SaaS Operational Overhead
            </h3>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold text-cqi-text">
                {formatCurrency(estimatedAnnualSaasSpend)}
              </span>
              <span className="text-xs text-cqi-muted uppercase font-mono">Annually</span>
            </div>
            <p className="text-[10px] text-cqi-muted leading-relaxed font-body">
              Estimated annual licensing subscription fees based on common app tier rates.
            </p>
          </div>

          {/* Underutilization Banner */}
          {toolsUnderutilized.length > 0 && (
            <div className="bg-cqi-warning-dim border border-cqi-warning/20 rounded-lg p-4 space-y-2 font-mono">
              <div className="flex items-center gap-2 text-cqi-warning font-bold text-xs uppercase tracking-wide">
                <span>▲</span> Underutilized Systems Detected
              </div>
              <p className="text-xs text-cqi-muted leading-relaxed font-body">
                Premium systems are active, yet checkout data leaks (pixel distortion) or search anomalies (missing schema LD links) suggest underutilized integrations:
              </p>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {toolsUnderutilized.map((tool, idx) => (
                  <span key={idx} className="bg-cqi-surface border border-cqi-border rounded px-2 py-0.5 text-xs font-semibold text-cqi-warning">
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          )}

          {leaksExistDespiteTools && (
            <div className="bg-cqi-danger-dim border border-cqi-danger/25 rounded-lg p-4 space-y-2 font-mono">
              <div className="flex items-center gap-2 text-cqi-danger font-bold text-xs uppercase tracking-wide">
                <span>✗</span> Telemetry Leak Warning
              </div>
              <p className="text-xs text-cqi-muted leading-relaxed font-body">
                High subscription overhead does not guarantee error-free operations. Pixel signal discrepancies (Module 1) or out-of-stock landing page redirects (Module 2) are active despite premium tooling.
              </p>
            </div>
          )}
        </div>

        {/* Right Column: Actions and Narratives */}
        <div className="space-y-6">
          <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm">
            <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
              SaaS Redundancy Analysis
            </h3>
            <p className="text-xs text-cqi-muted leading-relaxed font-body">
              {leakNarrative || "Attribution consoles and dashboard analytics apps require proper configuration to pass transactional checkbook economics directly into acquisition campaign signals. Without these synchronizations, tools represent redundant licensing costs."}
            </p>
          </div>

          <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
                Recommended Stack Actions
              </h3>
              <span className="text-[10px] font-bold font-mono text-cqi-success uppercase">
                Upside: {formatCurrency(dreamStateDollarImpact)}/yr
              </span>
            </div>
            <p className="text-xs text-cqi-muted leading-relaxed font-body">
              {dreamStateDescription}
            </p>
            <div className="border-t border-cqi-border/30 pt-4 space-y-2 text-xs">
              <label className="flex items-start gap-3 text-cqi-muted cursor-pointer select-none">
                <input type="checkbox" className="rounded border-cqi-border text-cqi-accent focus:ring-0 mt-0.5" />
                <span className="font-body leading-tight">Consolidate redundant subscriptions (e.g. review platforms and loyalty widgets).</span>
              </label>
              <label className="flex items-start gap-3 text-cqi-muted cursor-pointer select-none">
                <input type="checkbox" className="rounded border-cqi-border text-cqi-accent focus:ring-0 mt-0.5" />
                <span className="font-body leading-tight">Sync Klaviyo flow templates to automatically check variant catalog files before emailing.</span>
              </label>
              <label className="flex items-start gap-3 text-cqi-muted cursor-pointer select-none">
                <input type="checkbox" className="rounded border-cqi-border text-cqi-accent focus:ring-0 mt-0.5" />
                <span className="font-body leading-tight">Link attribution console pixel endpoints with server checkbook log triggers.</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Table of all tools */}
      <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm">
        <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
          Full App Telemetry Nodes Discovered
        </h3>

        {hasPremiumTools ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs border-collapse">
              <thead>
                <tr className="border-b border-cqi-border text-[10px] text-cqi-muted uppercase">
                  <th className="py-2.5 font-bold">App Name</th>
                  <th className="py-2.5 font-bold">Category</th>
                  <th className="py-2.5 font-bold text-center">Cost Tier</th>
                  <th className="py-2.5 font-bold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cqi-border/50 text-cqi-text">
                {detectedPremiumTools.map((name, idx) => {
                  const meta = getToolMeta(name)
                  const isUnderutilized = toolsUnderutilized.includes(name)
                  return (
                    <tr key={idx} className="hover:bg-cqi-surface-2 transition-colors">
                      <td className="py-3 font-semibold text-cqi-text">{name}</td>
                      <td className="py-3 text-cqi-muted">{meta.category}</td>
                      <td className="py-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          meta.costTier === 'Premium' 
                            ? 'bg-cqi-accent-dim text-cqi-accent border border-cqi-accent/10' 
                            : meta.costTier === 'Standard'
                              ? 'bg-cqi-surface-3 text-cqi-muted'
                              : 'bg-cqi-surface-2 text-cqi-text-faint'
                        }`}>
                          {meta.costTier}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {isUnderutilized ? (
                          <span className="text-[10px] font-semibold text-cqi-warning uppercase bg-cqi-warning-dim px-1.5 py-0.5 rounded border border-cqi-warning/10">
                            Underutilized
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-cqi-success uppercase bg-cqi-success-dim px-1.5 py-0.5 rounded border border-cqi-success/10">
                            Active
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-cqi-surface-2 border border-cqi-border rounded-lg p-8 text-center text-xs text-cqi-muted/50 italic">
            No premium storefront tools were discovered on this domain.
          </div>
        )}
      </div>
    </div>
  )
}
