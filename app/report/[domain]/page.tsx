'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import ExecutiveSummary from '@/components/report/ExecutiveSummary'
import BrandOverview from '@/components/report/BrandOverview'
import ModuleTabs from '@/components/report/ModuleTabs'
import AdSignalDetail from '@/components/report/modules/AdSignalDetail'
import StockoutDetail from '@/components/report/modules/StockoutDetail'
import TechStackDetail from '@/components/report/modules/TechStackDetail'
import AiVisibilityDetail from '@/components/report/modules/AiVisibilityDetail'
import ValuationDetail from '@/components/report/modules/ValuationDetail'
import ResolutionPlanDetail from '@/components/report/modules/ResolutionPlanDetail'
import CompetitiveBenchmark from '@/components/competitive/CompetitiveBenchmark'
import type { NormalizedAuditResult } from '@/lib/cqi/types'

export default function ReportPage() {
  const params = useParams()
  const domainParam = params?.domain as string

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [report, setReport] = useState<NormalizedAuditResult | null>(null)
  const [pdfDownloading, setPdfDownloading] = useState(false)
  const [pdfError, setPdfError] = useState('')
  const [selectedTab, setSelectedTab] = useState<string>('ad-signal')

  const handleDownloadPdf = async (domain: string) => {
    try {
      setPdfDownloading(true)
      setPdfError('')
      const res = await fetch('/api/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain }),
      })

      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.error || 'Failed to generate PDF.')
      }

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)

      const a = document.createElement('a')
      a.href = url
      a.download = `cqi-${domain}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (err: unknown) {
      console.error('[PDF Export Error]', err)
      const errorObj = err as Error
      setPdfError(errorObj.message || 'Error downloading PDF.')
    } finally {
      setPdfDownloading(false)
    }
  }

  useEffect(() => {
    if (!domainParam) return

    const fetchReport = async () => {
      try {
        setLoading(true)
        setError('')
        const response = await fetch(`/api/report?domain=${encodeURIComponent(domainParam)}`)

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error(`No audit report found for: ${domainParam}. Please run a diagnostic from the home page first.`)
          }
          const errData = await response.json()
          throw new Error(errData.error || 'Failed to fetch the diagnostic report.')
        }

        const data = (await response.json()) as NormalizedAuditResult
        setReport(data)
      } catch (err: unknown) {
        const errorObj = err as Error
        console.error('[Fetch Report Error]', errorObj)
        setError(errorObj.message || 'Connection error.')
      } finally {
        setLoading(false)
      }
    }

    fetchReport()
  }, [domainParam])

  return (
    <div className="space-y-8">
      {/* Navigation Header */}
      <nav className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-cqi-border pb-6 gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-mono text-cqi-muted hover:text-cqi-accent transition-colors"
        >
          <span>←</span> <span>Back to Intake Console</span>
        </Link>

        {/* Action Buttons */}
        {!loading && !error && report && (
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/resolution/${encodeURIComponent(domainParam)}`}
              className="inline-flex items-center justify-center rounded-md bg-cqi-surface-2 border border-cqi-border text-xs font-semibold px-4 py-2 hover:bg-cqi-surface-3 transition-colors text-cqi-text"
            >
              Resolution Protocol
            </Link>
            <button
              onClick={() => handleDownloadPdf(domainParam)}
              disabled={pdfDownloading}
              className="inline-flex items-center justify-center rounded-md bg-cqi-accent text-cqi-text-inverse text-xs font-semibold px-4 py-2 hover:bg-[color:var(--color-accent-hover)] transition-colors disabled:opacity-50"
            >
              {pdfDownloading ? 'Exporting PDF...' : 'Download PDF'}
            </button>
          </div>
        )}

        <span className="font-mono text-[10px] text-cqi-muted uppercase">
          SECURE CHANNEL // REPORT VIEW
        </span>
      </nav>

      {pdfError && (
        <div className="bg-cqi-surface border border-cqi-danger/20 rounded-md p-3 text-xs text-cqi-danger font-mono">
          [PDF Error]: {pdfError}
        </div>
      )}

      {loading && (
        <div className="space-y-6 animate-pulse py-12 text-center font-mono text-sm text-cqi-muted">
          <p className="text-cqi-accent animate-pulse">● Loading Secure Diagnostic Audit...</p>
          <div className="h-64 bg-cqi-surface border border-cqi-border rounded-xl"></div>
        </div>
      )}

      {error && (
        <div className="bg-cqi-surface border border-cqi-danger/20 rounded-xl p-8 text-center space-y-4 max-w-xl mx-auto py-12">
          <h4 className="text-sm uppercase font-mono tracking-widest text-cqi-danger font-bold">Report Unavailable</h4>
          <p className="text-xs text-cqi-muted leading-relaxed">{error}</p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-md bg-cqi-accent text-cqi-text-inverse text-xs font-semibold px-4 py-2.5 hover:bg-[color:var(--color-accent-hover)] transition-colors"
            >
              Go to Intake Console
            </Link>
          </div>
        </div>
      )}

      {!loading && !error && report && (
        <div className="space-y-8 animate-fadeIn">
          {/* Brand Overview Section */}
          <section>
            <BrandOverview result={report} />
          </section>

          {/* Key Metrics Row */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-cqi-surface border border-cqi-border p-4 rounded-xl shadow-sm">
              <div className="text-[10px] font-semibold text-cqi-muted uppercase tracking-wider font-mono">Category</div>
              <div className="mt-1.5 text-base font-bold text-cqi-text font-display">
                {report.brandOverview?.category || report.sliders.vertical}
              </div>
            </div>
            <div className="bg-cqi-surface border border-cqi-border p-4 rounded-xl shadow-sm">
              <div className="text-[10px] font-semibold text-cqi-muted uppercase tracking-wider font-mono">Niche</div>
              <div className="mt-1.5 text-sm font-semibold text-cqi-text truncate" title={report.brandOverview?.niche || 'N/A'}>
                {report.brandOverview?.niche || 'N/A'}
              </div>
            </div>
            <div className="bg-cqi-surface border border-cqi-border p-4 rounded-xl shadow-sm">
              <div className="text-[10px] font-semibold text-cqi-muted uppercase tracking-wider font-mono">Primary Audience</div>
              <div className="mt-1.5 text-sm font-semibold text-cqi-text truncate" title={report.brandOverview?.primaryAudience || 'N/A'}>
                {report.brandOverview?.primaryAudience || 'N/A'}
              </div>
            </div>
            <div className="bg-cqi-surface border border-cqi-border p-4 rounded-xl shadow-sm">
              <div className="text-[10px] font-semibold text-cqi-muted uppercase tracking-wider font-mono">Est. Annual Revenue</div>
              <div className="mt-1.5 text-base font-bold text-cqi-text font-mono">
                ${report.valuation.annualRevenue.toLocaleString()}
              </div>
            </div>
            <div className="bg-cqi-surface border border-cqi-border p-4 rounded-xl shadow-sm">
              <div className="text-[10px] font-semibold text-cqi-muted uppercase tracking-wider font-mono">CQI Index</div>
              <div className="mt-1.5 text-base font-bold text-cqi-accent flex items-baseline gap-1">
                <span>{report.cqi.grade}/100</span>
                <span className="text-[9px] text-cqi-muted font-mono uppercase font-normal">({report.cqi.label})</span>
              </div>
            </div>
          </section>

          {/* Module Tabs Navigation */}
          <section className="pt-2">
            <ModuleTabs selectedTab={selectedTab} onTabChange={setSelectedTab} />
          </section>

          {/* Executive Summary Section */}
          <section>
            <ExecutiveSummary result={report} />
          </section>

          {/* Competitive Shadow Benchmark */}
          {report.modules.competitorBenchmark && (
            <section>
              <CompetitiveBenchmark
                primaryDomain={report.store.domain}
                primaryCQI={report.cqi}
                primaryValuation={report.valuation}
                primaryAiVisibilityIndex={report.modules.aiVisibility?.indexScore ?? null}
                primaryActiveAdsTotal={
                  report.store.quantitativeMetrics.activeMetaAds +
                  report.store.quantitativeMetrics.activeGoogleAds
                }
                competitor={report.modules.competitorBenchmark}
              />
            </section>
          )}

          {/* Diagnostic Modules Grid */}
          <section className="space-y-6">
            <h3 className="text-xs font-mono font-bold tracking-[0.2em] text-cqi-accent uppercase border-b border-cqi-border/50 pb-2">
              DIAGNOSTIC ANALYSIS MODULES
            </h3>

            <div className="space-y-6">
              {selectedTab === 'ad-signal' && (
                <AdSignalDetail data={report.modules.adSignal} sliders={report.sliders} />
              )}
              {selectedTab === 'stockout' && (
                <StockoutDetail data={report.modules.stockout} />
              )}
              {selectedTab === 'tech-stack' && (
                <TechStackDetail data={report.modules.techStack} />
              )}
              {selectedTab === 'ai-visibility' && (
                <AiVisibilityDetail data={report.modules.aiVisibility} dataMode={report.dataMode} />
              )}
              {selectedTab === 'valuation' && (
                <ValuationDetail data={report.modules.valuation} />
              )}
              {selectedTab === 'resolution' && (
                <ResolutionPlanDetail modules={report.modules} />
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
