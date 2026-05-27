import { runApifyActor } from './client'
import { CategoryMacroBenchmarks } from '../../cqi/types'
import { callAIModel } from '../nim/client'

export interface ReviewSnippet {
  text: string
  rating?: number
  source?: string
}

export interface NewsHeadline {
  title: string
  url: string
  date: string
}

export interface ScrapedOrganicResult {
  url?: string
  link?: string
  title?: string
  description?: string
  snippet?: string
  displayedRoute?: string
  reviews?: {
    rating?: number
    ratingValue?: number
    count?: number
    reviewCount?: number
  }
  rating?: number
  reviewsCount?: number
  productInfo?: {
    price?: string
    rating?: number
    reviewsCount?: number
  }
}

export interface ScrapedNewsItem {
  title?: string
  url?: string
  link?: string
  date?: string
  datePublished?: string
  time?: string
}

export interface NormalizedGoogleAiContext {
  hasAiOverview: boolean
  googleAiNarrative: string
  googleAiCitations: string[]
  perplexityAnswerSummary: string | null
  chatGptAnswerSummary: string | null
  copilotAnswerSummary: string | null
  geminiAnswerSummary: string | null
  aiNarrativeConsensusLevel: number
  organicCompetitorDomains: string[]
  brandReviewSnippets: {
    positive: ReviewSnippet[]
    negative: ReviewSnippet[]
  }
  primaryAudienceHints: string[]
  latestNewsHeadlines: NewsHeadline[]
  organicCompetitorCount: number
  hasAds: boolean
  
  // Upgraded fields
  estimatedGrossMargin: number
  estimatedGrossMarginRange: string
  brandTrafficScale: string
  audienceAlignmentScore: number
  geoAlignmentScore: number
  audienceGeoNarrative: string

  // Legacy fields for backward compatibility/pipeline compatibility
  aiNarrative: string
  referenceUrls: string[]
}

export type BrandPRContext = NormalizedGoogleAiContext;

export async function getCategoryBenchmarks(vertical: string): Promise<CategoryMacroBenchmarks> {
  const map: Record<string, CategoryMacroBenchmarks> = {
    'apparel': { cpc: 1.25, conversionRate: 0.022, bearMultiple: 1.2, baseMultiple: 2.0, bullMultiple: 3.2, requiredMargin: 0.60 },
    'beauty': { cpc: 2.00, conversionRate: 0.03, bearMultiple: 1.8, baseMultiple: 3.0, bullMultiple: 4.5, requiredMargin: 0.70 },
    'cpg': { cpc: 1.50, conversionRate: 0.025, bearMultiple: 1.5, baseMultiple: 2.5, bullMultiple: 3.8, requiredMargin: 0.55 },
    'supplements': { cpc: 2.50, conversionRate: 0.028, bearMultiple: 1.6, baseMultiple: 2.8, bullMultiple: 4.0, requiredMargin: 0.65 },
    'digital products': { cpc: 0.75, conversionRate: 0.015, bearMultiple: 2.0, baseMultiple: 3.5, bullMultiple: 5.0, requiredMargin: 0.85 },
  }

  const normalized = vertical.toLowerCase()
  return map[normalized] || { cpc: 1.50, conversionRate: 0.02, bearMultiple: 1.5, baseMultiple: 2.5, bullMultiple: 3.5, requiredMargin: 0.60 }
}

function computeWordOverlap(text1: string, text2: string): number {
  const words1 = new Set(text1.toLowerCase().match(/\b\w+\b/g) || [])
  const words2 = new Set(text2.toLowerCase().match(/\b\w+\b/g) || [])
  if (words1.size === 0 || words2.size === 0) return 0
  
  let intersection = 0
  words1.forEach((w) => {
    if (words2.has(w)) intersection++
  })
  const union = words1.size + words2.size - intersection
  return intersection / union
}

export interface RawGoogleSearchActorOutput {
  aiModeResult?: unknown
  aiOverview?: unknown
  aiOverviewResult?: unknown
  aiResults?: unknown
  perplexityResult?: unknown
  chatGptResult?: unknown
  chatGptSearchResult?: unknown
  copilotResult?: unknown
  copilotSearchResult?: unknown
  geminiResult?: unknown
  geminiSearchResult?: unknown
  organicResults?: ScrapedOrganicResult[]
  organic_results?: ScrapedOrganicResult[]
  results?: ScrapedOrganicResult[]
  paidResults?: unknown[]
  paid_results?: unknown[]
  ads?: unknown[]
  topStories?: ScrapedNewsItem[]
  newsResults?: ScrapedNewsItem[]
  news_results?: ScrapedNewsItem[]
}

export async function normalizeGoogleAiResult(
  data: RawGoogleSearchActorOutput,
  domain: string,
  vertical = 'Apparel'
): Promise<NormalizedGoogleAiContext> {
  if (!data) {
    return getFallbackGoogleAiContext(domain, vertical, 'Raw data is missing.')
  }

  // 1. Narratives
  const aiModeResult = data.aiModeResult as Record<string, unknown> | undefined
  const aiOverview = data.aiOverview as Record<string, unknown> | undefined
  const aiOverviewResult = data.aiOverviewResult as Record<string, unknown> | undefined
  const aiResults = data.aiResults as Record<string, unknown> | undefined
  
  const googleAiNarrative = (
    typeof data.aiModeResult === 'string' ? data.aiModeResult :
    typeof aiModeResult?.text === 'string' ? aiModeResult.text :
    typeof data.aiOverview === 'string' ? data.aiOverview :
    typeof aiOverview?.text === 'string' ? aiOverview.text :
    typeof aiOverviewResult?.text === 'string' ? aiOverviewResult.text :
    typeof aiResults?.text === 'string' ? aiResults.text :
    ''
  ) as string
  
  const rawSources = (
    aiModeResult?.sources ||
    aiOverview?.sources ||
    aiOverviewResult?.sources ||
    aiResults?.sources ||
    aiModeResult?.citations ||
    aiOverview?.citations ||
    []
  ) as unknown[]

  const googleAiCitations = Array.isArray(rawSources)
    ? rawSources.map((s) => {
        if (typeof s === 'string') return s
        if (typeof s === 'object' && s !== null) {
          return ((s as Record<string, unknown>).url || (s as Record<string, unknown>).link || '') as string
        }
        return ''
      }).filter(Boolean)
    : []

  // Other AI platforms
  const perplexityResult = data.perplexityResult as Record<string, unknown> | undefined
  const chatGptSearchResult = data.chatGptSearchResult as Record<string, unknown> | undefined
  const chatGptResult = data.chatGptResult as Record<string, unknown> | undefined
  const copilotResult = data.copilotResult as Record<string, unknown> | undefined
  const copilotSearchResult = data.copilotSearchResult as Record<string, unknown> | undefined
  const geminiResult = data.geminiResult as Record<string, unknown> | undefined
  const geminiSearchResult = data.geminiSearchResult as Record<string, unknown> | undefined

  const perplexityAnswerSummary = (perplexityResult?.text || (typeof data.perplexityResult === 'string' ? data.perplexityResult : null) || null) as string | null
  const chatGptAnswerSummary = (chatGptSearchResult?.text || chatGptResult?.text || (typeof data.chatGptResult === 'string' ? data.chatGptResult : null) || (typeof data.chatGptSearchResult === 'string' ? data.chatGptSearchResult : null) || null) as string | null
  const copilotAnswerSummary = (copilotResult?.text || copilotSearchResult?.text || (typeof data.copilotResult === 'string' ? data.copilotResult : null) || (typeof data.copilotSearchResult === 'string' ? data.copilotSearchResult : null) || null) as string | null
  const geminiAnswerSummary = (geminiResult?.text || geminiSearchResult?.text || (typeof data.geminiResult === 'string' ? data.geminiResult : null) || (typeof data.geminiSearchResult === 'string' ? data.geminiSearchResult : null) || null) as string | null

  // 2. Consensus Level
  const summaries = [
    perplexityAnswerSummary,
    chatGptAnswerSummary,
    copilotAnswerSummary,
    geminiAnswerSummary
  ].filter(Boolean) as string[]

  let aiNarrativeConsensusLevel = 100
  if (googleAiNarrative && summaries.length > 0) {
    const overlaps = summaries.map((s) => computeWordOverlap(googleAiNarrative, s))
    const averageOverlap = overlaps.reduce((a, b) => a + b, 0) / overlaps.length
    aiNarrativeConsensusLevel = Math.min(100, Math.round(averageOverlap * 250))
  } else if (!googleAiNarrative && summaries.length > 0) {
    // If Google overview is missing but others exist, calculate consensus among others
    let overlapSum = 0
    let pairCount = 0
    for (let i = 0; i < summaries.length; i++) {
      for (let j = i + 1; j < summaries.length; j++) {
        overlapSum += computeWordOverlap(summaries[i], summaries[j])
        pairCount++
      }
    }
    const avgOverlap = pairCount > 0 ? overlapSum / pairCount : 0
    aiNarrativeConsensusLevel = Math.min(100, Math.round(avgOverlap * 250))
  } else if (!googleAiNarrative && summaries.length === 0) {
    aiNarrativeConsensusLevel = 0
  }

  // Determine if there actually is AI overview / context
  const hasAiOverview = !!(
    googleAiNarrative &&
    !googleAiNarrative.includes('unavailable') &&
    !googleAiNarrative.includes('error')
  )

  // 3. Organic Competitors & Ads
  const organic = (data.organicResults || data.organic_results || data.results || []) as ScrapedOrganicResult[]
  const organicCompetitorCount = organic.length
  
  const paid = (data.paidResults || data.paid_results || data.ads || []) as unknown[]
  const hasAds = Array.isArray(paid) && paid.length > 0

  const brandName = domain.split('.')[0].toLowerCase()
  const organicCompetitorDomains = Array.from(
    new Set(
      organic
        .map((r) => {
          try {
            const urlStr = r.url || r.link
            if (!urlStr) return ''
            const cleanUrl = urlStr.trim().startsWith('http') ? urlStr.trim() : `https://${urlStr.trim()}`
            return new URL(cleanUrl).hostname.replace('www.', '')
          } catch {
            return ''
          }
        })
        .filter((h) => {
          if (!h) return false
          const commonPlatforms = [
            'facebook.com', 'instagram.com', 'tiktok.com', 'pinterest.com',
            'youtube.com', 'twitter.com', 'linkedin.com', 'amazon.com',
            'ebay.com', 'reddit.com', 'wikipedia.org', 'google.com'
          ]
          const isSelf = h.includes(brandName) || domain.includes(h)
          const isPlatform = commonPlatforms.some((p) => h.includes(p))
          return !isSelf && !isPlatform
        })
    )
  )

  // 4. News Headlines
  const news = (data.topStories || data.newsResults || data.news_results || []) as ScrapedNewsItem[]
  const latestNewsHeadlines = news.map((n) => ({
    title: n.title || '',
    url: n.url || n.link || '',
    date: n.date || n.datePublished || n.time || ''
  })).filter(n => n.title && n.url)

  // 5. Audience Hints
  let primaryAudienceHints: string[] = []
  if (googleAiNarrative) {
    const sentences = googleAiNarrative.split(/[.!?]+/)
    const hints = sentences.filter((s) => {
      const lower = s.toLowerCase()
      return lower.includes('audience') || lower.includes('demographic') || lower.includes('shoppers') || lower.includes('consumers') || lower.includes('popular among') || lower.includes('targeted at')
    }).map(s => s.trim()).filter(Boolean)
    primaryAudienceHints = hints.slice(0, 3)
  }
  if (primaryAudienceHints.length === 0) {
    const vert = vertical.toLowerCase()
    if (vert.includes('apparel')) {
      primaryAudienceHints = ['Fashion-conscious individuals', 'Online clothing shoppers', 'Quality-focused wardrobe builders']
    } else if (vert.includes('beauty')) {
      primaryAudienceHints = ['Skincare enthusiasts', 'Cosmetic consumers', 'Wellness-minded shoppers']
    } else if (vert.includes('supplement')) {
      primaryAudienceHints = ['Health and fitness enthusiasts', 'Active lifestyle individuals', 'Biohacking shoppers']
    } else {
      primaryAudienceHints = ['Niche brand consumers', 'E-commerce shoppers']
    }
  }

  // 6. Reviews Extraction and Polarity Classification
  const positiveReviews: ReviewSnippet[] = []
  const negativeReviews: ReviewSnippet[] = []
  const positiveKeywords = ['amazing', 'great', 'excellent', 'love', 'perfect', 'satisfied', 'best', 'happy', 'recommended', 'awesome', 'good', 'superb', 'highly recommend']
  const negativeKeywords = ['bad', 'horrible', 'worst', 'poor', 'terrible', 'disappointed', 'waste', 'complaint', 'refund', 'scam', 'slow', 'broken', 'issue', 'avoid']

  organic.forEach((res) => {
    const rating = res.reviews?.rating || res.reviews?.ratingValue || res.rating || res.productInfo?.rating
    const text = res.description || res.snippet || res.title || ''
    const source = res.title || res.displayedRoute || res.url || 'Google Search'

    if (!text) return

    let isPositive = false
    let isNegative = false

    if (typeof rating === 'number' && rating > 0) {
      if (rating >= 4.0) {
        isPositive = true
      } else if (rating <= 3.0) {
        isNegative = true
      }
    } else {
      const lowerText = text.toLowerCase()
      let posCount = 0
      let negCount = 0
      positiveKeywords.forEach(w => { if (lowerText.includes(w)) posCount++ })
      negativeKeywords.forEach(w => { if (lowerText.includes(w)) negCount++ })

      if (posCount > negCount) {
        isPositive = true
      } else if (negCount > posCount) {
        isNegative = true
      }
    }

    if (isPositive) {
      positiveReviews.push({ text, rating, source })
    } else if (isNegative) {
      negativeReviews.push({ text, rating, source })
    }
  })

  const brandReviewSnippets = {
    positive: positiveReviews.slice(0, 4),
    negative: negativeReviews.slice(0, 4)
  }

  let estimatedGrossMargin = 0.65
  let estimatedGrossMarginRange = "65%"
  let brandTrafficScale = "mid"
  let audienceAlignmentScore = 100
  let geoAlignmentScore = 100
  let audienceGeoNarrative = "Audience and geographic demographics aligned with online presence."

  // Analyze summaries via NIM if AI narrative or other summaries exist
  if (hasAiOverview || summaries.length > 0) {
    try {
      const systemPrompt = `You are a financial and strategic analyst for a DTC brand diagnostic tool.
Analyze the brand domain, vertical, and the provided PR narratives/AI summaries:
Domain: ${domain}
Vertical: ${vertical}
PR Narratives:
- Google AI Narrative: ${googleAiNarrative}
- ChatGPT Summary: ${chatGptAnswerSummary}
- Copilot Summary: ${copilotAnswerSummary}
- Gemini Summary: ${geminiAnswerSummary}

Return a strict JSON object with the following fields:
{
  "estimatedGrossMargin": number (decimal fraction, e.g. 0.68 representing 68%. Estimate based on typical vertical and pricing signals: luxury/premium brands usually have 70-80% margins, commodity brands have 50-60%, vertical default is 0.65),
  "estimatedGrossMarginRange": string (e.g. "65-75%"),
  "brandTrafficScale": string ("small", "mid", or "large"),
  "audienceAlignmentScore": number (0-100, checking if the brand's positioning matches its target demographics),
  "geoAlignmentScore": number (0-100, checking if the brand's distribution fits its target geographies),
  "audienceGeoNarrative": string (1-2 sentences explaining target demographic, regions, and any misalignment, e.g. "Popular among US women age 25-45 looking for premium minimalist style.")
}
Return only valid JSON. Do not include any explanation or markdown formatting outside the JSON block.`

      const userPayload = JSON.stringify({
        domain,
        vertical
      })

      const extractedJson = await callAIModel(systemPrompt, userPayload)
      const parsed = JSON.parse(extractedJson)
      if (parsed) {
        if (typeof parsed.estimatedGrossMargin === 'number') estimatedGrossMargin = parsed.estimatedGrossMargin
        if (typeof parsed.estimatedGrossMarginRange === 'string') estimatedGrossMarginRange = parsed.estimatedGrossMarginRange
        if (typeof parsed.brandTrafficScale === 'string') brandTrafficScale = parsed.brandTrafficScale
        if (typeof parsed.audienceAlignmentScore === 'number') audienceAlignmentScore = parsed.audienceAlignmentScore
        if (typeof parsed.geoAlignmentScore === 'number') geoAlignmentScore = parsed.geoAlignmentScore
        if (typeof parsed.audienceGeoNarrative === 'string') audienceGeoNarrative = parsed.audienceGeoNarrative
      }
    } catch (err) {
      console.warn('[Google Search Wrapper] Failed to extract financial/strategic signals from narratives via NIM:', err)
    }
  }

  return {
    hasAiOverview,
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
    organicCompetitorCount,
    hasAds,
    estimatedGrossMargin,
    estimatedGrossMarginRange,
    brandTrafficScale,
    audienceAlignmentScore,
    geoAlignmentScore,
    audienceGeoNarrative,
    
    // legacy mapping
    aiNarrative: googleAiNarrative || 'AI overview narrative unavailable.',
    referenceUrls: googleAiCitations,
  }
}

export async function getBrandPRContext(
  domain: string,
  vertical = 'Apparel'
): Promise<NormalizedGoogleAiContext | null> {
  const actorId = process.env.APIFY_GOOGLE_SEARCH_ACTOR_ID || 'apify/google-search-scraper'
  if (!process.env.APIFY_GOOGLE_SEARCH_ACTOR_ID) {
    console.info('[Google Search Scraper] APIFY_GOOGLE_SEARCH_ACTOR_ID is not configured. Using default: apify/google-search-scraper')
  }

  const query = `${domain} ${vertical} brand review customer quality`

  const input = {
    queries: query,
    searchType: 'web',
    maxPagesPerQuery: 1,
    resultsPerPage: 10,
    countryCode: 'us',
    languageCode: 'en',
    googleAiMode: 'withSearchResults',
    aiModeSearch: { enableAiMode: true },
    perplexitySearch: { enablePerplexity: true },
    chatGptSearch: { enableChatGpt: true },
    copilotSearch: { enableCopilot: true },
    geminiSearch: { enableGemini: true },
    maximumLeadsEnrichmentRecords: 0,
    saveHtml: false,
    saveHtmlToKeyValueStore: false,
    // Explicitly disable unused features to reduce size and noise
    includePeopleAlsoAsk: false,
    includeRelatedSearches: false,
    includeLocalResults: false,
    includeProductResults: false,
    includeOrganicResults: true,
    includePaidResults: true
  }

  try {
    const results = await runApifyActor<typeof input, Record<string, unknown>>({
      actorId,
      input,
      timeoutMs: 120000, // Safe long timeout
    })

    if (!results || results.length === 0) {
      return getFallbackGoogleAiContext(domain, vertical, 'No search results returned.')
    }

    return await normalizeGoogleAiResult(results[0], domain, vertical)
  } catch (err) {
    console.error('[Google Search Scraper] Run failed, returning fallback context:', err)
    return getFallbackGoogleAiContext(domain, vertical, 'Google Search Scraper returned an error.')
  }
}

export function getFallbackGoogleAiContext(
  domain: string,
  vertical: string,
  errorDetail: string
): NormalizedGoogleAiContext {
  const vert = vertical.toLowerCase()
  let audience = ['E-commerce shoppers']
  if (vert.includes('apparel')) {
    audience = ['Fashion-conscious individuals', 'Online clothing shoppers', 'Quality-focused wardrobe builders']
  }
  return {
    hasAiOverview: false,
    googleAiNarrative: `AI Narrative overview is unavailable because Google Search Scraper returned an error: ${errorDetail}`,
    googleAiCitations: [],
    perplexityAnswerSummary: null,
    chatGptAnswerSummary: null,
    copilotAnswerSummary: null,
    geminiAnswerSummary: null,
    aiNarrativeConsensusLevel: 0,
    organicCompetitorDomains: [],
    brandReviewSnippets: {
      positive: [],
      negative: []
    },
    primaryAudienceHints: audience,
    latestNewsHeadlines: [],
    organicCompetitorCount: 0,
    hasAds: false,
    estimatedGrossMargin: 0.65,
    estimatedGrossMarginRange: "65%",
    brandTrafficScale: "unknown",
    audienceAlignmentScore: 100,
    geoAlignmentScore: 100,
    audienceGeoNarrative: "Audience and geographic demographics aligned with online presence.",
    aiNarrative: `AI Narrative overview is unavailable because Google Search Scraper returned an error: ${errorDetail}`,
    referenceUrls: [],
  }
}
