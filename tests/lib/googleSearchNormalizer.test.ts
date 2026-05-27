import { describe, it, expect, vi } from 'vitest'
import { normalizeGoogleAiResult, getFallbackGoogleAiContext } from '@/lib/data/apify/googleSearch'

// Mock the AI model client so we don't hit integrate.api.nvidia.com
vi.mock('@/lib/data/nim/client', () => ({
  callAIModel: vi.fn(() =>
    Promise.resolve(
      JSON.stringify({
        estimatedGrossMargin: 0.72,
        estimatedGrossMarginRange: '70-75%',
        brandTrafficScale: 'large',
        audienceAlignmentScore: 92,
        geoAlignmentScore: 95,
        audienceGeoNarrative: 'Highly popular among active women in the US and Canada.'
      })
    )
  )
}))

describe('Google AI Search Normalizer Unit Tests', () => {
  it('successfully normalizes raw actor output with an active AI Overview', async () => {
    const rawData = {
      aiModeResult: {
        text: 'Jenni Kayne is a luxury California lifestyle brand focused on organic home decor and premium minimalist apparel.',
        sources: [
          { url: 'https://jennikayne.com' },
          { link: 'https://competitor.com/blog' }
        ]
      },
      perplexityResult: {
        text: 'A California-inspired wardrobe brand.'
      },
      organicResults: [
        { url: 'https://competitorbrand.com', description: 'Great fit and quality!' },
        { link: 'https://anothercompetitor.com', snippet: 'Slow shipping.' }
      ],
      topStories: [
        { title: 'New Store Opening', url: 'https://news.com/1', date: '2026-05-25' }
      ]
    }

    const context = await normalizeGoogleAiResult(rawData, 'jennikayne.com', 'Apparel')
    
    expect(context.hasAiOverview).toBe(true)
    expect(context.googleAiNarrative).toContain('lifestyle brand')
    expect(context.googleAiCitations).toContain('https://jennikayne.com')
    expect(context.googleAiCitations).toContain('https://competitor.com/blog')
    expect(context.perplexityAnswerSummary).toBe('A California-inspired wardrobe brand.')
    expect(context.organicCompetitorDomains).toContain('competitorbrand.com')
    expect(context.organicCompetitorDomains).toContain('anothercompetitor.com')
    expect(context.latestNewsHeadlines).toHaveLength(1)
    expect(context.latestNewsHeadlines[0].title).toBe('New Store Opening')
    
    // Check NIM signals
    expect(context.estimatedGrossMargin).toBe(0.72)
    expect(context.brandTrafficScale).toBe('large')
    expect(context.audienceGeoNarrative).toContain('active women')
  })

  it('handles raw actor output without AI Overview gracefully', async () => {
    const rawData = {
      organicResults: [
        { url: 'https://competitor1.com', description: 'Average reviews.' }
      ]
    }

    const context = await normalizeGoogleAiResult(rawData, 'jennikayne.com', 'Apparel')
    
    expect(context.hasAiOverview).toBe(false)
    expect(context.googleAiNarrative).toBe('')
    expect(context.perplexityAnswerSummary).toBeNull()
    expect(context.chatGptAnswerSummary).toBeNull()
    expect(context.organicCompetitorDomains).toContain('competitor1.com')
    
    // Check fallbacks for NIM signals (skipped due to hasAiOverview = false and no other summaries)
    expect(context.estimatedGrossMargin).toBe(0.65) // default vertical/fallback margin
    expect(context.brandTrafficScale).toBe('mid')    // default normalizer fallback
  })

  it('generates consistent fallback context for scraper errors or timeouts', () => {
    const context = getFallbackGoogleAiContext('jennikayne.com', 'Apparel', 'Timeout of 120000ms exceeded')
    
    expect(context.hasAiOverview).toBe(false)
    expect(context.googleAiNarrative).toContain('unavailable')
    expect(context.googleAiNarrative).toContain('Timeout')
    expect(context.organicCompetitorDomains).toEqual([])
    expect(context.brandReviewSnippets.positive).toEqual([])
    expect(context.brandReviewSnippets.negative).toEqual([])
    expect(context.primaryAudienceHints).toContain('Fashion-conscious individuals')
    expect(context.estimatedGrossMargin).toBe(0.65)
    expect(context.brandTrafficScale).toBe('unknown')
  })
})
