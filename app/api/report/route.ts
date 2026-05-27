import { NextRequest, NextResponse } from 'next/server'
import { normalizeDomain, isValidDomain } from '@/lib/utils/validation'

export const dynamic = 'force-dynamic'
import { getAuditFromCache } from '@/lib/data/supabase/client'

async function checkIsShopifyStore(domain: string): Promise<boolean> {
  const cleanDomain = domain.replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0]

  // Heuristic 1: Ends with .myshopify.com
  if (cleanDomain.endsWith('.myshopify.com')) {
    return true
  }

  // Heuristic 2: Probe products.json?limit=1
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 3500)

    const response = await fetch(`https://${cleanDomain}/products.json?limit=1`, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json'
      },
      signal: controller.signal
    })
    clearTimeout(timeoutId)
    if (response.ok) {
      const data = await response.json()
      if (data && Array.isArray(data.products)) {
        return true
      }
    }
  } catch (_err) {
    // Ignore and proceed
  }

  // Heuristic 3: Probe homepage HTML for Shopify signatures
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 3500)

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
      const isShopify =
        html.includes('cdn.shopify.com') ||
        html.includes('shopify-payment-button') ||
        html.includes('Shopify.theme') ||
        html.includes('Shopify.shop')
      return isShopify
    }
  } catch (_err) {
    // Ignore
  }

  return false
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const domain = searchParams.get('domain')

    if (!domain) {
      return NextResponse.json({ error: 'Missing domain parameter.' }, { status: 400 })
    }

    const normalized = normalizeDomain(domain)
    if (!normalized || !isValidDomain(normalized)) {
      return NextResponse.json({ error: 'Invalid domain format.' }, { status: 400 })
    }

    const cached = await getAuditFromCache(normalized)
    if (!cached) {
      const isShopify = await checkIsShopifyStore(normalized)
      if (!isShopify) {
        return NextResponse.json(
          { error: 'This domain does not appear to be a Shopify store. CQI diagnostic requires a Shopify-compatible storefront structure.' },
          { status: 422 }
        )
      }
      return NextResponse.json({ error: 'Audit report not found.' }, { status: 404 })
    }

    return NextResponse.json(cached)
  } catch (err) {
    console.error('[API Report] Server error:', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
