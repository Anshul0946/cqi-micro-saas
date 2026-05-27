import { runApifyActor } from './client'
import { StoreProduct } from '@/lib/cqi/types'

export interface BuiltWithScrapedData {
  domain: string
  apps: string[]
  pixels: string[]
  products?: StoreProduct[]
}

export async function getBuiltWithTechStack(domain: string): Promise<BuiltWithScrapedData | null> {
  const actorId = process.env.APIFY_TECH_STACK_ACTOR_ID || 'builtwith/builtwith-official-technology-scraper'
  if (!process.env.APIFY_TECH_STACK_ACTOR_ID) {
    console.info('[Apify BuiltWith Scraper] APIFY_TECH_STACK_ACTOR_ID is not configured. Using default: builtwith/builtwith-official-technology-scraper')
  }

  const input = {
    startDomains: [domain],
    maxRequestsPerCrawl: 1,
  }

  try {
    const results = await runApifyActor<typeof input, Record<string, unknown>>({
      actorId,
      input,
      timeoutMs: 120000,
    })

    if (!results || results.length === 0) {
      return {
        domain,
        apps: [],
        pixels: [],
      }
    }

    const raw = results[0]
    const rawTechs = Array.isArray(raw.techs) ? raw.techs : []

    const apps: string[] = []
    const pixels: string[] = []

    for (const tech of rawTechs) {
      if (tech && typeof tech === 'object') {
        const name = (tech as Record<string, unknown>).name
        if (typeof name === 'string' && name.trim()) {
          apps.push(name)

          const tag = typeof (tech as Record<string, unknown>).tag === 'string'
            ? String((tech as Record<string, unknown>).tag).toLowerCase()
            : ''
          const categories = Array.isArray((tech as Record<string, unknown>).categories)
            ? ((tech as Record<string, unknown>).categories as unknown[]).map((c) => String(c).toLowerCase())
            : []
          const lowerName = name.toLowerCase()

          const isAnalyticsOrPixel =
            tag === 'analytics' ||
            tag === 'advertising' ||
            lowerName.includes('pixel') ||
            lowerName.includes('analytics') ||
            lowerName.includes('tag') ||
            lowerName.includes('conversion') ||
            categories.some((c) =>
              c.includes('analytics') ||
              c.includes('advertising') ||
              c.includes('tracking')
            )

          if (isAnalyticsOrPixel) {
            pixels.push(name)
          }
        }
      }
    }

    return {
      domain,
      apps,
      pixels,
    }
  } catch (err) {
    console.error('[BuiltWith Scraper] Scraper execution failed:', err)
    return {
      domain,
      apps: [],
      pixels: [],
    }
  }
}
