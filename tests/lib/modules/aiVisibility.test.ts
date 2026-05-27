import { describe, it, expect } from 'vitest'
import { buildAIVisibilityModule } from '../../../lib/cqi/modules/aiVisibility'
import type { NormalizedStoreData } from '../../../lib/cqi/types'

describe('Module 4: Conversational Engine Invisibility Index - buildAIVisibilityModule', () => {
  it('handles low/no schema and reviews (low indexScore)', () => {
    const normalized = {
      aiReadability: {
        productSchemaPresent: false,
        reviewSchemaPresent: false,
        orgSchemaPresent: false,
        crawlableReviews: false,
        missingSchemaTypes: ['Product', 'Review', 'Organization'],
      },
    } as unknown as NormalizedStoreData

    const output = buildAIVisibilityModule({
      normalized,
      reviews: null,
    })

    expect(output.indexScore).toBe(0)
    expect(output.schemaValid).toBe(false)
    expect(output.crawlableReviews).toBe(false)
    expect(output.missingSchemaTypes).toEqual(['Product', 'Review', 'Organization'])
    expect(output.dreamStateDollarImpact).toBe(100 * 500) // 50000
  })

  it('handles full schema coverage and crawlable review density (high indexScore)', () => {
    const normalized = {
      aiReadability: {
        productSchemaPresent: true,
        reviewSchemaPresent: true,
        orgSchemaPresent: true,
        crawlableReviews: true,
        missingSchemaTypes: [],
      },
    } as unknown as NormalizedStoreData

    const reviews = {
      reviewDensity: 1.0,
      crawlableReviews: true,
      googleAiNarrative: 'Highly visible brand',
      googleAiCitations: ['https://example.com/source'],
      perplexityAnswerSummary: 'Perplexity view',
      chatGptAnswerSummary: 'ChatGPT view',
      copilotAnswerSummary: 'Copilot view',
      geminiAnswerSummary: 'Gemini view',
      aiNarrativeConsensusLevel: 85,
      organicCompetitorDomains: ['comp1.com'],
      brandReviewSnippets: {
        positive: [{ text: 'Great product!', rating: 5, source: 'Trustpilot' }],
        negative: [{ text: 'Horrible service', rating: 1, source: 'Yelp' }]
      },
      primaryAudienceHints: ['young adults'],
      latestNewsHeadlines: [{ title: 'Brand launches new product', url: 'https://news.com', date: '2026-05-25' }]
    }

    const output = buildAIVisibilityModule({
      normalized,
      reviews,
    })

    // Schema Score = 40 + 20 + 20 = 80
    // Reviews Score = 1.0 * 15 + 5 = 20
    // Total = 100
    expect(output.indexScore).toBe(100)
    expect(output.schemaValid).toBe(true)
    expect(output.crawlableReviews).toBe(true)
    expect(output.dreamStateDollarImpact).toBe(0)
    
    // New fields assertions
    expect(output.googleAiNarrative).toBe('Highly visible brand')
    expect(output.googleAiCitations).toEqual(['https://example.com/source'])
    expect(output.perplexityAnswerSummary).toBe('Perplexity view')
    expect(output.chatGptAnswerSummary).toBe('ChatGPT view')
    expect(output.copilotAnswerSummary).toBe('Copilot view')
    expect(output.geminiAnswerSummary).toBe('Gemini view')
    expect(output.aiNarrativeConsensusLevel).toBe(85)
    expect(output.organicCompetitorDomains).toEqual(['comp1.com'])
    expect(output.brandReviewSnippets.positive[0].text).toBe('Great product!')
    expect(output.brandReviewSnippets.negative[0].text).toBe('Horrible service')
    expect(output.primaryAudienceHints).toEqual(['young adults'])
    expect(output.latestNewsHeadlines[0].title).toBe('Brand launches new product')
  })

  it('handles partial schema configurations and moderate review metrics (mid indexScore)', () => {
    const normalized = {
      aiReadability: {
        productSchemaPresent: true,
        reviewSchemaPresent: false,
        orgSchemaPresent: false,
        crawlableReviews: false,
        missingSchemaTypes: ['Review', 'Organization'],
      },
    } as unknown as NormalizedStoreData

    const reviews = {
      reviewDensity: 0.5,
      crawlableReviews: false,
    }

    const output = buildAIVisibilityModule({
      normalized,
      reviews,
    })

    // Schema Score = 40 + 0 + 0 = 40
    // Reviews Score = 0.5 * 15 + 0 = 7.5 -> rounded to 8 (so total 47.5 rounded to 48)
    // Wait, 40 + 7.5 = 47.5, Math.round(47.5) = 48
    expect(output.indexScore).toBe(48)
    expect(output.schemaValid).toBe(false)
    expect(output.crawlableReviews).toBe(false)
    expect(output.dreamStateDollarImpact).toBe((100 - 48) * 500) // 26000
  })

  it('leverages evidence-based schema overrides, consensus level, and audience/geo scores', () => {
    const normalized = {
      aiReadability: {
        productSchemaPresent: false, // overridden by schemaProduct
        reviewSchemaPresent: false, // overridden by hasReviewSchema
        orgSchemaPresent: false, // overridden by schemaOrganization
        crawlableReviews: false,
        missingSchemaTypes: ['Organization', 'Review'],
        schemaProduct: true,
        schemaOrganization: true,
        hasReviewSchema: true
      },
    } as unknown as NormalizedStoreData

    const reviews = {
      reviewDensity: 1.0,
      crawlableReviews: true,
      googleAiNarrative: 'Highly visible brand.',
      googleAiCitations: ['https://link.com'],
      perplexityAnswerSummary: 'Perplexity summary',
      chatGptAnswerSummary: 'ChatGPT summary',
      copilotAnswerSummary: 'Copilot summary',
      geminiAnswerSummary: 'Gemini summary',
      aiNarrativeConsensusLevel: 95,
      audienceAlignmentScore: 90,
      geoAlignmentScore: 85,
      audienceGeoNarrative: 'Aligned target markets.'
    }

    const output = buildAIVisibilityModule({
      normalized,
      reviews,
    })

    // Schema Score = 40 + 20 + 20 = 80
    // Reviews Score = 1.0 * 15 + 5 = 20
    // Total indexScore = 100
    expect(output.indexScore).toBe(100)
    expect(output.schemaValid).toBe(true)
    expect(output.aiNarrativeConsensusLevel).toBe(95)
    expect(output.audienceAlignmentScore).toBe(90)
    expect(output.geoAlignmentScore).toBe(85)
    expect(output.audienceGeoNarrative).toBe('Aligned target markets.')
  })
})
