import { SliderInputs, NormalizedStoreData, ModuleOutputs, CQIScore } from './types'

/**
 * @deprecated Use computeCQIScore instead for comprehensive weighted composite grading.
 */
export function computeSimpleCQI(sliders: SliderInputs): CQIScore {
  let grade = 75

  // Penalty for high promo frequency (0–1)
  grade -= sliders.promoFrequency * 20

  // Penalty for high return rate (0–1)
  if (sliders.returnRate > 0.3) {
    grade -= (sliders.returnRate - 0.3) * 50
  }

  // Clamp
  if (grade > 100) grade = 100
  if (grade < 0) grade = 0

  const roundedGrade = Math.round(grade)

  let label = 'Capital Destruction Risk'
  if (roundedGrade >= 85) {
    label = 'Asset Compounder'
  } else if (roundedGrade >= 70) {
    label = 'Efficiency Opportunity'
  } else if (roundedGrade >= 55) {
    label = 'Signal Contaminated'
  } else if (roundedGrade >= 40) {
    label = 'Structurally Leaking'
  }

  return { grade: roundedGrade, label }
}

export function computeCQIScore(
  normalized: NormalizedStoreData,
  modules: ModuleOutputs,
  _verticalConfig?: Record<string, unknown>
): CQIScore {
  // 1. Module 1: Ad Signal Integrity (40% Weight)
  let health1 = 100
  if (modules.adSignal) {
    const signalDistortion = modules.adSignal.signalDistortionPercent ?? 0
    const couponDependency = modules.adSignal.couponDependencyImpact ?? 0
    health1 = (100 - signalDistortion) * 0.7 + (100 - couponDependency) * 0.3
  }

  // 2. Module 2: Stockout Conflict (25% Weight)
  let health2 = 90 // Default uncertainty fallback for missing data
  if (modules.stockout) {
    const deficitShare = modules.stockout.variantDeficitShare ?? 0
    const spend = normalized.sliders?.spend || 0
    const wasteShare = spend > 0 ? (modules.stockout.estimatedMonthlyWaste ?? 0) / spend : 0
    health2 = 100 - (deficitShare * 0.5 + wasteShare * 0.5) * 100
  }

  // 3. Module 3: Tech Stack Paradox (15% Weight)
  let health3 = 95 // Default uncertainty fallback for missing data
  if (modules.techStack) {
    if (!modules.techStack.leaksExistDespiteTools) {
      health3 = 100
    } else {
      const underutilizedCount = modules.techStack.toolsUnderutilized?.length || 0
      const penalty = 30 + underutilizedCount * 5
      health3 = Math.max(30, 100 - penalty)
    }
  }

  // 4. Module 4: AI Visibility (20% Weight)
  let health4 = 90 // Default uncertainty fallback for missing data
  if (modules.aiVisibility) {
    const indexScore = modules.aiVisibility.indexScore ?? 0
    const consensus = modules.aiVisibility.aiNarrativeConsensusLevel ?? 0
    const audienceScore = modules.aiVisibility.audienceAlignmentScore !== undefined
      ? modules.aiVisibility.audienceAlignmentScore
      : 100
    const geoScore = modules.aiVisibility.geoAlignmentScore !== undefined
      ? modules.aiVisibility.geoAlignmentScore
      : 100
    
    health4 = indexScore * 0.7 + consensus * 0.1 + audienceScore * 0.1 + geoScore * 0.1
  }

  // 5. Composite Score Calculation
  const rawComposite = health1 * 0.40 + health2 * 0.25 + health3 * 0.15 + health4 * 0.20
  const grade = Math.max(0, Math.min(100, Math.round(rawComposite)))

  let label = 'Capital Destruction Risk'
  if (grade >= 85) {
    label = 'Asset Compounder'
  } else if (grade >= 70) {
    label = 'Efficiency Opportunity'
  } else if (grade >= 55) {
    label = 'Signal Contaminated'
  } else if (grade >= 40) {
    label = 'Structurally Leaking'
  }

  return { grade, label }
}
