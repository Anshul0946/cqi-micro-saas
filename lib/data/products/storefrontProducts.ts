import { StoreProduct } from '../../cqi/types'
import { callAIModel } from '../nim/client'

export async function getStorefrontProducts(
  domain: string,
  vertical: string,
  prNarratives: string[]
): Promise<StoreProduct[]> {
  const cleanDomain = domain.replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0]
  
  // 1. First attempt: fetch public storefront products.json
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 6000)
    
    console.log(`[Storefront Products] Attempting to fetch products.json for: ${cleanDomain}`)
    const response = await fetch(`https://${cleanDomain}/products.json?limit=30`, {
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
        console.log(`[Storefront Products] Successfully fetched ${data.products.length} products from products.json`)
        interface RawProduct {
          id?: number | string
          title?: string
          handle?: string
          variants?: Array<{
            id?: number | string
            title?: string
            price?: string
            available?: boolean
          }>
        }
        return (data.products as RawProduct[]).map((p, idx: number) => ({
          id: Number(p.id) || idx + 1000,
          title: p.title || '',
          handle: p.handle || '',
          variants: Array.isArray(p.variants)
            ? p.variants.map((v, vIdx: number) => ({
                id: Number(v.id) || vIdx + 2000,
                title: v.title || 'Default Title',
                price: v.price || '0.00',
                available: v.available !== undefined ? !!v.available : true
              }))
            : [{ id: idx + 2000, title: 'Default Title', price: '0.00', available: true }]
        }))
      }
    } else {
      console.warn(`[Storefront Products] products.json returned status ${response.status}. Falling back to AI extraction.`)
    }
  } catch (err) {
    console.warn(`[Storefront Products] Failed to fetch products.json directly:`, err)
  }

  // 2. Fallback attempt: Extract best sellers using NIM and search narratives
  console.log(`[Storefront Products] Invoking NIM AI extraction fallback for: ${cleanDomain}`)
  const systemPrompt = `You are a product data extractor for the Customer Quality Index (CQI) micro-SaaS.
Analyze the provided brand domain, vertical, and PR narratives to identify the top 5-10 best-selling products or hero SKUs for this brand.
Return a strict JSON object containing a "products" array, where each product has the following structure:
{
  "id": number,
  "title": string,
  "handle": string,
  "variants": [
    {
      "id": number,
      "title": string,
      "price": string,
      "available": boolean
    }
  ]
}
Rules:
1. Product handles MUST be URL-friendly lowercase slugs matching typical Shopify product paths (e.g. "oversized-cocoon-cardigan" or "arrival-t-shirt").
2. "available" is a boolean representing the estimated current stock availability of the product variants (set to false if the product is reported as frequently out-of-stock, sold out, or having supply chain issues in the reviews/narratives).
Return only valid JSON. Do not include any explanation or markdown formatting outside the JSON block.`

  const userPayload = JSON.stringify({
    domain: cleanDomain,
    vertical,
    prNarratives
  })

  try {
    const resultJson = await callAIModel(systemPrompt, userPayload)
    const parsed = JSON.parse(resultJson)
    if (parsed && Array.isArray(parsed.products)) {
      console.log(`[Storefront Products] Successfully extracted ${parsed.products.length} products via NIM AI`)
      return parsed.products as StoreProduct[]
    }
  } catch (err) {
    console.error(`[Storefront Products] NIM AI extraction fallback failed:`, err)
  }

  // 3. Last fallback: return empty list
  return []
}
