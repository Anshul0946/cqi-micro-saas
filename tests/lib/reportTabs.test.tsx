import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import ModuleTabs from '@/components/report/ModuleTabs'
import ValuationDetail from '@/components/report/modules/ValuationDetail'
import ResolutionPlanDetail from '@/components/report/modules/ResolutionPlanDetail'

// Configure react act environment global flag
// @ts-ignore
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe('ModuleTabs Component Unit Tests', () => {
  let container: HTMLDivElement | null = null
  let root: any = null

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  afterEach(() => {
    if (root) {
      act(() => {
        root.unmount()
      })
      root = null
    }
    if (container) {
      document.body.removeChild(container)
      container = null
    }
  })

  it('renders all tab labels correctly', async () => {
    const handleTabChange = vi.fn()
    root = createRoot(container!)

    await act(async () => {
      root.render(
        <ModuleTabs 
          selectedTab="ad-signal" 
          onTabChange={handleTabChange} 
        />
      )
    })

    const buttons = container!.querySelectorAll('button')
    expect(buttons.length).toBe(6)

    const expectedLabels = [
      'Ad Signal',
      'Stockout',
      'Tech Stack',
      'AI Visibility',
      'Valuation',
      'Resolution / Plan'
    ]

    buttons.forEach((btn, idx) => {
      expect(btn.textContent?.trim()).toContain(expectedLabels[idx])
    })
  })

  it('highlights the active tab', async () => {
    root = createRoot(container!)

    await act(async () => {
      root.render(
        <ModuleTabs 
          selectedTab="tech-stack" 
          onTabChange={vi.fn()} 
        />
      )
    })

    const buttons = container!.querySelectorAll('button')
    const activeBtn = buttons[2] // Tech Stack
    const inactiveBtn = buttons[0] // Ad Signal

    expect(activeBtn.getAttribute('aria-selected')).toBe('true')
    expect(inactiveBtn.getAttribute('aria-selected')).toBe('false')
    expect(activeBtn.className).toContain('text-cqi-accent')
  })

  it('triggers onTabChange callback on tab click', async () => {
    const handleTabChange = vi.fn()
    root = createRoot(container!)

    await act(async () => {
      root.render(
        <ModuleTabs 
          selectedTab="ad-signal" 
          onTabChange={handleTabChange} 
        />
      )
    })

    const buttons = container!.querySelectorAll('button')
    const stockoutBtn = buttons[1] // Stockout

    await act(async () => {
      stockoutBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })

    expect(handleTabChange).toHaveBeenCalledWith('stockout')
  })
})

describe('ValuationDetail Component Unit Tests', () => {
  let container: HTMLDivElement | null = null
  let root: any = null

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  afterEach(() => {
    if (root) {
      act(() => {
        root.unmount()
      })
      root = null
    }
    if (container) {
      document.body.removeChild(container)
      container = null
    }
  })

  it('renders valuation metrics correctly', async () => {
    const mockValuation = {
      annualRevenue: 5000000,
      idealValueBear: 10000000,
      idealValueBase: 12500000,
      idealValueBull: 15000000,
      riskDiscountPercent: 25.5,
      equityLoss: 3187500,
      dreamStateDescription: "Valuation uplift description",
      dreamStateDollarImpact: 3187500,
    }

    root = createRoot(container!)
    await act(async () => {
      root.render(<ValuationDetail data={mockValuation} />)
    })

    expect(container!.innerHTML).toContain('$3,187,500')
    expect(container!.innerHTML).toContain('25.5%')
    expect(container!.innerHTML).toContain('Valuation uplift description')
    expect(container!.innerHTML).toContain('$5M') // Compact format
  })
})

describe('ResolutionPlanDetail Component Unit Tests', () => {
  let container: HTMLDivElement | null = null
  let root: any = null

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  afterEach(() => {
    if (root) {
      act(() => {
        root.unmount()
      })
      root = null
    }
    if (container) {
      document.body.removeChild(container)
      container = null
    }
  })

  it('renders top actions correctly based on modules state', async () => {
    const mockModules = {
      adSignal: {
        passedPixelValue: 10000,
        realUnitProfit: 8000,
        signalDistortionPercent: 20,
        couponDependencyImpact: 15,
        topContaminationSources: ['Pixel double counting'],
        dreamStateDescription: 'Fix conversions API',
        dreamStateDollarImpact: 50000,
      },
      stockout: {
        conflictUrls: [{ url: 'test.com/product', adNetwork: 'Meta', stockoutRatio: 0.5 }],
        variantDeficitShare: 0.3,
        estimatedMonthlyWaste: 4000,
        dreamStateDescription: 'Sync stock rules',
        dreamStateDollarImpact: 48000,
      },
      techStack: null,
      aiVisibility: null,
      valuation: null,
    }

    root = createRoot(container!)
    await act(async () => {
      root.render(<ResolutionPlanDetail modules={mockModules} />)
    })

    expect(container!.innerHTML).toContain('Align Ad Network Attribution Signals')
    expect(container!.innerHTML).toContain('Pause Depleted Variant Campaign Links')
    expect(container!.innerHTML).toContain('Days 1–15 (Urgent)')
  })
})
