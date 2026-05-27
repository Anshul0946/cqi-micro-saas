import { SliderInputs, CategoryMacroBenchmarks, CompetitorBenchmark } from './types'
import { getBuiltWithTechStack, getMetaAds, getGoogleAds } from '@/lib/data'
import { computeCQIScore } from './scoring'
import { buildAdSignalModule } from './modules/adSignal'
import { computeAnnualRevenue, computeValuationBand } from './financial'

export async function runCompetitorBenchmark(
  competitorDomain: string,
  sliders: SliderInputs,
  macro: CategoryMacroBenchmarks
): Promise<CompetitorBenchmark | null> {
  try {
    const cleanDomain = competitorDomain.trim().toLowerCase()
    
    // Fetch BuiltWith tech stack data. Return null if competitor is not on Shopify.
    const techStackRaw = await getBuiltWithTechStack(cleanDomain)
    const isShopify = techStackRaw?.apps?.some((app) => app.toLowerCase().includes('shopify')) ?? false
    if (!techStackRaw || !isShopify) {
      console.log(`[Competitor Benchmark] Competitor ${cleanDomain} is not a valid Shopify store. Skipping.`)
      return null
    }

    const brandName = cleanDomain.split('.')[0].toUpperCase()

    // Fetch ad metrics in parallel
    const [metaAds, googleAds] = await Promise.all([
      getMetaAds(brandName, cleanDomain),
      getGoogleAds(brandName, cleanDomain),
    ])

    const activeAdsTotal = metaAds.length + googleAds.length

    // Construct lightweight store data object
    const competitorSliders: SliderInputs = {
      spend: sliders.spend,
      spendExact: sliders.spendExact,
      aov: sliders.aov,
      returnRate: sliders.returnRate,
      promoFrequency: sliders.promoFrequency,
      vertical: sliders.vertical,
    }

    const competitorStoreData = {
      domain: cleanDomain,
      brandName,
      sliders: competitorSliders,
      quantitativeMetrics: {
        productCount: techStackRaw.products?.length || 0,
        variantCount: techStackRaw.products?.reduce((acc: number, p) => acc + (p.variants?.length || 0), 0) || 0,
        activeMetaAds: metaAds.length,
        activeGoogleAds: googleAds.length,
        estimatedTraffic: null,
      },
      techStack: {
        apps: techStackRaw.apps || [],
        pixels: techStackRaw.pixels || [],
      },
      aiReadability: {
        productSchemaPresent: false,
        reviewSchemaPresent: false,
        orgSchemaPresent: false,
        crawlableReviews: false,
        missingSchemaTypes: ['Product', 'Review', 'Organization'],
      },
      products: techStackRaw.products?.map((p) => ({
        id: p.id,
        title: p.title,
        handle: p.handle,
        variants: p.variants?.map((v) => ({
          id: v.id,
          title: v.title,
          price: v.price,
          available: v.available,
        })) || [],
      })) || [],
    }

    // Build ad signal module to allow computeCQIScore to run
    const adSignal = buildAdSignalModule(competitorStoreData)
    
    const modules = {
      adSignal,
      stockout: null,
      techStack: null,
      aiVisibility: null,
      valuation: null,
    }

    // Compute CQI
    const cqiScore = computeCQIScore(competitorStoreData, modules)

    // Compute Base Valuation Estimate using primary sliders and macro
    const annualRevenue = computeAnnualRevenue(competitorSliders, macro)
    const valuationBand = computeValuationBand(annualRevenue, macro)
    const baseValuationEstimate = valuationBand.base

    return {
      domain: cleanDomain,
      cqiGrade: cqiScore.grade,
      cqiLabel: cqiScore.label,
      evidenceConfidenceScore: 40,
      dataMode: 'partial',
      aiVisibilityIndex: null, // skipped for competitor in v1
      activeAdsTotal,
      baseValuationEstimate,
    }
  } catch (err) {
    console.error(`[Competitor Benchmark] Failed to execute benchmark for domain: ${competitorDomain}`, err)
    return null
  }
}
