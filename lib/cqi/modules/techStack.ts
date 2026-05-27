import {
  NormalizedStoreData,
  ModuleAdSignalOutput,
  ModuleStockoutOutput,
  ModuleTechStackOutput,
} from '../types'

export const PREMIUM_TOOL_COSTS: Record<string, { label: string; annualCost: number }> = {
  'triple whale': { label: 'Triple Whale', annualCost: 6000 },
  'elevar': { label: 'Elevar', annualCost: 4000 },
  'lifetimely': { label: 'Lifetimely', annualCost: 3000 },
  'klaviyo': { label: 'Klaviyo', annualCost: 3500 },
  'postscript': { label: 'Postscript', annualCost: 3000 },
  'attentive': { label: 'Attentive', annualCost: 4000 },
  'reviews.io': { label: 'Reviews.io', annualCost: 2500 },
  'okendo': { label: 'Okendo', annualCost: 2500 },
  'judge.me': { label: 'Judge.me', annualCost: 1000 },
}

export function buildTechStackModule(args: {
  normalized: NormalizedStoreData
  adSignal: ModuleAdSignalOutput | null
  stockout: ModuleStockoutOutput | null
  aiClassifiedTech?: {
    detectedPremiumTools: string[]
    estimatedAnnualSaasSpend: number
    toolsUnderutilized: string[]
    leaksExistDespiteTools: boolean
    leakNarrative?: string
  } | null
}): ModuleTechStackOutput {
  const apps = args.normalized.techStack?.apps || []
  const adSignal = args.adSignal
  const stockout = args.stockout

  const dreamStateDescription =
    'Your analytics and marketing tools work in concert to eliminate basic signal and inventory leaks, so every dollar of SaaS spend amplifies clean ROAS rather than masking structural issues.'

  // If AI classified tech is available, leverage it
  if (args.aiClassifiedTech) {
    const detectedPremiumTools = args.aiClassifiedTech.detectedPremiumTools || []
    const estimatedAnnualSaasSpend = args.aiClassifiedTech.estimatedAnnualSaasSpend || 0
    const toolsUnderutilized = args.aiClassifiedTech.toolsUnderutilized || []
    const leaksExistDespiteTools = !!args.aiClassifiedTech.leaksExistDespiteTools

    let dreamStateDollarImpact = 0
    if (leaksExistDespiteTools) {
      const stockoutWaste = stockout?.estimatedMonthlyWaste ?? 0
      dreamStateDollarImpact = stockoutWaste * 12 + estimatedAnnualSaasSpend
    }

    return {
      detectedPremiumTools,
      estimatedAnnualSaasSpend,
      toolsUnderutilized,
      leaksExistDespiteTools,
      dreamStateDescription,
      dreamStateDollarImpact,
      leakNarrative: args.aiClassifiedTech.leakNarrative
    }
  }

  // Rule-based fallback
  const detectedPremiumTools: string[] = []
  for (const appName of apps) {
    const lower = appName.toLowerCase()
    for (const key of Object.keys(PREMIUM_TOOL_COSTS)) {
      if (lower.includes(key)) {
        const label = PREMIUM_TOOL_COSTS[key].label
        if (!detectedPremiumTools.includes(label)) {
          detectedPremiumTools.push(label)
        }
      }
    }
  }

  let estimatedAnnualSaasSpend = 0
  for (const label of detectedPremiumTools) {
    const entry = Object.values(PREMIUM_TOOL_COSTS).find(
      (tool) => tool.label === label
    )
    if (entry) {
      estimatedAnnualSaasSpend += entry.annualCost
    }
  }

  const hasPremiumTools = detectedPremiumTools.length > 0
  const adSignalLeak =
    !!adSignal &&
    (adSignal.signalDistortionPercent >= 30 ||
      adSignal.couponDependencyImpact >= 50)

  const stockoutLeak =
    !!stockout &&
    (stockout.estimatedMonthlyWaste > 0 ||
      stockout.variantDeficitShare > 0.2)

  const leaksExistDespiteTools = hasPremiumTools && (adSignalLeak || stockoutLeak)
  const toolsUnderutilized = leaksExistDespiteTools ? [...detectedPremiumTools] : []

  let dreamStateDollarImpact = 0
  if (leaksExistDespiteTools) {
    const stockoutWaste = stockout?.estimatedMonthlyWaste ?? 0
    dreamStateDollarImpact = stockoutWaste * 12 + estimatedAnnualSaasSpend
  }

  let leakNarrative: string | undefined = undefined
  if (leaksExistDespiteTools) {
    leakNarrative = `You are paying for premium tools like ${detectedPremiumTools.join(', ')} but still exhibiting operational leaks.`
  }

  return {
    detectedPremiumTools,
    estimatedAnnualSaasSpend,
    toolsUnderutilized,
    leaksExistDespiteTools,
    dreamStateDescription,
    dreamStateDollarImpact,
    leakNarrative
  }
}
