import { runApifyActor } from './client'

export interface GoogleAdRaw {
  id: string
  destinationUrl: string | null
  headline?: string
  adType?: string
}

export async function getGoogleAds(
  _brandName: string,
  domain: string
): Promise<GoogleAdRaw[]> {
  const actorId = process.env.APIFY_GOOGLE_ACTOR_ID || 'apify/google-ads-scraper'
  if (!process.env.APIFY_GOOGLE_ACTOR_ID) {
    console.info('[Apify Google Ads] APIFY_GOOGLE_ACTOR_ID is not configured. Using default: apify/google-ads-scraper')
  }

  const input = {
    domains: [domain],
    maxAds: 10,
  }

  try {
    const result = await runApifyActor<typeof input, Record<string, unknown>>({
      actorId,
      input,
      timeoutMs: 120000,
    })

    if (!result) return []

    const mapped = result.map((ad: Record<string, unknown>) => ({
      id: (ad.creativeId || ad.adId || ad.id || Math.random().toString()) as string,
      destinationUrl: (ad.previewUrl || ad.directImageUrl || ad.originUrl || ad.landingPageUrl || ad.landingPage || ad.link || null) as string | null,
      headline: (
        ad.text || ad.headline || ad.advertiserName || ad.advertiser_name ||
        (Array.isArray(ad.variants) && typeof ad.variants[0] === 'object' && ad.variants[0] !== null
          ? (ad.variants[0] as Record<string, unknown>).text || ''
          : '')
      ) as string,
      adType: (ad.adFormat || ad.format || ad.adType || 'IMAGE') as string,
    }))

    // Enforce Rule 3 slice
    return mapped.slice(0, 10)
  } catch (err) {
    console.error('[Google Ads Data] Error fetching Google ads, falling back to empty list:', err)
    return []
  }
}
