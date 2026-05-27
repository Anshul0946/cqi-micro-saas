import React, { useState } from 'react'
import type { ModuleAIVisibilityOutput } from '@/lib/cqi/types'

interface AiVisibilityDetailProps {
  data: ModuleAIVisibilityOutput | null
  dataMode: 'full' | 'partial' | 'simulated'
}

export default function AiVisibilityDetail({ data, dataMode }: AiVisibilityDetailProps) {
  const [activeEngine, setActiveEngine] = useState<'google' | 'perplexity' | 'chatgpt' | 'copilot' | 'gemini'>('google')

  if (!data) {
    return (
      <div className="bg-cqi-surface border border-cqi-border rounded-xl p-8 text-center text-xs text-cqi-muted/50 font-mono">
        Module data unavailable for this audit run.
      </div>
    )
  }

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
    audienceAlignmentScore = 75,
    geoAlignmentScore = 80,
    audienceGeoNarrative = '',
    hasAiOverview = true,
  } = data

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val)
  }

  const engineTabs = [
    { id: 'google', label: 'Google AI Mode', content: googleAiNarrative, active: !!googleAiNarrative },
    { id: 'perplexity', label: 'Perplexity', content: perplexityAnswerSummary, active: !!perplexityAnswerSummary },
    { id: 'chatgpt', label: 'ChatGPT', content: chatGptAnswerSummary, active: !!chatGptAnswerSummary },
    { id: 'copilot', label: 'Copilot', content: copilotAnswerSummary, active: !!copilotAnswerSummary },
    { id: 'gemini', label: 'Gemini', content: geminiAnswerSummary, active: !!geminiAnswerSummary }
  ] as const

  const activeContent = engineTabs.find((t) => t.id === activeEngine)?.content || 'No description retrieved from engine.'

  const isLow = indexScore < 45
  const isHigh = indexScore >= 75
  const scoreColor = isHigh ? 'text-cqi-success' : isLow ? 'text-cqi-danger' : 'text-cqi-warning'

  return (
    <div className="space-y-6">
      {/* Banner / Header */}
      <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
        <div className="space-y-1">
          <span className="text-[10px] font-bold font-mono tracking-widest text-cqi-accent uppercase">
            MODULE 4 | CONVERSATIONAL VISIBILITY
          </span>
          <h2 className="text-2xl font-display font-extrabold text-cqi-text">
            AI Visibility & Index Coverage
          </h2>
          <p className="text-xs text-cqi-muted leading-relaxed font-body">
            Auditing brand indexing depth, citation coverage, and retrieval accuracy across LLM search layers.
          </p>
        </div>
        <div className="flex items-center gap-4 bg-cqi-surface-2 border border-cqi-border rounded-lg p-3 px-5">
          <div className="text-right">
            <span className="text-[9px] font-mono text-cqi-muted uppercase block">Visibility Index</span>
            <span className={`font-mono text-2xl font-bold ${scoreColor}`}>{indexScore}/100</span>
          </div>
          <div className="h-10 w-1 bg-cqi-border" />
          <div>
            <span className="text-[9px] font-mono text-cqi-muted uppercase block">Index Status</span>
            <span className={`text-xs font-mono font-bold uppercase ${isHigh ? 'text-cqi-success' : isLow ? 'text-cqi-danger' : 'text-cqi-warning'}`}>
              {isHigh ? 'Optimized' : isLow ? 'Invisible' : 'Partial Coverage'}
            </span>
          </div>
        </div>
      </div>

      {dataMode === 'simulated' && (
        <div className="bg-cqi-warning-dim border border-cqi-warning/20 rounded-lg p-3.5 text-xs text-cqi-muted font-mono leading-relaxed">
          <span className="text-cqi-warning font-semibold">▲ NOTICE:</span> AI visibility index is estimated due to missing custom API keys. Schema markup is simulated.
        </div>
      )}

      {!hasAiOverview && (
        <div className="bg-cqi-danger-dim border border-cqi-danger/20 rounded-lg p-3.5 text-xs text-cqi-danger font-mono">
          <strong>Notice:</strong> Google AI Overview currently returned zero direct brand summaries. Conversational visibility score is low due to index missing.
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Left: Score Metrics & Schema Verification */}
        <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-6 shadow-sm">
          <div className="space-y-4">
            <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase border-b border-cqi-border/50 pb-1.5">
              Crawlability & Consensus Indicators
            </h3>
            <div className="grid grid-cols-2 gap-4 font-mono text-xs">
              <div className="bg-cqi-surface-2 border border-cqi-border rounded p-3 text-center">
                <span className="text-[10px] text-cqi-muted block uppercase">Cross-AI Consensus</span>
                <span className="text-lg font-bold text-cqi-text mt-1 block">
                  {aiNarrativeConsensusLevel}%
                </span>
              </div>
              <div className="bg-cqi-surface-2 border border-cqi-border rounded p-3 text-center">
                <span className="text-[10px] text-cqi-muted block uppercase">Reviews Indexing</span>
                <span className={`text-lg font-bold mt-1 block ${crawlableReviews ? 'text-cqi-success' : 'text-cqi-warning'}`}>
                  {crawlableReviews ? 'Crawlable' : 'Blocked'}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
              JSON-LD Structured Schema Verification
            </h3>
            
            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className={`p-2 px-3 rounded border flex items-center justify-between ${schemaValid ? 'bg-cqi-success-dim/40 border-cqi-success/20 text-cqi-success' : 'bg-cqi-surface-2 border-cqi-border text-cqi-muted'}`}>
                <span>Product Schema</span>
                <span>{schemaValid ? '✓' : '○'}</span>
              </div>
              <div className={`p-2 px-3 rounded border flex items-center justify-between ${schemaValid ? 'bg-cqi-success-dim/40 border-cqi-success/20 text-cqi-success' : 'bg-cqi-surface-2 border-cqi-border text-cqi-muted'}`}>
                <span>Organization schema</span>
                <span>{schemaValid ? '✓' : '○'}</span>
              </div>
              <div className="p-2 px-3 rounded border border-cqi-border bg-cqi-surface-2 text-cqi-muted flex items-center justify-between">
                <span>FAQ Schema Markup</span>
                <span>○</span>
              </div>
              <div className={`p-2 px-3 rounded border flex items-center justify-between ${crawlableReviews ? 'bg-cqi-success-dim/40 border-cqi-success/20 text-cqi-success' : 'bg-cqi-surface-2 border-cqi-border text-cqi-muted'}`}>
                <span>Review schema</span>
                <span>{crawlableReviews ? '✓' : '○'}</span>
              </div>
            </div>

            {missingSchemaTypes.length > 0 && (
              <div className="bg-cqi-surface-2 border border-cqi-border rounded-lg p-3 space-y-1.5 font-mono text-[10px] text-cqi-muted">
                <span className="font-bold text-cqi-text uppercase">Missing Structured Metadata tags:</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {missingSchemaTypes.map((type, idx) => (
                    <span key={idx} className="bg-cqi-surface-3 border border-cqi-border rounded px-2 py-0.5 text-cqi-danger font-semibold">
                      {type}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Audience and Geo Alignment */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase border-b border-cqi-border/50 pb-1.5">
              Audience & Geo Alignment Index
            </h3>
            <div className="grid grid-cols-2 gap-4 font-mono text-xs">
              <div className="bg-cqi-surface-2 border border-cqi-border rounded p-3 text-center">
                <span className="text-[10px] text-cqi-muted block uppercase">Audience Alignment</span>
                <span className="text-base font-bold text-cqi-accent mt-1 block">
                  {audienceAlignmentScore}%
                </span>
              </div>
              <div className="bg-cqi-surface-2 border border-cqi-border rounded p-3 text-center">
                <span className="text-[10px] text-cqi-muted block uppercase">Geo Alignment</span>
                <span className="text-base font-bold text-cqi-accent mt-1 block">
                  {geoAlignmentScore}%
                </span>
              </div>
            </div>
            {audienceGeoNarrative && (
              <p className="text-[11px] text-cqi-muted leading-relaxed font-body">
                {audienceGeoNarrative}
              </p>
            )}
          </div>
        </div>

        {/* Right: Engine specific Answer tabs */}
        <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
              Search Console AI Answers
            </h3>
            <div className="flex flex-wrap gap-1 border-b border-cqi-border/30 pb-2">
              {engineTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveEngine(tab.id)}
                  className={`px-2.5 py-1 rounded text-[10px] font-mono border transition-all ${
                    activeEngine === tab.id
                      ? 'bg-cqi-text text-cqi-surface border-cqi-text font-bold'
                      : 'bg-cqi-surface-2 text-cqi-muted border-cqi-border hover:text-cqi-text'
                  }`}
                >
                  {tab.label} {!tab.active && '○'}
                </button>
              ))}
            </div>
            
            <div className="bg-cqi-surface-2 border border-cqi-border rounded-lg p-3 min-h-[120px] flex flex-col justify-between">
              <p className="text-xs text-cqi-text font-body leading-relaxed whitespace-pre-line italic">
                &quot;{activeContent}&quot;
              </p>
              {activeEngine === 'google' && googleAiCitations.length > 0 && (
                <div className="mt-3 pt-3 border-t border-cqi-border/30 font-mono text-[9px] text-cqi-muted">
                  <span className="font-bold text-cqi-text uppercase block mb-1">Index citations:</span>
                  <div className="space-y-1 truncate">
                    {googleAiCitations.slice(0, 3).map((link, idx) => (
                      <a key={idx} href={link} target="_blank" rel="noopener noreferrer" className="hover:underline block text-cqi-accent truncate">
                        {link}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-cqi-surface-2 border border-cqi-border rounded-lg p-4 space-y-2 mt-4">
            <div className="flex justify-between items-center font-mono">
              <span className="text-[10px] text-cqi-muted uppercase">Potential AI Reclaim</span>
              <span className="text-sm font-bold text-cqi-success">{formatCurrency(dreamStateDollarImpact)}/yr</span>
            </div>
            <p className="text-[9px] text-cqi-muted leading-relaxed font-body">
              {dreamStateDescription}
            </p>
          </div>
        </div>
      </div>

      {/* Customer Review Sentiment Ledger */}
      <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm">
        <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
          Conversational Reviews Index Ledger
        </h3>
        <div className="grid gap-6 md:grid-cols-2">
          {/* Positive */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-mono font-bold text-cqi-success uppercase flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-cqi-success" />
              Positive Mentions Indexed
            </h4>
            <div className="space-y-2">
              {brandReviewSnippets?.positive && brandReviewSnippets.positive.length > 0 ? (
                brandReviewSnippets.positive.slice(0, 4).map((item, idx) => (
                  <div key={idx} className="bg-cqi-surface-2 border border-cqi-border rounded p-3 text-xs font-body space-y-1">
                    <p className="italic text-cqi-text leading-normal">&quot;{item.text}&quot;</p>
                    <div className="flex justify-between text-[9px] font-mono text-cqi-muted pt-1">
                      <span>Source: {item.source || 'SERP'}</span>
                      {item.rating && <span className="text-cqi-success">★ {item.rating}</span>}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-cqi-muted font-mono italic">No positive customer reviews indexed.</p>
              )}
            </div>
          </div>

          {/* Negative */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-mono font-bold text-cqi-danger uppercase flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-cqi-danger" />
              Negative Mentions Indexed
            </h4>
            <div className="space-y-2">
              {brandReviewSnippets?.negative && brandReviewSnippets.negative.length > 0 ? (
                brandReviewSnippets.negative.slice(0, 4).map((item, idx) => (
                  <div key={idx} className="bg-cqi-surface-2 border border-cqi-border rounded p-3 text-xs font-body space-y-1">
                    <p className="italic text-cqi-text leading-normal">&quot;{item.text}&quot;</p>
                    <div className="flex justify-between text-[9px] font-mono text-cqi-muted pt-1">
                      <span>Source: {item.source || 'SERP'}</span>
                      {item.rating && <span className="text-cqi-danger">★ {item.rating}</span>}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-cqi-muted font-mono italic">No negative customer reviews indexed.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Competitors Discovered */}
        {organicCompetitorDomains.length > 0 && (
          <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm">
            <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
              Discovered Organic Competitors (SERP Discovery)
            </h3>
            <div className="flex flex-wrap gap-2">
              {organicCompetitorDomains.slice(0, 8).map((comp, idx) => (
                <span key={idx} className="bg-cqi-surface-2 border border-cqi-border rounded px-3 py-1 text-xs font-mono text-cqi-text">
                  {comp}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Primary Audience Segment and News Articles */}
        <div className="bg-cqi-surface border border-cqi-border rounded-xl p-6 space-y-4 shadow-sm">
          <h3 className="text-xs font-bold font-mono tracking-wider text-cqi-text uppercase">
            Identified Brand Segments
          </h3>
          <div className="grid grid-cols-2 gap-4 text-xs font-mono text-cqi-muted">
            <div className="space-y-1 bg-cqi-surface-2 border border-cqi-border rounded p-3">
              <span className="text-[10px] text-cqi-text uppercase font-bold tracking-wide">Target Demographics</span>
              <ul className="space-y-1.5 list-disc list-inside mt-2 text-[11px] leading-relaxed">
                {primaryAudienceHints.slice(0, 3).map((item, idx) => (
                  <li key={idx} className="truncate" title={item}>{item}</li>
                ))}
              </ul>
            </div>
            
            <div className="space-y-1 bg-cqi-surface-2 border border-cqi-border rounded p-3">
              <span className="text-[10px] text-cqi-text uppercase font-bold tracking-wide">Recent News Events</span>
              {latestNewsHeadlines.length > 0 ? (
                <div className="space-y-1.5 mt-2 text-[10px] truncate">
                  {latestNewsHeadlines.slice(0, 2).map((item, idx) => (
                    <a key={idx} href={item.url} target="_blank" rel="noopener noreferrer" className="block hover:underline truncate text-cqi-accent" title={item.title}>
                      • {item.title}
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] italic mt-2">No news items indexed.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
