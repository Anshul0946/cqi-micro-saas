import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Supabase Client Unit Tests
 * 
 * The Supabase client module initializes its connection at import time
 * based on environment variables. In test environments without real
 * Supabase credentials, it falls back to in-memory cache mode.
 * These tests verify the in-memory fallback behavior and the public API contract.
 */

// Mock the supabase-js module to prevent real connections
vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => null),
}))

// Mock normalizeDomain to test consistency
vi.mock('../../lib/utils/validation', () => ({
  normalizeDomain: (d: string) => {
    if (!d) return ''
    let cleaned = d.trim().toLowerCase()
    cleaned = cleaned.replace(/^(https?:\/\/)?(www\.)?/, '')
    cleaned = cleaned.split('/')[0]
    cleaned = cleaned.split('?')[0]
    return cleaned
  },
}))

import { getAuditFromCache, saveAuditResult } from '../../lib/data/supabase/client'
import type { NormalizedAuditResult } from '../../lib/cqi/types'

function buildMockResult(overrides: Partial<NormalizedAuditResult> = {}): NormalizedAuditResult {
  return {
    store: {
      domain: 'test.com',
      brandName: 'Test',
      sliders: { spend: 10000, aov: 50, returnRate: 0.1, promoFrequency: 0.2, vertical: 'Apparel' },
      quantitativeMetrics: { productCount: 10, variantCount: 20, activeMetaAds: 3, activeGoogleAds: 2, estimatedTraffic: null },
      techStack: { apps: [], pixels: [] },
      aiReadability: { productSchemaPresent: true, reviewSchemaPresent: false, orgSchemaPresent: true, crawlableReviews: false, missingSchemaTypes: ['Review'] },
      products: [],
    },
    sliders: { spend: 10000, aov: 50, returnRate: 0.1, promoFrequency: 0.2, vertical: 'Apparel' },
    cqi: { grade: 72, label: 'Signal Contaminated' },
    valuation: { annualRevenue: 120000, idealValueBear: 180000, idealValueBase: 300000, idealValueBull: 420000, riskDiscountPercent: 15, equityLoss: 45000 },
    modules: { adSignal: null, stockout: null, techStack: null, aiVisibility: null, valuation: null, competitorBenchmark: null },
    evidenceState: { shopify: true, ads: true, techStack: true, reviews: false, schema: true },
    evidenceConfidenceScore: 80,
    dataMode: 'partial' as const,
    runId: 'run_test_123',
    createdAt: new Date().toISOString(),
    ...overrides,
  }
}

describe('Supabase Client — In-Memory Fallback Mode', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAuditFromCache', () => {
    it('returns null when no cached result exists for domain', async () => {
      const result = await getAuditFromCache('nonexistent.com')
      expect(result).toBeNull()
    })

    it('returns cached result after saveAuditResult stores it in memory', async () => {
      const mockResult = buildMockResult({ cqi: { grade: 85, label: 'Test Grade' } })
      
      // Save to in-memory cache
      await saveAuditResult('memtest.com', mockResult)

      // Read back from in-memory cache
      const cached = await getAuditFromCache('memtest.com')
      expect(cached).toBeTruthy()
      expect(cached?.cqi.grade).toBe(85)
      expect(cached?.cqi.label).toBe('Test Grade')
    })

    it('normalizes domain consistently between save and read', async () => {
      const mockResult = buildMockResult({ cqi: { grade: 60, label: 'Normalized' } })
      
      // Save with protocol and www
      await saveAuditResult('https://www.NormTest.COM/path', mockResult)

      // Read with different formatting
      const cached = await getAuditFromCache('http://normtest.com')
      expect(cached).toBeTruthy()
      expect(cached?.cqi.grade).toBe(60)
    })

    it('handles empty domain string gracefully', async () => {
      const result = await getAuditFromCache('')
      expect(result).toBeNull()
    })
  })

  describe('saveAuditResult', () => {
    it('does not throw when saving to memory cache', async () => {
      const mockResult = buildMockResult()
      await expect(saveAuditResult('safe.com', mockResult)).resolves.not.toThrow()
    })

    it('overwrites previous result for the same domain', async () => {
      const result1 = buildMockResult({ cqi: { grade: 40, label: 'First' } })
      const result2 = buildMockResult({ cqi: { grade: 90, label: 'Second' } })
      
      await saveAuditResult('overwrite.com', result1)
      const first = await getAuditFromCache('overwrite.com')
      expect(first?.cqi.grade).toBe(40)

      await saveAuditResult('overwrite.com', result2)
      const second = await getAuditFromCache('overwrite.com')
      expect(second?.cqi.grade).toBe(90)
      expect(second?.cqi.label).toBe('Second')
    })

    it('stores results for multiple different domains independently', async () => {
      const resultA = buildMockResult({ cqi: { grade: 55, label: 'Brand A' } })
      const resultB = buildMockResult({ cqi: { grade: 78, label: 'Brand B' } })
      
      await saveAuditResult('brandA.com', resultA)
      await saveAuditResult('brandB.com', resultB)

      const cachedA = await getAuditFromCache('brandA.com')
      const cachedB = await getAuditFromCache('brandB.com')
      
      expect(cachedA?.cqi.grade).toBe(55)
      expect(cachedB?.cqi.grade).toBe(78)
    })
  })

  describe('Audit → Report flow simulation', () => {
    it('simulates POST /api/audit then GET /api/report flow', async () => {
      const auditResult = buildMockResult({
        store: {
          domain: 'resparkle.com.au',
          brandName: 'Resparkle',
          sliders: { spend: 50000, aov: 80, returnRate: 0.15, promoFrequency: 0.5, vertical: 'Apparel' },
          quantitativeMetrics: { productCount: 25, variantCount: 40, activeMetaAds: 5, activeGoogleAds: 3, estimatedTraffic: null },
          techStack: { apps: ['Shopify', 'Klaviyo'], pixels: ['fb', 'google'] },
          aiReadability: { productSchemaPresent: true, reviewSchemaPresent: true, orgSchemaPresent: true, crawlableReviews: true, missingSchemaTypes: [] },
          products: [],
        },
        cqi: { grade: 64, label: 'Signal Contaminated' },
        dataMode: 'full' as const,
      })

      // Step 1: Audit route saves the result
      await saveAuditResult('resparkle.com.au', auditResult)

      // Step 2: Report route reads it back
      const cached = await getAuditFromCache('resparkle.com.au')
      
      expect(cached).not.toBeNull()
      expect(cached?.store.domain).toBe('resparkle.com.au')
      expect(cached?.cqi.grade).toBe(64)
      expect(cached?.cqi.label).toBe('Signal Contaminated')
      expect(cached?.dataMode).toBe('full')
      expect(cached?.modules).toBeDefined()
    })

    it('returns null for a domain that was never audited', async () => {
      const result = await getAuditFromCache('never-audited.com')
      expect(result).toBeNull()
    })
  })
})
