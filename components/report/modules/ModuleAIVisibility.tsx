import React, { useState } from 'react'
import type { ModuleAIVisibilityOutput } from '@/lib/cqi/types'

type ModuleAIVisibilityProps = {
  data: ModuleAIVisibilityOutput
  dataMode: 'full' | 'partial' | 'simulated'
}

export default function ModuleAIVisibility({ data, dataMode }: ModuleAIVisibilityProps) {
  const {
    indexScore,
    schemaValid,
    crawlableReviews,
    missingSchemaTypes,
    dreamStateDescription,
    dreamStateDollarImpact,
    googleAiNarrative,
    googleAiCitations,
    perplexityAnswerSummary,
    chatGptAnswerSummary,
    copilotAnswerSummary,
    geminiAnswerSummary,
    aiNarrativeConsensusLevel,
    organicCompetitorDomains,
    brandReviewSnippets,
    primaryAudienceHints,
    latestNewsHeadlines,
  } = data

  const [activeTab, setActiveTab] = useState<'google' | 'perplexity' | 'chatgpt' | 'copilot' | 'gemini'>('google')

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val)
  }

  // Visual highlights based on visibility score
  const isHigh = indexScore >= 70
  const isLow = indexScore < 40
  
  const scoreColorClass = isHigh 
    ? 'text-cqi-success' 
    : isLow 
      ? 'text-cqi-danger' 
      : 'text-cqi-warning'

  const borderAlertClass = isLow 
    ? 'border-cqi-danger/30' 
    : 'border-cqi-border'

  // Tabs config
  const tabs = [
    { id: 'google', label: 'Google AI Mode', content: googleAiNarrative, active: !!googleAiNarrative },
    { id: 'perplexity', label: 'Perplexity', content: perplexityAnswerSummary, active: !!perplexityAnswerSummary },
    { id: 'chatgpt', label: 'ChatGPT', content: chatGptAnswerSummary, active: !!chatGptAnswerSummary },
    { id: 'copilot', label: 'Copilot', content: copilotAnswerSummary, active: !!copilotAnswerSummary },
    { id: 'gemini', label: 'Gemini', content: geminiAnswerSummary, active: !!geminiAnswerSummary }
  ] as const

  const activeTabContent = tabs.find(t => t.id === activeTab)?.content || 'No response captured from this AI engine.'

  return (
    <div className={`bg-cqi-surface border rounded-xl p-6 space-y-6 ${borderAlertClass}`}>
      {/* Header section */}
      <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-cqi-border/55 pb-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.18em] text-cqi-muted uppercase">
            MODULE 4 — CONVERSATIONAL ENGINE INVISIBILITY INDEX
          </p>
          <h2 className="mt-1 text-2xl font-display font-bold text-cqi-text">AI Visibility</h2>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          {dataMode === 'simulated' && (
            <span className="inline-flex items-center rounded bg-cqi-warning-dim border border-cqi-warning/20 px-2.5 py-1 text-[9px] font-medium font-mono text-cqi-warning uppercase tracking-wider">
              Simulation Mode
            </span>
          )}
          {schemaValid ? (
            <span className="inline-flex items-center rounded bg-cqi-success-dim border border-cqi-success/20 px-2.5 py-1 text-[9px] font-medium font-mono text-cqi-success uppercase tracking-wider">
              Core Schema Valid
            </span>
          ) : (
            <span className="inline-flex items-center rounded bg-cqi-danger-dim border border-cqi-danger/20 px-2.5 py-1 text-[9px] font-medium font-mono text-cqi-danger uppercase tracking-wider">
              Schema Missing
            </span>
          )}
        </div>
      </header>

      {/* Simulation Banner */}
      {dataMode === 'simulated' && (
        <div className="bg-cqi-warning-dim/40 border border-cqi-warning/25 rounded-lg p-3 text-xs text-cqi-muted font-mono leading-relaxed">
          <span className="text-cqi-warning font-semibold">▲ NOTICE:</span> AI visibility score is estimated due to missing direct crawling credentials. Schema and review states are simulated.
        </div>
      )}

      {/* Grid: Stats & Opportunity */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Left Column: Index & Consensus */}
        <section className="space-y-4">
          <h3 className="text-xs font-semibold tracking-[0.16em] text-cqi-muted uppercase">
            CURRENT STATE
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-[10px] text-cqi-muted uppercase tracking-wider mb-1">Visibility Index Score</div>
              <div className={`font-mono text-4xl font-bold ${scoreColorClass}`}>
                {indexScore}/100
              </div>
            </div>
            <div>
              <div className="text-[10px] text-cqi-muted uppercase tracking-wider mb-1">Cross-AI Consensus</div>
              <div className="font-mono text-4xl font-bold text-cqi-text">
                {aiNarrativeConsensusLevel}%
              </div>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-cqi-border/30 pt-4">
            <div className="flex items-center justify-between py-1.5 border-b border-cqi-border/30 last:border-b-0">
              <span className="text-xs text-cqi-muted">Core Schema Configuration</span>
              <span className={`font-mono text-xs font-semibold uppercase ${schemaValid ? 'text-cqi-success' : 'text-cqi-danger'}`}>
                {schemaValid ? 'Valid' : 'Incomplete'}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-cqi-border/30 last:border-b-0">
              <span className="text-xs text-cqi-muted">Conversational Crawlability</span>
              <span className={`font-mono text-xs font-semibold uppercase ${crawlableReviews ? 'text-cqi-success' : 'text-cqi-warning'}`}>
                {crawlableReviews ? 'Crawlable' : 'Blocked / Thin'}
              </span>
            </div>
            
            {missingSchemaTypes.length > 0 && (
              <div className="bg-cqi-surface-2 border border-cqi-border rounded p-3 space-y-1.5 font-mono text-[11px]">
                <span className="text-cqi-muted uppercase font-bold tracking-wide">Missing Schema Tags:</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {missingSchemaTypes.map((type, idx) => (
                    <span key={idx} className="bg-cqi-surface-3 border border-cqi-border rounded px-2 py-0.5 text-cqi-warning">
                      {type}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right Column: Opportunity & Dream State */}
        <section className="space-y-4 border-t border-cqi-border/30 pt-6 md:border-t-0 md:pt-0 md:border-l md:border-cqi-border/30 md:pl-6 flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="text-xs font-semibold tracking-[0.16em] text-cqi-muted uppercase">
              DREAM STATE
            </h3>
            <p className="text-xs md:text-sm text-cqi-muted leading-relaxed font-body">
              {dreamStateDescription}
            </p>
          </div>

          <div className="bg-cqi-surface-2 border border-cqi-border rounded-lg p-4">
            <p className="text-[10px] text-cqi-muted uppercase tracking-wider mb-1 font-mono">
              Potential Annual Upside (AI Optimization)
            </p>
            <p className="font-mono text-2xl font-bold text-cqi-success">
              {formatCurrency(dreamStateDollarImpact)}/yr
            </p>
            <p className="text-[9px] text-cqi-muted mt-1 leading-normal font-body">
              Estimated incremental revenue opportunity unlocked by enabling direct brand attribution and rich snippet recommendations in chat-based engines.
            </p>
          </div>
        </section>
      </div>

      {/* Multi-AI Narrative tabs */}
      <section className="space-y-3 border-t border-cqi-border/30 pt-6">
        <h3 className="text-xs font-semibold tracking-[0.16em] text-cqi-muted uppercase">
          AI Engine PR Narratives
        </h3>
        
        {/* Tab Buttons */}
        <div className="flex flex-wrap gap-1.5 border-b border-cqi-border/30 pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded text-xs font-mono border transition-all ${
                activeTab === tab.id
                  ? 'bg-cqi-text text-cqi-surface border-cqi-text font-bold'
                  : 'bg-cqi-surface-2 text-cqi-muted border-cqi-border hover:text-cqi-text'
              }`}
            >
              {tab.label} {!tab.active && '○'}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="bg-cqi-surface-2 border border-cqi-border rounded-lg p-4 min-h-[100px] flex flex-col justify-between">
          <p className="text-xs text-cqi-text font-body leading-relaxed whitespace-pre-line italic">
            &quot;{activeTabContent}&quot;
          </p>
          {activeTab === 'google' && googleAiCitations.length > 0 && (
            <div className="mt-4 pt-3 border-t border-cqi-border/30">
              <span className="text-[10px] uppercase font-bold text-cqi-muted tracking-wider block mb-1">Citations & References:</span>
              <ul className="text-[11px] font-mono text-cqi-muted space-y-1 list-disc list-inside">
                {googleAiCitations.slice(0, 4).map((url, idx) => (
                  <li key={idx} className="truncate">
                    <a href={url} target="_blank" rel="noopener noreferrer" className="hover:underline text-cqi-text/80">
                      {url}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Reviews Ledger (Positive vs Negative) */}
      <section className="space-y-3 border-t border-cqi-border/30 pt-6">
        <h3 className="text-xs font-semibold tracking-[0.16em] text-cqi-muted uppercase">
          Customer Quality Review Ledger (From Search AI Mode)
        </h3>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Positive Reviews */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-cqi-success uppercase tracking-wider flex items-center gap-1.5">
              <span>●</span> Positive Customer Sentiment (Max 4)
            </h4>
            <div className="space-y-2">
              {brandReviewSnippets?.positive && brandReviewSnippets.positive.length > 0 ? (
                brandReviewSnippets.positive.map((rev, idx) => (
                  <div key={idx} className="bg-cqi-surface-2 border border-cqi-border rounded p-3 text-xs space-y-2">
                    <p className="text-cqi-text font-body leading-normal italic">&quot;{rev.text}&quot;</p>
                    <div className="flex justify-between items-center text-[10px] font-mono text-cqi-muted">
                      <span>Source: {rev.source}</span>
                      {rev.rating && <span className="text-cqi-success">★ {rev.rating}/5</span>}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-cqi-muted font-mono italic">No distinct positive reviews found in SERP context.</p>
              )}
            </div>
          </div>

          {/* Negative Reviews */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-cqi-danger uppercase tracking-wider flex items-center gap-1.5">
              <span>●</span> Negative Customer Sentiment (Max 4)
            </h4>
            <div className="space-y-2">
              {brandReviewSnippets?.negative && brandReviewSnippets.negative.length > 0 ? (
                brandReviewSnippets.negative.map((rev, idx) => (
                  <div key={idx} className="bg-cqi-surface-2 border border-cqi-border rounded p-3 text-xs space-y-2">
                    <p className="text-cqi-text font-body leading-normal italic">&quot;{rev.text}&quot;</p>
                    <div className="flex justify-between items-center text-[10px] font-mono text-cqi-muted">
                      <span>Source: {rev.source}</span>
                      {rev.rating && <span className="text-cqi-danger">★ {rev.rating}/5</span>}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-cqi-muted font-mono italic">No distinct negative reviews found in SERP context.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Target Audience & Latest Events */}
      <section className="space-y-3 border-t border-cqi-border/30 pt-6">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Target Audience */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold tracking-[0.16em] text-cqi-muted uppercase">
              Target Audience Demographics
            </h3>
            <div className="bg-cqi-surface-2 border border-cqi-border rounded-lg p-4 space-y-2 font-mono text-xs">
              <span className="text-cqi-muted uppercase font-bold tracking-wide block mb-1">Identified Segments:</span>
              <ul className="space-y-1.5 list-disc list-inside">
                {primaryAudienceHints.map((hint, idx) => (
                  <li key={idx} className="text-cqi-text">
                    {hint}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Latest News */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold tracking-[0.16em] text-cqi-muted uppercase">
              Latest Brand Events & News
            </h3>
            <div className="bg-cqi-surface-2 border border-cqi-border rounded-lg p-4 space-y-2 font-mono text-xs">
              <span className="text-cqi-muted uppercase font-bold tracking-wide block mb-1">Recent Articles:</span>
              {latestNewsHeadlines.length > 0 ? (
                <ul className="space-y-2">
                  {latestNewsHeadlines.slice(0, 3).map((item, idx) => (
                    <li key={idx} className="border-b border-cqi-border/30 pb-2 last:border-0 last:pb-0">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cqi-text font-semibold hover:underline block truncate"
                      >
                        {item.title}
                      </a>
                      <span className="text-[10px] text-cqi-muted block mt-0.5">{item.date}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-cqi-muted italic">No recent news headlines detected.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Competitors domains discovered */}
      {organicCompetitorDomains.length > 0 && (
        <section className="space-y-3 border-t border-cqi-border/30 pt-6">
          <h3 className="text-xs font-semibold tracking-[0.16em] text-cqi-muted uppercase">
            Discovered Competitor Domains
          </h3>
          <div className="flex flex-wrap gap-2">
            {organicCompetitorDomains.slice(0, 8).map((domainName, idx) => (
              <span
                key={idx}
                className="bg-cqi-surface-2 border border-cqi-border rounded px-3 py-1 text-xs font-mono text-cqi-text"
              >
                {domainName}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
