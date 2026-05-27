import { describe, it, expect } from 'vitest'
import { computeSimpleCQI, computeCQIScore } from '../../lib/cqi/scoring'

describe('CQI Scoring Logic - computeSimpleCQI', () => {
  it('calculates baseline score when leaks are low', () => {
    const score = computeSimpleCQI({
      spend: 25000,
      aov: 90,
      returnRate: 0.05,
      promoFrequency: 0.1, // low promo
      vertical: 'Apparel',
    })

    expect(score.grade).toBeGreaterThanOrEqual(70)
    expect(score.grade).toBeLessThanOrEqual(100)
    expect(typeof score.label).toBe('string')
    expect(score.label).toBe('Efficiency Opportunity')
  })

  it('penalizes high promo and return rates', () => {
    const lowLeak = computeSimpleCQI({
      spend: 10000,
      aov: 80,
      returnRate: 0.05,
      promoFrequency: 0.1,
      vertical: 'Apparel',
    })

    const highLeak = computeSimpleCQI({
      spend: 10000,
      aov: 80,
      returnRate: 0.5,
      promoFrequency: 0.9,
      vertical: 'Apparel',
    })

    expect(highLeak.grade).toBeLessThan(lowLeak.grade)
    expect(highLeak.grade).toBeLessThan(60)
  })

  it('correctly clamps scores within [0, 100]', () => {
    const perfectScore = computeSimpleCQI({
      spend: 10000,
      aov: 80,
      returnRate: 0.0,
      promoFrequency: 0.0,
      vertical: 'Apparel',
    })
    expect(perfectScore.grade).toBeLessThanOrEqual(100)

    const terribleScore = computeSimpleCQI({
      spend: 10000,
      aov: 80,
      returnRate: 0.6,
      promoFrequency: 1.0,
      vertical: 'Apparel',
    })
    expect(terribleScore.grade).toBeGreaterThanOrEqual(0)
  })
})

describe('CQI Scoring Logic - computeCQIScore', () => {
  it('calculates composite grade with high distortion but strong AI visibility', () => {
    const normalized = {
      sliders: { spend: 10000, aov: 100, returnRate: 0.1, promoFrequency: 0.2, vertical: 'Apparel' }
    } as any

    const modules = {
      adSignal: { signalDistortionPercent: 80, couponDependencyImpact: 20 }, // health1 = 20 * 0.7 + 80 * 0.3 = 38
      stockout: { variantDeficitShare: 0.1, estimatedMonthlyWaste: 1000 }, // health2 = 100 - (0.1 * 0.5 + 0.1 * 0.5) * 100 = 90
      techStack: { leaksExistDespiteTools: false }, // health3 = 100
      aiVisibility: { indexScore: 100, aiNarrativeConsensusLevel: 100, audienceAlignmentScore: 100, geoAlignmentScore: 100 } // health4 = 100
    } as any

    const score = computeCQIScore(normalized, modules)
    // raw = 38 * 0.40 (15.2) + 90 * 0.25 (22.5) + 100 * 0.15 (15) + 100 * 0.20 (20) = 72.7 -> Math.round = 73
    expect(score.grade).toBe(73)
    expect(score.label).toBe('Efficiency Opportunity')
  })

  it('calculates composite grade with severe stockouts but good tech stack', () => {
    const normalized = {
      sliders: { spend: 50000, aov: 100, returnRate: 0.05, promoFrequency: 0.1, vertical: 'Apparel' }
    } as any

    const modules = {
      adSignal: { signalDistortionPercent: 10, couponDependencyImpact: 10 }, // health1 = 90
      stockout: { variantDeficitShare: 0.8, estimatedMonthlyWaste: 40000 }, // health2 = 100 - (0.8 * 0.5 + 0.8 * 0.5) * 100 = 20
      techStack: { leaksExistDespiteTools: false }, // health3 = 100
      aiVisibility: { indexScore: 90, aiNarrativeConsensusLevel: 90, audienceAlignmentScore: 90, geoAlignmentScore: 90 } // health4 = 90
    } as any

    const score = computeCQIScore(normalized, modules)
    // raw = 90 * 0.40 (36) + 20 * 0.25 (5) + 100 * 0.15 (15) + 90 * 0.20 (18) = 74
    expect(score.grade).toBe(74)
    expect(score.label).toBe('Efficiency Opportunity')
  })

  it('handles missing/null modules with uncertainty fallback scoring instead of 0', () => {
    const normalized = {
      sliders: { spend: 10000, aov: 100, returnRate: 0.05, promoFrequency: 0.1, vertical: 'Apparel' }
    } as any

    const modules = {
      adSignal: { signalDistortionPercent: 10, couponDependencyImpact: 10 }, // health1 = 90
      stockout: null, // fallback health2 = 90
      techStack: null, // fallback health3 = 95
      aiVisibility: null // fallback health4 = 90
    } as any

    const score = computeCQIScore(normalized, modules)
    // raw = 90 * 0.40 (36) + 90 * 0.25 (22.5) + 95 * 0.15 (14.25) + 90 * 0.20 (18) = 90.75 -> Math.round = 91
    expect(score.grade).toBe(91)
    expect(score.label).toBe('Asset Compounder')
  })
})
