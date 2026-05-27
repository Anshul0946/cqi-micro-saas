import {
  NormalizedStoreData,
  ModuleAIVisibilityOutput,
  ReviewSnippet,
  NewsHeadline
} from '../types'

export interface ReviewsRaw {
  reviewDensity: number      // 0–1
  crawlableReviews: boolean
  googleAiNarrative?: string
  googleAiCitations?: string[]
  perplexityAnswerSummary?: string | null
  chatGptAnswerSummary?: string | null
  copilotAnswerSummary?: string | null
  geminiAnswerSummary?: string | null
  aiNarrativeConsensusLevel?: number
  organicCompetitorDomains?: string[]
  brandReviewSnippets?: {
    positive: ReviewSnippet[]
    negative: ReviewSnippet[]
  }
  primaryAudienceHints?: string[]
  latestNewsHeadlines?: NewsHeadline[]
  audienceAlignmentScore?: number
  geoAlignmentScore?: number
  audienceGeoNarrative?: string
  hasAiOverview?: boolean
}

export function buildAIVisibilityModule(args: {
  normalized: NormalizedStoreData
  reviews: ReviewsRaw | null
}): ModuleAIVisibilityOutput {
  const ai = args.normalized.aiReadability || {
    productSchemaPresent: false,
    reviewSchemaPresent: false,
    orgSchemaPresent: false,
    crawlableReviews: false,
    missingSchemaTypes: [],
  }

  // Use evidence-based overrides if available, otherwise legacy flags
  const productSchemaPresent = ai.schemaProduct !== undefined ? ai.schemaProduct : ai.productSchemaPresent
  const reviewSchemaPresent = ai.hasReviewSchema !== undefined ? ai.hasReviewSchema : ai.reviewSchemaPresent
  const orgSchemaPresent = ai.schemaOrganization !== undefined ? ai.schemaOrganization : ai.orgSchemaPresent

  // 1. Schema coverage (up to 80 points)
  let schemaScore = 0
  if (productSchemaPresent) schemaScore += 40
  if (reviewSchemaPresent) schemaScore += 20
  if (orgSchemaPresent) schemaScore += 20
  schemaScore = Math.max(0, Math.min(80, schemaScore))

  // 2. Review presence & crawlability (up to 20 points)
  const reviewDensity = args.reviews?.reviewDensity ?? 0
  const crawlableReviews = args.reviews?.crawlableReviews ?? false

  let reviewsScore = reviewDensity * 15
  if (crawlableReviews) {
    reviewsScore += 5
  }
  reviewsScore = Math.max(0, Math.min(20, reviewsScore))

  // 3. Final composite score
  const indexScore = Math.round(schemaScore + reviewsScore)

  // 4. Schema validity: key types present
  const schemaValid = productSchemaPresent && orgSchemaPresent

  // 5. Dream State Description
  const dreamStateDescription =
    'Your brand is fully legible to AI search engines: product, organization, and review schema are all present, clean, and updated, and a dense layer of crawlable reviews supports trust signals.'

  // 6. Dream State Dollar Impact (Heuristic: $500 per index point gap)
  const indexGap = Math.max(0, 100 - indexScore)
  const dreamStateDollarImpact = indexGap * 500

  return {
    indexScore,
    schemaValid,
    crawlableReviews,
    missingSchemaTypes: ai.missingSchemaTypes || [],
    dreamStateDescription,
    dreamStateDollarImpact,
    
    // New multi-AI and reviews fields
    googleAiNarrative: args.reviews?.googleAiNarrative || '',
    googleAiCitations: args.reviews?.googleAiCitations || [],
    perplexityAnswerSummary: args.reviews?.perplexityAnswerSummary || null,
    chatGptAnswerSummary: args.reviews?.chatGptAnswerSummary || null,
    copilotAnswerSummary: args.reviews?.copilotAnswerSummary || null,
    geminiAnswerSummary: args.reviews?.geminiAnswerSummary || null,
    aiNarrativeConsensusLevel: args.reviews?.aiNarrativeConsensusLevel ?? 0,
    organicCompetitorDomains: args.reviews?.organicCompetitorDomains || [],
    brandReviewSnippets: args.reviews?.brandReviewSnippets || { positive: [], negative: [] },
    primaryAudienceHints: args.reviews?.primaryAudienceHints || [],
    latestNewsHeadlines: args.reviews?.latestNewsHeadlines || [],

    // Upgraded audience & geo alignment fields
    audienceAlignmentScore: args.reviews?.audienceAlignmentScore,
    geoAlignmentScore: args.reviews?.geoAlignmentScore,
    audienceGeoNarrative: args.reviews?.audienceGeoNarrative,
    hasAiOverview: args.reviews?.hasAiOverview ?? false,
  }
}
