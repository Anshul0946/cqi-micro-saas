export type DataMode = 'full' | 'partial' | 'simulated'

export interface SliderInputs {
  spend: number           // monthly ad spend (slider)
  spendExact?: number     // optional exact spend
  aov: number             // average order value
  returnRate: number      // 0–1
  promoFrequency: number  // 0–1
  vertical: string        // e.g. 'Apparel'
}

export interface CategoryMacroBenchmarks {
  cpc: number                // cost per click, in dollars
  conversionRate: number     // 0–1
  bearMultiple: number       // e.g. 1.5
  baseMultiple: number       // e.g. 2.5
  bullMultiple: number       // e.g. 4
  requiredMargin: number     // 0–1, required gross margin band (e.g. 0.6)
  aiNarrative?: string
  referenceUrls?: string[]
  organicCompetitorCount?: number
  hasAds?: boolean
}

export interface QuantitativeMetrics {
  productCount: number
  variantCount: number
  activeMetaAds: number
  activeGoogleAds: number
  estimatedTraffic: number | null
}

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

export interface TechStackSnapshot {
  apps: string[]
  pixels: string[]
}

export interface AIReadabilitySnapshot {
  productSchemaPresent: boolean
  reviewSchemaPresent: boolean
  orgSchemaPresent: boolean
  crawlableReviews: boolean
  missingSchemaTypes: string[]

  // Upgraded evidence-based flags
  schemaProduct?: boolean
  schemaOrganization?: boolean
  schemaFAQ?: boolean
  hasReviewSchema?: boolean
}

export interface ProductVariant {
  id: number
  title: string
  price: string
  available: boolean
}

export interface StoreProduct {
  id: number
  title: string
  handle: string
  variants: ProductVariant[]
}

export interface NormalizedStoreData {
  domain: string
  brandName: string | null
  sliders: SliderInputs
  quantitativeMetrics: QuantitativeMetrics
  techStack: TechStackSnapshot
  aiReadability: AIReadabilitySnapshot
  products: StoreProduct[]
}

export interface CQIScore {
  grade: number   // 0–100
  label: string   // “Asset Compounder” etc.
}

export interface ValuationResult {
  annualRevenue: number
  idealValueBear: number
  idealValueBase: number
  idealValueBull: number
  riskDiscountPercent: number
  equityLoss: number
}

/* Module outputs */
export interface ModuleAdSignalOutput {
  passedPixelValue: number
  realUnitProfit: number
  signalDistortionPercent: number
  couponDependencyImpact: number
  topContaminationSources: string[]
  dreamStateDescription: string
  dreamStateDollarImpact: number
  contaminationNarrative?: string
}

export interface ModuleStockoutOutput {
  conflictUrls: Array<{ url: string; adNetwork: string; stockoutRatio: number }>
  variantDeficitShare: number
  estimatedMonthlyWaste: number
  dreamStateDescription: string
  dreamStateDollarImpact: number
}

export interface ModuleTechStackOutput {
  detectedPremiumTools: string[]
  estimatedAnnualSaasSpend: number
  toolsUnderutilized: string[]
  leaksExistDespiteTools: boolean
  dreamStateDescription: string
  dreamStateDollarImpact: number
  leakNarrative?: string
}

export interface ModuleAIVisibilityOutput {
  indexScore: number               // 0–100
  schemaValid: boolean             // true if key schema types present
  crawlableReviews: boolean
  missingSchemaTypes: string[]     // e.g. ['Product', 'Review']
  dreamStateDescription: string
  dreamStateDollarImpact: number
  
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
  
  // Upgraded audience & geo alignment fields
  audienceAlignmentScore?: number
  geoAlignmentScore?: number
  audienceGeoNarrative?: string
  hasAiOverview?: boolean
}

export interface ModuleValuationOutput {
  annualRevenue: number
  idealValueBase: number
  idealValueBear: number
  idealValueBull: number
  riskDiscountPercent: number
  equityLoss: number
  dreamStateDescription: string
  dreamStateDollarImpact: number
}

export interface CompetitorBenchmark {
  domain: string
  cqiGrade: number
  cqiLabel: string
  evidenceConfidenceScore: number
  dataMode: DataMode
  aiVisibilityIndex: number | null
  activeAdsTotal: number | null
  baseValuationEstimate: number | null
}

export interface ModuleOutputs {
  adSignal: ModuleAdSignalOutput | null
  stockout: ModuleStockoutOutput | null
  techStack: ModuleTechStackOutput | null
  aiVisibility: ModuleAIVisibilityOutput | null
  valuation: ModuleValuationOutput | null
  competitorBenchmark?: CompetitorBenchmark | null
}

export interface EvidenceState {
  shopify: boolean
  ads: boolean
  techStack: boolean
  reviews: boolean
  schema: boolean
}

export interface BrandOverview {
  niche: string
  category: string
  brandDescription: string
  primaryAudience: string
  mainProductTypes: string
  bestSellerProducts: string[]
  onsitePopups: string
}

export interface NormalizedAuditResult {
  store: NormalizedStoreData
  sliders: SliderInputs
  cqi: CQIScore
  valuation: ValuationResult
  modules: ModuleOutputs
  evidenceState: EvidenceState
  evidenceConfidenceScore: number
  dataMode: DataMode
  runId: string
  createdAt: string
  brandOverview?: BrandOverview
}

