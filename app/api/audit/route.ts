import { NextRequest, NextResponse } from 'next/server'
import { normalizeDomain, isValidDomain } from '@/lib/utils/validation'

export const dynamic = 'force-dynamic'
import {
  getBuiltWithTechStack,
  getMetaAds,
  getGoogleAds,
  getCategoryBenchmarks,
  getBrandPRContext,
  callAIModel,
  getAuditFromCache,
  saveAuditResult,
  getStorefrontProducts,
} from '@/lib/data'
import { computeCQIScore } from '@/lib/cqi/scoring'
import { buildAdSignalModule } from '@/lib/cqi/modules/adSignal'
import { buildStockoutModule } from '@/lib/cqi/modules/stockout'
import { buildTechStackModule } from '@/lib/cqi/modules/techStack'
import { buildAIVisibilityModule } from '@/lib/cqi/modules/aiVisibility'
import { buildValuationModule } from '@/lib/cqi/modules/valuation'
import { runCompetitorBenchmark } from '@/lib/cqi/competitive'
import type { NormalizedAuditResult, NormalizedStoreData, SliderInputs, ModuleOutputs, CategoryMacroBenchmarks, StoreProduct, BrandOverview } from '@/lib/cqi/types'

async function fetchHomepageHtml(domain: string): Promise<string> {
  try {
    const cleanDomain = domain.replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0]
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 6000)
    console.log(`[Schema Diagnostic] Fetching homepage HTML for: ${cleanDomain}`)
    const response = await fetch(`https://${cleanDomain}`, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html'
      },
      signal: controller.signal
    })
    
    clearTimeout(timeoutId)
    
    if (response.ok) {
      const html = await response.text()
      // Extract ld+json script tags
      const jsonLdRegex = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
      let match
      let jsonLdBlocks = ''
      let count = 0
      while ((match = jsonLdRegex.exec(html)) !== null && count < 8) {
        jsonLdBlocks += match[1] + '\n'
        count++
      }
      if (jsonLdBlocks.trim()) {
        return jsonLdBlocks.slice(0, 8000)
      }
      // Fallback: return the first 6000 characters of the document (head/body start)
      return html.slice(0, 6000)
    } else {
      console.warn(`[Schema Diagnostic] Homepage HTML fetch returned status ${response.status}`)
    }
  } catch (err) {
    console.warn(`[Schema Diagnostic] Failed to fetch homepage HTML:`, err)
  }
  return ''
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { domain, spend, spendExact, aov, returnRate, promoFrequency, vertical } = body

    // 1. Basic validation
    const normalized = normalizeDomain(domain)
    if (!normalized || !isValidDomain(normalized)) {
      return NextResponse.json({ error: 'Invalid domain format.' }, { status: 400 })
    }

    if (
      typeof spend !== 'number' ||
      spend < 0 ||
      typeof aov !== 'number' ||
      aov < 0 ||
      typeof returnRate !== 'number' ||
      returnRate < 0 ||
      returnRate > 1 ||
      typeof promoFrequency !== 'number' ||
      promoFrequency < 0 ||
      promoFrequency > 1 ||
      !vertical
    ) {
      return NextResponse.json({ error: 'Invalid slider or parameter configurations.' }, { status: 400 })
    }

    const sliders: SliderInputs = {
      spend,
      spendExact,
      aov,
      returnRate,
      promoFrequency,
      vertical,
    }

    // 2. Cache check
    const cachedResult = await getAuditFromCache(normalized)
    if (cachedResult) {
      console.log(`[API Audit] Cache hit for domain: ${normalized}`)
      return NextResponse.json(cachedResult)
    }

    // 3. Parallelized crawler data fetch (Shopify + Meta + Google Ads + Category Benchmarks + Brand PR + Homepage HTML)
    const brandName = normalized.split('.')[0]
    const seedVertical = sliders.vertical === 'auto' ? 'Apparel' : sliders.vertical
    const [techStackRawData, metaAdsRaw, googleAdsRaw, seedCategoryBenchmarks, brandPRContext, homepageHtmlSnippet] = await Promise.all([
      getBuiltWithTechStack(normalized),
      getMetaAds(brandName, normalized),
      getGoogleAds(brandName, normalized),
      getCategoryBenchmarks(seedVertical),
      getBrandPRContext(normalized, seedVertical),
      fetchHomepageHtml(normalized),
    ])

    // 4. Storefront Products pipeline (crawls products.json or falls back to NIM best-seller extraction)
    let storefrontProducts: StoreProduct[] = []
    try {
      const prNarratives = [
        brandPRContext?.googleAiNarrative,
        brandPRContext?.perplexityAnswerSummary,
        brandPRContext?.chatGptAnswerSummary,
        brandPRContext?.copilotAnswerSummary,
        brandPRContext?.geminiAnswerSummary
      ].filter(Boolean) as string[]
      
      storefrontProducts = await getStorefrontProducts(normalized, seedVertical, prNarratives)
    } catch (prodErr) {
      console.error('[API Audit] Storefront products pipeline failed:', prodErr)
    }

    // 5. NIM AI Normalizer
    const systemPrompt = `You are a data normalizer for the Customer Quality Index (CQI) micro-SaaS.
Analyze the provided Shopify storefront scraped data and slider inputs, and return a strict JSON object that conforms to the following TypeScript structure:
{
  "domain": string,
  "brandName": string | null,
  "sliders": {
    "spend": number,
    "spendExact": number (optional),
    "aov": number,
    "returnRate": number,
    "promoFrequency": number,
    "vertical": string
  },
  "quantitativeMetrics": {
    "productCount": number,
    "variantCount": number,
    "activeMetaAds": number,
    "activeGoogleAds": number,
    "estimatedTraffic": number | null
  },
  "techStack": {
    "apps": string[],
    "pixels": string[]
  },
  "aiReadability": {
    "productSchemaPresent": boolean,
    "reviewSchemaPresent": boolean,
    "orgSchemaPresent": boolean,
    "crawlableReviews": boolean,
    "missingSchemaTypes": string[]
  }
}
Return only valid JSON. Do not include any explanation or markdown formatting outside the JSON block.`

    // Slice apps and pixels passed to LLM to prevent prompt/response bloat and truncation
    const shopifyDataPayload = techStackRawData
      ? {
          ...techStackRawData,
          apps: techStackRawData.apps.slice(0, 30),
          pixels: techStackRawData.pixels.slice(0, 30),
        }
      : null

    const userPayload = JSON.stringify({
      shopifyData: shopifyDataPayload,
      sliders,
    })

    const normalizedJsonStr = await callAIModel(systemPrompt, userPayload)
    let storeData: NormalizedStoreData
    try {
      storeData = JSON.parse(normalizedJsonStr) as NormalizedStoreData
      // Ensure the domain is strictly normalized and does not contain protocol or trailing slashes
      storeData.domain = normalizeDomain(storeData.domain || normalized)
      
      // Override quantitative metrics from verified sources
      storeData.quantitativeMetrics.activeMetaAds = metaAdsRaw.length
      storeData.quantitativeMetrics.activeGoogleAds = googleAdsRaw.length
      
      // Inject products list from storefront pipeline
      storeData.products = storefrontProducts || []
      if (storeData.products.length > 0) {
        storeData.quantitativeMetrics.productCount = storeData.products.length
        let variantCount = 0
        storeData.products.forEach((p) => {
          variantCount += p.variants?.length || 0
        })
        storeData.quantitativeMetrics.variantCount = variantCount
      } else {
        storeData.products = techStackRawData?.products || []
      }

      // Always overwrite with full raw tech stack from scraper to ensure complete coverage and prevent LLM truncation
      storeData.techStack = {
        apps: techStackRawData?.apps || [],
        pixels: techStackRawData?.pixels || [],
      }
    } catch (err) {
      console.error('[API Audit] Failed to parse AI normalizer response, constructing fallback structure.', err)
      storeData = {
        domain: normalized,
        brandName: normalized.split('.')[0].toUpperCase(),
        sliders,
        quantitativeMetrics: {
          productCount: storefrontProducts?.length || 0,
          variantCount: storefrontProducts?.reduce((sum, p) => sum + (p.variants?.length || 0), 0) || 0,
          activeMetaAds: metaAdsRaw.length,
          activeGoogleAds: googleAdsRaw.length,
          estimatedTraffic: null,
        },
        techStack: {
          apps: techStackRawData?.apps || [],
          pixels: techStackRawData?.pixels || [],
        },
        aiReadability: {
          productSchemaPresent: false,
          reviewSchemaPresent: false,
          orgSchemaPresent: false,
          crawlableReviews: false,
          missingSchemaTypes: ['Product', 'Organization', 'Review'],
        },
        products: storefrontProducts?.length > 0 ? storefrontProducts : (techStackRawData?.products || []),
      }
    }

    // 6. Schema evidence analysis (HTML + rich snippets + BuiltWith)
    let aiReadabilityAnalysis = null
    try {
      const organicSnippets = brandPRContext?.brandReviewSnippets || { positive: [], negative: [] }
      const techStackApps = techStackRawData?.apps || []
      
      const schemaPrompt = `You are a technical SEO and schema.org markup auditor.
Analyze the provided signals for the e-commerce brand domain:
Domain: ${normalized}

1. Snippet of home HTML/JSON-LD:
${homepageHtmlSnippet}

2. Google Search organic snippets/rich metadata:
${JSON.stringify(organicSnippets)}

3. BuiltWith tech stack apps:
${JSON.stringify(techStackApps.slice(0, 30))}

Identify if the following schema types are present on the brand's site:
- product: Schema.org/Product markup (e.g. price, availability, sku, gtin, reviews inside a product schema)
- organization: Schema.org/Organization (e.g. logo, social profiles, contact details)
- faq: Schema.org/FAQPage (e.g. questions and answers)
- review: Schema.org/Review or aggregateRating (e.g. ratingValue, reviewCount, individual review texts)

Return a strict JSON object with this exact structure:
{
  "productSchemaPresent": boolean,
  "orgSchemaPresent": boolean,
  "faqSchemaPresent": boolean,
  "reviewSchemaPresent": boolean,
  "missingSchemaTypes": string[] // List of schema types that are missing out of ["Product", "Organization", "FAQPage", "Review"]
}
Return ONLY valid JSON. Do not include any explanation or markdown formatting outside the JSON block.`

      const schemaJsonStr = await callAIModel(schemaPrompt, JSON.stringify({ domain: normalized }))
      aiReadabilityAnalysis = JSON.parse(schemaJsonStr)
    } catch (schemaErr) {
      console.warn('[API Audit] Schema NIM analysis failed:', schemaErr)
    }

    if (aiReadabilityAnalysis) {
      storeData.aiReadability = {
        productSchemaPresent: !!aiReadabilityAnalysis.productSchemaPresent,
        orgSchemaPresent: !!aiReadabilityAnalysis.orgSchemaPresent,
        reviewSchemaPresent: !!aiReadabilityAnalysis.reviewSchemaPresent,
        crawlableReviews: storeData.aiReadability?.crawlableReviews || false,
        missingSchemaTypes: aiReadabilityAnalysis.missingSchemaTypes || [],
        
        schemaProduct: !!aiReadabilityAnalysis.productSchemaPresent,
        schemaOrganization: !!aiReadabilityAnalysis.orgSchemaPresent,
        schemaFAQ: !!aiReadabilityAnalysis.faqSchemaPresent,
        hasReviewSchema: !!aiReadabilityAnalysis.reviewSchemaPresent,
      }
    }

    // 6.5 Generate structured Brand Overview (Google AI Mode + storefront products)
    let brandOverview: BrandOverview = {
      niche: 'Unknown',
      category: sliders.vertical === 'auto' ? 'Apparel' : sliders.vertical,
      brandDescription: 'No description available.',
      primaryAudience: 'General audience',
      mainProductTypes: 'E-commerce products',
      bestSellerProducts: [],
      onsitePopups: 'On-site popup information unavailable from current crawl'
    }

    try {
      const prNarrativeForOverview = brandPRContext?.hasAiOverview ? brandPRContext.googleAiNarrative : 'No Google AI Overview narrative was retrieved for this brand.'
      const productSummary = storefrontProducts && storefrontProducts.length > 0
        ? storefrontProducts.slice(0, 10).map(p => `- ${p.title}`).join('\n')
        : 'No products fetched from storefront.'
        
      const overviewPrompt = `You are a strategic brand intelligence analyst for e-commerce.
Analyze the brand details for domain "${normalized}":
PR Context / Narrative:
${prNarrativeForOverview}

Top Product Catalog Samples:
${productSummary}

Your task is to synthesize this information and output a strict JSON object representing the brand overview.
Identify:
1. "niche": The specific market niche/segment (e.g. "Sustainably-sourced, design-forward teaware and specialty herbal blends").
2. "category": Must be exactly one of the following standard industry verticals: "Apparel", "Beauty", "CPG", "Supplements", "Digital Products", or "Other".
3. "brandDescription": A concise 1-2 sentence description of what they do.
4. "primaryAudience": Who they serve (e.g. "Health-conscious consumers, tea ritual practitioners, and design enthusiasts looking for premium teaware").
5. "mainProductTypes": List of core product categories they sell (e.g. "Specialty matcha, teapots, travel mugs, and herbal teas").
6. "bestSellerProducts": An array of 3-5 best-seller candidate product names or titles (extract from the catalog samples or PR context).
7. "onsitePopups": Summary of any key offers, email capturing popups, or free shipping banners detected (from PR narrative or homepage search snippets). If completely unknown or not mentioned, return "On-site popup information unavailable from current crawl".

Return only valid JSON. Do not include markdown formatting or extra text outside the JSON block. Structure:
{
  "niche": string,
  "category": string,
  "brandDescription": string,
  "primaryAudience": string,
  "mainProductTypes": string,
  "bestSellerProducts": string[],
  "onsitePopups": string
}`

      const overviewResultStr = await callAIModel(overviewPrompt, JSON.stringify({ domain: normalized }))
      const parsedOverview = JSON.parse(overviewResultStr)
      if (parsedOverview) {
        brandOverview = {
          niche: parsedOverview.niche || 'Unknown',
          category: parsedOverview.category || (sliders.vertical === 'auto' ? 'Apparel' : sliders.vertical),
          brandDescription: parsedOverview.brandDescription || 'No description available.',
          primaryAudience: parsedOverview.primaryAudience || 'General audience',
          mainProductTypes: parsedOverview.mainProductTypes || 'E-commerce products',
          bestSellerProducts: Array.isArray(parsedOverview.bestSellerProducts) ? parsedOverview.bestSellerProducts : [],
          onsitePopups: parsedOverview.onsitePopups || 'On-site popup information unavailable from current crawl'
        }
      }
    } catch (overviewErr) {
      console.warn('[API Audit] Brand overview generation failed:', overviewErr)
    }

    let categoryBenchmarks = seedCategoryBenchmarks
    if (sliders.vertical === 'auto') {
      const detectedCategory = brandOverview.category;
      sliders.vertical = detectedCategory;
      storeData.sliders.vertical = detectedCategory;
      try {
        const finalBenchmarks = await getCategoryBenchmarks(detectedCategory);
        categoryBenchmarks = finalBenchmarks;
      } catch (benchErr) {
        console.warn('[API Audit] Re-fetching category benchmarks failed, keeping seed:', benchErr);
      }
    }

    // 7. Module computations (each wrapped in try/catch for fault tolerance)
    console.log(`[API Audit] Product count for ${normalized}: ${storeData.products?.length ?? 0}`)

    // 7.1 Generate Module 1 contamination commentary narrative
    let contaminationNarrative = undefined
    try {
      const margin = brandPRContext?.estimatedGrossMargin || 0.65
      const aov = storeData.sliders.aov
      const returnRate = storeData.sliders.returnRate
      const promoFrequency = storeData.sliders.promoFrequency
      
      const contaminationPrompt = `You are a financial analyst for DTC brands.
Analyze these unit economics:
- Average Order Value (AOV): $${aov}
- Estimated Gross Margin: ${Math.round(margin * 100)}%
- Return/Refund Rate: ${Math.round(returnRate * 100)}%
- Promo/Discount Frequency: ${Math.round(promoFrequency * 100)}%

Provide a short, human narrative (1-2 sentences) explaining why the brand's ad platform optimization signals are distorted or contaminated. Connect how return rates, promos/discounts, and margin reduce the actual unit profit compared to the raw AOV tracked by ad pixels. Keep it professional and direct. Do not include JSON formatting, return only raw text.`

      contaminationNarrative = await callAIModel(contaminationPrompt, JSON.stringify({ aov, margin, returnRate, promoFrequency }))
      contaminationNarrative = contaminationNarrative.trim()
    } catch (contamErr) {
      console.warn('[API Audit] Contamination narrative generation failed:', contamErr)
    }

    let adSignal = null
    try {
      adSignal = buildAdSignalModule(
        storeData,
        brandPRContext?.estimatedGrossMargin,
        contaminationNarrative
      )
    } catch (modErr) {
      console.error('[API Audit] Module 1 (Ad Signal) builder failed:', modErr)
    }

    let stockout = null
    try {
      stockout = buildStockoutModule({
        normalized: storeData,
        metaAds: metaAdsRaw,
        googleAds: googleAdsRaw,
      })
    } catch (modErr) {
      console.error('[API Audit] Module 2 (Stockout) builder failed:', modErr)
    }

    // 7.2 Classify technology stack categories and paradoxes using NIM
    let aiClassifiedTech = null
    try {
      const techStackApps = techStackRawData?.apps || []
      const techStackPixels = techStackRawData?.pixels || []
      
      const techPrompt = `You are a strategic technology consultant for DTC/Shopify brands.
Given a list of web technologies detected on the brand's domain:
Apps: ${JSON.stringify(techStackApps.slice(0, 50))}
Pixels: ${JSON.stringify(techStackPixels.slice(0, 30))}

Also consider their current marketing/operations leak profiles (if known):
- Ad Signal Distortion: ${adSignal?.signalDistortionPercent ?? 0}%
- Coupon Dependency: ${adSignal?.couponDependencyImpact ?? 0}%
- Stockout Waste: $${stockout?.estimatedMonthlyWaste ?? 0}/month
- Variant Deficit Share: ${stockout?.variantDeficitShare ?? 0}%

Your task is to:
1. Identify which items are Shopify ecosystem apps (or closely analogous).
2. Categorize each identified tool into buckets: analytics, tracking, email/SMS, CRO, reviews, subscriptions, etc.
3. Identify which ones are "premium" tools (typically costing >$100/month, e.g. Klaviyo, Triple Whale, Elevar, Okendo, Attentive, Recharge, Postscript, Lifetimely, Reviews.io, Yotpo, Gorgias). Estimate their individual annual costs (or use standard industry benchmarks: Triple Whale = $6000, Elevar = $4000, Lifetimely = $3000, Klaviyo = $3500, Attentive = $4000, Postscript = $3000, Okendo = $2500, Gorgias = $3000, Recharge = $4000, Yotpo = $3000, etc.).
4. Underutilized tools: If premium tools exist but the brand still exhibits severe leaks (e.g. signal distortion >= 30%, coupon dependency >= 50%, or monthly stockout waste > 0), flag those premium tools that should be solving these leaks as "underutilized".
   - If they have Triple Whale/Elevar but high signal distortion, flag them as underutilized tracking/attribution tools.
   - If they have Klaviyo/Postscript/Attentive but high coupon dependency, flag them.
5. If leaks exist despite premium tools, generate a short, insightful explanation (1-2 sentences) in the "leakNarrative" field. For example: "You are paying for advanced tools like Triple Whale and Elevar but still leaking signal due to event discrepancy and high coupon dependency."

Return a strict JSON object with this exact structure:
{
  "detectedPremiumTools": string[], // A list of the detected premium tool names (e.g. ["Triple Whale", "Klaviyo"])
  "estimatedAnnualSaasSpend": number, // Sum of estimated annual costs of detected premium tools
  "toolsUnderutilized": string[], // List of detected premium tools that are underutilized
  "leaksExistDespiteTools": boolean, // Whether any leaks exist despite having premium tools
  "leakNarrative": string // Explanation of the paradox, or a default success message if no paradox
}
Return ONLY valid JSON. Do not include any explanation or markdown formatting outside the JSON block.`

      const techJsonStr = await callAIModel(techPrompt, JSON.stringify({ domain: normalized }))
      aiClassifiedTech = JSON.parse(techJsonStr)
    } catch (techErr) {
      console.warn('[API Audit] Tech classification NIM analysis failed:', techErr)
    }

    let techStack = null
    try {
      techStack = buildTechStackModule({
        normalized: storeData,
        adSignal,
        stockout,
        aiClassifiedTech,
      })
    } catch (modErr) {
      console.error('[API Audit] Module 3 (Tech Stack) builder failed:', modErr)
    }

    let aiVisibility = null
    try {
      const positiveCount = brandPRContext?.brandReviewSnippets?.positive?.length || 0
      const negativeCount = brandPRContext?.brandReviewSnippets?.negative?.length || 0
      const totalReviews = positiveCount + negativeCount
      const reviewDensity = totalReviews >= 6 ? 1.0 : totalReviews >= 3 ? 0.66 : totalReviews >= 1 ? 0.33 : 0
      const crawlableReviews = totalReviews > 0

      aiVisibility = buildAIVisibilityModule({
        normalized: storeData,
        reviews: brandPRContext
          ? {
              reviewDensity,
              crawlableReviews,
              googleAiNarrative: brandPRContext.googleAiNarrative,
              googleAiCitations: brandPRContext.googleAiCitations,
              perplexityAnswerSummary: brandPRContext.perplexityAnswerSummary,
              chatGptAnswerSummary: brandPRContext.chatGptAnswerSummary,
              copilotAnswerSummary: brandPRContext.copilotAnswerSummary,
              geminiAnswerSummary: brandPRContext.geminiAnswerSummary,
              aiNarrativeConsensusLevel: brandPRContext.aiNarrativeConsensusLevel,
              organicCompetitorDomains: brandPRContext.organicCompetitorDomains,
              brandReviewSnippets: brandPRContext.brandReviewSnippets,
              primaryAudienceHints: brandPRContext.primaryAudienceHints,
              latestNewsHeadlines: brandPRContext.latestNewsHeadlines,
              
              // Upgraded alignment fields
              audienceAlignmentScore: brandPRContext.audienceAlignmentScore,
              geoAlignmentScore: brandPRContext.geoAlignmentScore,
              audienceGeoNarrative: brandPRContext.audienceGeoNarrative,
            }
          : null,
      })
    } catch (modErr) {
      console.error('[API Audit] Module 4 (AI Visibility) builder failed:', modErr)
    }

    const macro: CategoryMacroBenchmarks = categoryBenchmarks || {
      cpc: 1.50,
      conversionRate: 0.02,
      bearMultiple: 1.5,
      baseMultiple: 2.5,
      bullMultiple: 3.5,
      requiredMargin: 0.60,
    }

    if (brandPRContext) {
      macro.aiNarrative = brandPRContext.aiNarrative
      macro.referenceUrls = brandPRContext.referenceUrls
      macro.organicCompetitorCount = brandPRContext.organicCompetitorCount
      macro.hasAds = brandPRContext.hasAds
    }

    let valuation = { annualRevenue: 0, idealValueBear: 0, idealValueBase: 0, idealValueBull: 0, riskDiscountPercent: 0, equityLoss: 0 }
    let valuationModule = null
    try {
      const valuationResult = buildValuationModule({
        sliders: storeData.sliders,
        macro,
        modules: {
          adSignal,
          stockout,
          aiVisibility,
        },
      })
      valuation = valuationResult.valuation
      valuationModule = valuationResult.moduleOutput
    } catch (modErr) {
      console.error('[API Audit] Module 5 (Valuation) builder failed:', modErr)
    }

    let autoCompetitorDomain = undefined
    if (brandPRContext?.organicCompetitorDomains && brandPRContext.organicCompetitorDomains.length > 0) {
      autoCompetitorDomain = brandPRContext.organicCompetitorDomains[0]
      console.log(`[API Audit] Automatically selected competitor: ${autoCompetitorDomain}`)
    }

    let competitorBenchmark = null
    if (autoCompetitorDomain && typeof autoCompetitorDomain === 'string' && autoCompetitorDomain.trim()) {
      const cleanCompetitor = normalizeDomain(autoCompetitorDomain)
      if (cleanCompetitor && isValidDomain(cleanCompetitor)) {
        try {
          competitorBenchmark = await runCompetitorBenchmark(cleanCompetitor, sliders, macro)
        } catch (compErr) {
          console.error('[API Audit] Competitor benchmark execution failed:', compErr)
        }
      }
    }

    const modules: ModuleOutputs = {
      adSignal,
      stockout,
      techStack,
      aiVisibility,
      valuation: valuationModule,
      competitorBenchmark,
    }

    // 6. CQI scoring computation
    const cqiScore = computeCQIScore(storeData, modules)

    const evidenceState = {
      shopify: (techStackRawData?.apps?.length || 0) > 0,
      ads: metaAdsRaw.length > 0 || googleAdsRaw.length > 0,
      techStack: (storeData.techStack?.apps?.length || 0) > 0,
      reviews: !!(brandPRContext && ((brandPRContext.brandReviewSnippets?.positive?.length || 0) > 0 || (brandPRContext.brandReviewSnippets?.negative?.length || 0) > 0)),
      schema: !!storeData.aiReadability,
    }

    // 7. Compute evidence confidence and data mode dynamically
    const evidenceFlags = Object.values(evidenceState)
    const trueCount = evidenceFlags.filter(Boolean).length
    const evidenceConfidenceScore = Math.round((trueCount / evidenceFlags.length) * 100)
    const dataMode = trueCount >= 4 ? 'full' as const : trueCount >= 2 ? 'partial' as const : 'simulated' as const

    // 8. Compose output
    const runId = `run_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    const auditResult: NormalizedAuditResult = {
      store: storeData,
      sliders,
      cqi: cqiScore,
      valuation,
      modules,
      evidenceState,
      evidenceConfidenceScore,
      dataMode,
      runId,
      createdAt: new Date().toISOString(),
      brandOverview,
    }

    // 9. Cache result
    await saveAuditResult(normalized, auditResult)

    return NextResponse.json(auditResult)
  } catch (err) {
    console.error('[API Audit] Server error:', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
