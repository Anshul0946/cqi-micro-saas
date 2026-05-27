import { describe, it, expect, vi } from 'vitest'
import { POST } from '../../app/api/audit/route'
import { NextRequest } from 'next/server'

// Mock the BuiltWith tech stack scraper returning apps, pixels, and a 50% OOS product for testing
vi.mock('../../lib/data/apify/builtWith', () => ({
  getBuiltWithTechStack: vi.fn((domain) =>
    Promise.resolve({
      domain,
      apps: ['Loox', 'Triple Whale', 'Klaviyo', 'Shopify'],
      pixels: ['Facebook Pixel'],
      products: [
        {
          id: 1,
          title: 'Cool T-Shirt',
          handle: 'cool-t-shirt',
          variants: [
            { id: 10, title: 'S', price: '25.00', available: true },
            { id: 11, title: 'M', price: '25.00', available: false }, // OOS (50% OOS ratio)
          ],
        },
      ],
    })
  ),
}))

// Mock ad scrappers
vi.mock('../../lib/data/apify/metaAds', () => ({
  getMetaAds: vi.fn(() =>
    Promise.resolve([
      { id: 'ad_meta_1', creativeType: 'image', destinationUrl: 'https://testbrand.com/products/cool-t-shirt' },
    ])
  ),
}))

vi.mock('../../lib/data/apify/googleAds', () => ({
  getGoogleAds: vi.fn(() => Promise.resolve([])),
}))

vi.mock('../../lib/data/apify/googleSearch', () => ({
  getCategoryBenchmarks: vi.fn(() =>
    Promise.resolve({
      cpc: 1.0,
      conversionRate: 0.02,
      bearMultiple: 1.5,
      baseMultiple: 2.5,
      bullMultiple: 4.0,
      requiredMargin: 0.60,
    })
  ),
  getBrandPRContext: vi.fn(() =>
    Promise.resolve({
      hasAiOverview: true,
      googleAiNarrative: 'This is a test AI overview narrative.',
      googleAiCitations: ['https://testbrand.com'],
      perplexityAnswerSummary: 'Perplexity summary',
      chatGptAnswerSummary: 'ChatGPT summary',
      copilotAnswerSummary: 'Copilot summary',
      geminiAnswerSummary: 'Gemini summary',
      aiNarrativeConsensusLevel: 80,
      organicCompetitorDomains: ['competitor1.com'],
      brandReviewSnippets: {
        positive: [
          { text: 'Great fit and quality!', rating: 5, source: 'Google Search' },
          { text: 'Love this brand.', rating: 5, source: 'Google Search' },
          { text: 'Amazing customer support.', rating: 5, source: 'Google Search' },
          { text: 'Fast delivery, highly recommend!', rating: 5, source: 'Google Search' }
        ],
        negative: [
          { text: 'Slow shipping.', rating: 2, source: 'Google Search' },
          { text: 'Sizing runs small.', rating: 3, source: 'Google Search' }
        ]
      },
      primaryAudienceHints: ['young shoppers'],
      latestNewsHeadlines: [
        { title: 'Test brand opens new store', url: 'https://news.com/1', date: '2026-05-25' }
      ],
      organicCompetitorCount: 3,
      hasAds: true,
      estimatedGrossMargin: 0.65,
      estimatedGrossMarginRange: '65%',
      brandTrafficScale: 'mid',
      audienceAlignmentScore: 100,
      geoAlignmentScore: 100,
      audienceGeoNarrative: 'Aligned.',
      aiNarrative: 'This is a test AI overview narrative.',
      referenceUrls: ['https://testbrand.com'],
    })
  ),
}))

// Mock global fetch
global.fetch = vi.fn((url: string) => {
  if (url.includes('/products.json')) {
    return Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve({
        products: [
          {
            id: 1,
            title: 'Cool T-Shirt',
            handle: 'cool-t-shirt',
            variants: [
              { id: 10, title: 'S', price: '25.00', available: true },
              { id: 11, title: 'M', price: '25.00', available: false },
            ],
          },
        ],
      }),
    }) as any
  }
  return Promise.resolve({
    ok: true,
    status: 200,
    text: () => Promise.resolve('<html><head><script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Test Brand"}</script></head><body></body></html>'),
  }) as any
})

// Mock NIM AI client
vi.mock('../../lib/data/nim/client', () => ({
  callAIModel: vi.fn((systemPrompt, userContent) => {
    let input: any = {}
    try {
      input = JSON.parse(userContent)
    } catch (e) {}

    if (systemPrompt.includes('data normalizer')) {
      return Promise.resolve(
        JSON.stringify({
          domain: input.sliders?.domain || 'testbrand.com',
          brandName: 'TESTBRAND',
          sliders: input.sliders || { spend: 10000, aov: 100, returnRate: 0.1, promoFrequency: 0.2, vertical: 'Apparel' },
          quantitativeMetrics: {
            productCount: 1,
            variantCount: 2,
            activeMetaAds: 1,
            activeGoogleAds: 0,
            estimatedTraffic: null,
          },
          techStack: {
            apps: ['Loox', 'Triple Whale', 'Klaviyo'],
            pixels: ['Facebook Pixel'],
          },
          aiReadability: {
            productSchemaPresent: true,
            reviewSchemaPresent: false,
            orgSchemaPresent: false,
            crawlableReviews: false,
            missingSchemaTypes: ['Organization', 'Review'],
          },
        })
      )
    }

    if (systemPrompt.includes('product data extractor')) {
      return Promise.resolve(
        JSON.stringify({
          products: [
            {
              id: 1,
              title: 'Cool T-Shirt',
              handle: 'cool-t-shirt',
              variants: [
                { id: 10, title: 'S', price: '25.00', available: true },
                { id: 11, title: 'M', price: '25.00', available: false }
              ]
            }
          ]
        })
      )
    }

    if (systemPrompt.includes('schema.org markup auditor')) {
      return Promise.resolve(
        JSON.stringify({
          productSchemaPresent: true,
          orgSchemaPresent: false,
          faqSchemaPresent: true,
          reviewSchemaPresent: false,
          missingSchemaTypes: ['Organization', 'Review']
        })
      )
    }

    if (systemPrompt.includes('DTC brands')) {
      return Promise.resolve("Pixel value is distorted compared to true profit because of returns and promos.")
    }

    if (systemPrompt.includes('technology consultant')) {
      return Promise.resolve(
        JSON.stringify({
          detectedPremiumTools: ['Triple Whale', 'Klaviyo'],
          estimatedAnnualSaasSpend: 9500,
          toolsUnderutilized: ['Triple Whale', 'Klaviyo'],
          leaksExistDespiteTools: true,
          leakNarrative: "You are paying for premium tools like Triple Whale but still leaking signal."
        })
      )
    }

    if (systemPrompt.includes('brand intelligence analyst')) {
      return Promise.resolve(
        JSON.stringify({
          niche: 'Tea and teaware',
          category: 'CPG',
          brandDescription: 'Firebelly Tea provides premium teas and accessories.',
          primaryAudience: 'Tea lovers',
          mainProductTypes: 'Tea, teaware',
          bestSellerProducts: ['Jasmine Green', 'Travel Mug'],
          onsitePopups: '10% off email popup'
        })
      )
    }

    return Promise.resolve(JSON.stringify({}))
  }),
}))

// Mock Supabase Cache Client
vi.mock('../../lib/data/supabase/client', () => ({
  getAuditFromCache: vi.fn(() => Promise.resolve(null)),
  saveAuditResult: vi.fn(() => Promise.resolve()),
}))

describe('Audit Route Integration Test', () => {
  it('successfully executes the audit pipeline and calculates Module 1 & Module 2 outputs', async () => {
    const req = new NextRequest('http://localhost:3000/api/audit', {
      method: 'POST',
      body: JSON.stringify({
        domain: 'https://testbrand.com',
        spend: 30000,
        aov: 100,
        returnRate: 0.1,
        promoFrequency: 0.2,
        vertical: 'Apparel',
      }),
    })

    const response = await POST(req)
    expect(response.status).toBe(200)

    const data = await response.json()
    expect(data.store.domain).toBe('testbrand.com')
    expect(data.dataMode).toBe('full')
    expect(data.evidenceState.ads).toBe(true)

    // Module 1 assertions
    expect(data.modules.adSignal).not.toBeNull()
    expect(data.modules.adSignal.passedPixelValue).toBe(100)
    expect(data.modules.adSignal.realUnitProfit).toBe(100 * 0.65 * 0.9)
    expect(data.modules.adSignal.signalDistortionPercent).toBeCloseTo(41.5, 1)

    // Module 2 assertions
    expect(data.modules.stockout).not.toBeNull()
    expect(data.modules.stockout.conflictUrls.length).toBe(1)
    expect(data.modules.stockout.conflictUrls[0].url).toBe('https://testbrand.com/products/cool-t-shirt')
    expect(data.modules.stockout.conflictUrls[0].stockoutRatio).toBe(0.5)
    expect(data.modules.stockout.variantDeficitShare).toBe(0.5)
    // 50% stockout waste on 30000 spend -> 15000
    expect(data.modules.stockout.estimatedMonthlyWaste).toBe(15000)
    expect(data.modules.stockout.dreamStateDollarImpact).toBe(15000)

    // Module 3 assertions
    expect(data.modules.techStack).not.toBeNull()
    expect(data.modules.techStack.detectedPremiumTools).toContain('Triple Whale')
    expect(data.modules.techStack.detectedPremiumTools).toContain('Klaviyo')
    expect(data.modules.techStack.estimatedAnnualSaasSpend).toBe(9500)
    expect(data.modules.techStack.leaksExistDespiteTools).toBe(true)
    expect(data.modules.techStack.toolsUnderutilized).toContain('Triple Whale')
    expect(data.modules.techStack.toolsUnderutilized).toContain('Klaviyo')
    expect(data.modules.techStack.dreamStateDollarImpact).toBe(15000 * 12 + 9500) // 189500

    // Module 4 assertions
    expect(data.modules.aiVisibility).not.toBeNull()
    expect(data.modules.aiVisibility.indexScore).toBe(60) // schema(40) + reviews(20) = 60
    expect(data.modules.aiVisibility.schemaValid).toBe(false)
    expect(data.modules.aiVisibility.crawlableReviews).toBe(true)
    expect(data.modules.aiVisibility.missingSchemaTypes).toContain('Organization')
    expect(data.modules.aiVisibility.missingSchemaTypes).toContain('Review')
    expect(data.modules.aiVisibility.dreamStateDollarImpact).toBe((100 - 60) * 500) // 20000

    // Module 5 (Valuation) assertions
    expect(data.valuation).not.toBeNull()
    expect(data.valuation.annualRevenue).toBe(1000000) // floor
    expect(data.valuation.idealValueBear).toBe(1500000)
    expect(data.valuation.idealValueBase).toBe(2500000)
    expect(data.valuation.idealValueBull).toBe(4000000)
    expect(data.valuation.riskDiscountPercent).toBeGreaterThan(0)
    expect(data.valuation.equityLoss).toBeGreaterThan(0)

    expect(data.modules.valuation).not.toBeNull()
    expect(data.modules.valuation.idealValueBase).toBe(2500000)
    expect(data.modules.valuation.equityLoss).toBe(data.valuation.equityLoss)
  })

  it('scales estimated monthly waste proportionally to the spend parameter', async () => {
    const reqLowSpend = new NextRequest('http://localhost:3000/api/audit', {
      method: 'POST',
      body: JSON.stringify({
        domain: 'https://testbrand.com',
        spend: 10000,
        aov: 100,
        returnRate: 0.1,
        promoFrequency: 0.2,
        vertical: 'Apparel',
      }),
    })

    const reqHighSpend = new NextRequest('http://localhost:3000/api/audit', {
      method: 'POST',
      body: JSON.stringify({
        domain: 'https://testbrand.com',
        spend: 50000,
        aov: 100,
        returnRate: 0.1,
        promoFrequency: 0.2,
        vertical: 'Apparel',
      }),
    })

    const [resLow, resHigh] = await Promise.all([POST(reqLowSpend), POST(reqHighSpend)])
    const lowData = await resLow.json()
    const highData = await resHigh.json()

    // 50% stockout waste on 10000 -> 5000
    expect(lowData.modules.stockout.estimatedMonthlyWaste).toBe(5000)
    // 50% stockout waste on 50000 -> 25000
    expect(highData.modules.stockout.estimatedMonthlyWaste).toBe(25000)

    // Valuation scales upwards with spend
    expect(lowData.valuation.annualRevenue).toBe(1000000) // floor
    expect(highData.valuation.annualRevenue).toBe(1200000) // (50000/1) * 0.02 * 100 * 12 = 1.2M
    expect(highData.valuation.idealValueBase).toBeGreaterThan(lowData.valuation.idealValueBase)
  })

  it('returns 400 bad request for invalid input configurations', async () => {
    const req = new NextRequest('http://localhost:3000/api/audit', {
      method: 'POST',
      body: JSON.stringify({
        domain: '',
        spend: -50,
        aov: 75,
        returnRate: 2.5,
        promoFrequency: 0.25,
        vertical: 'Apparel',
      }),
    })

    const response = await POST(req)
    expect(response.status).toBe(400)

    const data = await response.json()
    expect(data.error).toBeDefined()
  })

  it('runs audit pipeline and verifies brandOverview is populated correctly', async () => {
    const req = new NextRequest('http://localhost:3000/api/audit', {
      method: 'POST',
      body: JSON.stringify({
        domain: 'https://testbrand.com',
        spend: 30000,
        aov: 100,
        returnRate: 0.1,
        promoFrequency: 0.2,
        vertical: 'Apparel',
      }),
    })

    const response = await POST(req)
    expect(response.status).toBe(200)

    const data = await response.json()
    expect(data.brandOverview).toBeDefined()
    expect(data.brandOverview.niche).toBe('Tea and teaware')
    expect(data.brandOverview.category).toBe('CPG')
    expect(data.brandOverview.brandDescription).toBe('Firebelly Tea provides premium teas and accessories.')
    expect(data.brandOverview.bestSellerProducts).toContain('Jasmine Green')
  })

  it('runs audit pipeline and automatically benchmarks competitor from organicCompetitorDomains', async () => {
    // Run to get result with auto competitor
    const req = new NextRequest('http://localhost:3000/api/audit', {
      method: 'POST',
      body: JSON.stringify({
        domain: 'https://testbrand.com',
        spend: 30000,
        aov: 100,
        returnRate: 0.1,
        promoFrequency: 0.2,
        vertical: 'Apparel',
      }),
    })

    const response = await POST(req)
    expect(response.status).toBe(200)

    const data = await response.json()

    // Assert competitorBenchmark is present and automatically matched to 'competitor1.com'
    expect(data.modules.competitorBenchmark).not.toBeNull()
    expect(data.modules.competitorBenchmark.domain).toBe('competitor1.com')
    expect(data.modules.competitorBenchmark.cqiGrade).toBeDefined()
    expect(data.modules.competitorBenchmark.baseValuationEstimate).toBe(2500000)
    expect(data.modules.competitorBenchmark.activeAdsTotal).toBe(1)
  })
})
