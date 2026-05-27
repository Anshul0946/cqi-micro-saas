import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import Home from '@/app/page'
import ConfigurePage from '@/app/configure/[domain]/page'
import RunPage from '@/app/run/[domain]/page'

// Configure react act environment global flag
// @ts-ignore
globalThis.IS_REACT_ACT_ENVIRONMENT = true

// Mock next/navigation
const mockPush = vi.fn()
const mockRouter = {
  push: mockPush,
  replace: vi.fn(),
  prefetch: vi.fn(),
}
const mockSearchParams = {
  get: (key: string) => {
    if (key === 'spend') return '10000'
    if (key === 'aov') return '75'
    if (key === 'returnRate') return '0.1'
    if (key === 'promoFrequency') return '0.15'
    if (key === 'vertical') return 'auto'
    return null
  }
}

vi.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  useParams: () => ({ domain: 'testbrand.com' }),
  useSearchParams: () => mockSearchParams,
}))

describe('Onboarding Flow Pages Render Tests', () => {
  let container: HTMLDivElement | null = null
  let root: any = null

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
    mockPush.mockClear()
    vi.stubGlobal('fetch', vi.fn())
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
    vi.unstubAllGlobals()
  })

  it('renders landing page with Shopify URL input and button', async () => {
    root = createRoot(container!)
    await act(async () => {
      root.render(<Home />)
    })

    const heading = container!.querySelector('h2')
    expect(heading?.textContent).toContain('Audit your Shopify brand')

    const input = container!.querySelector('input[type="text"]')
    expect(input).not.toBeNull()

    const button = container!.querySelector('button[type="submit"]')
    expect(button?.textContent).toContain('Continue')
  })

  it('renders configure page with sliders', async () => {
    root = createRoot(container!)
    await act(async () => {
      root.render(<ConfigurePage />)
    })

    const title = container!.querySelector('h2')
    expect(title?.textContent).toContain('Configure diagnostic audit')

    const sliders = container!.querySelectorAll('input[type="range"]')
    expect(sliders.length).toBe(3) // spend, aov, returnRate
  })

  it('renders run page and triggers audit API call', async () => {
    const mockFetch = vi.fn().mockImplementation(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ success: true }),
      })
    )
    vi.stubGlobal('fetch', mockFetch)

    root = createRoot(container!)
    
    await act(async () => {
      root.render(<RunPage />)
    })

    // Assert that the page begins rendering step indicators
    const statusLabel = container!.querySelector('h2')
    expect(statusLabel?.textContent).toContain('Compiling Audit Ledger')

    // Wait inside act for client-side API trigger to fire and state updates to flush cleanly
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    expect(mockFetch).toHaveBeenCalledWith('/api/audit', expect.any(Object))
  })
})
