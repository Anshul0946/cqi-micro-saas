import { runApifyActor } from './client'

export interface MetaAdRaw {
  id: string
  creativeType: 'image' | 'video' | 'carousel' | string
  destinationUrl: string | null
  primaryText?: string
  headline?: string
  startedAt?: string
}

export async function getMetaAds(
  brandName: string,
  domain: string
): Promise<MetaAdRaw[]> {
  const actorId = process.env.APIFY_META_ACTOR_ID || 'solidcode/meta-ads-library-scraper'
  if (!process.env.APIFY_META_ACTOR_ID) {
    console.info('[Apify Meta Ads] APIFY_META_ACTOR_ID is not configured. Using default: solidcode/meta-ads-library-scraper')
  }

  const input = {
    searchTerms: [brandName, domain],
    adActiveStatus: 'ACTIVE',
    country: 'ALL',
    mediaType: 'ALL',
    scrapeAdDetails: true,
    includeAboutPage: true,
    maxResults: 10,
  }

  try {
    const result = await runApifyActor<typeof input, Record<string, unknown>>({
      actorId,
      input,
      timeoutMs: 120000,
    })

    if (!result) return []

    const mapped: MetaAdRaw[] = []

    for (const ad of result) {
      const id = (ad.adArchiveID || ad.archiveId || ad.adArchiveId || ad.id || ad.adId) as string | undefined
      const headline = (ad.headline || ad.adTitle || ad.title || ad.ad_title || ad.ctaCaption || '') as string
      const primaryText = (ad.adText || ad.primaryText || ad.bodyText || ad.text || ad.body || '') as string
      const destinationUrl = (ad.ctaLink || ad.landingPageUrl || ad.landingPage || ad.link || ad.destinationUrl || ad.previewUrl || null) as string | null
      const creativeType = (ad.mediaType || ad.creativeType || ad.format || 'image') as string
      const startedAt = (ad.startDate || ad.adCreationTime || ad.startedAt || ad.firstShownAt || ad.started_at || '') as string

      // Filter out items that: Do not have a valid ad id AND lack core creative fields (headline/text/URL)
      const hasAdId = !!id
      const hasCreative = !!(headline || primaryText || destinationUrl)

      if (!hasAdId && !hasCreative) {
        continue // Skip profile metadata record
      }

      mapped.push({
        id: id || Math.random().toString(),
        creativeType,
        destinationUrl,
        primaryText,
        headline,
        startedAt,
      })
    }

    // Hard limit returned ads to max 10
    return mapped.slice(0, 10)
  } catch (err) {
    console.error('[Meta Ads Data] Error fetching meta ads, falling back to empty list:', err)
    return []
  }
}

