'use client'

import React, { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import SliderField from '@/components/intake/SliderField'
import { normalizeDomain, isValidDomain } from '@/lib/utils/validation'

export default function ConfigurePage() {
  const router = useRouter()
  const params = useParams()
  const rawDomain = params?.domain as string
  const cleanDomain = normalizeDomain(rawDomain || '')

  const [spend, setSpend] = useState(50000)
  const [useExactSpend, setUseExactSpend] = useState(false)
  const [spendExactInput, setSpendExactInput] = useState('')
  const [aov, setAov] = useState(80)
  const [returnRate, setReturnRate] = useState(0.15) // 15%
  const [promoFrequency, setPromoFrequency] = useState(0.5) // Sometimes (50%)
  const [vertical, setVertical] = useState('auto')
  const [error, setError] = useState('')

  const handleRunAudit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!cleanDomain || !isValidDomain(cleanDomain)) {
      setError('Invalid store domain configuration.')
      return
    }

    let queryParams = `spend=${spend}&aov=${aov}&returnRate=${returnRate}&promoFrequency=${promoFrequency}&vertical=${vertical}`
    
    if (useExactSpend) {
      const exactVal = parseFloat(spendExactInput.replace(/[^0-9.]/g, ''))
      if (isNaN(exactVal) || exactVal < 0) {
        setError('Please enter a valid monthly spend amount.')
        return
      }
      queryParams = `spend=${exactVal}&spendExact=${exactVal}&aov=${aov}&returnRate=${returnRate}&promoFrequency=${promoFrequency}&vertical=${vertical}`
    }

    router.push(`/run/${encodeURIComponent(cleanDomain)}?${queryParams}`)
  }

  return (
    <div className="max-w-xl mx-auto space-y-8 py-8">
      {/* Navigation Header */}
      <nav className="flex items-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-mono text-cqi-muted hover:text-cqi-accent transition-colors"
        >
          <span>←</span> <span>Back to Landing Page</span>
        </Link>
      </nav>

      {/* Hero Header */}
      <div className="space-y-2 border-b border-cqi-border pb-5">
        <h1 className="text-sm font-mono tracking-[0.25em] text-cqi-accent uppercase font-bold">
          AUDIT CONFIGURATION
        </h1>
        <h2 className="text-2xl font-display font-extrabold text-cqi-text">
          Configure diagnostic audit for: <span className="font-mono text-cqi-accent font-semibold">{cleanDomain}</span>
        </h2>
        <p className="text-xs text-cqi-muted leading-relaxed">
          Select the base metrics and category rules to seed the capital diagnostic scoring engine.
        </p>
      </div>

      {/* Sliders Form */}
      <form onSubmit={handleRunAudit} className="bg-cqi-surface border border-cqi-border rounded-xl p-6 md:p-8 space-y-6 shadow-sm">
        <div className="space-y-5">
          {/* Spend Option toggle & inputs */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-cqi-muted font-medium uppercase tracking-wider text-xs">Monthly Ad Spend</span>
              <label className="flex items-center gap-1.5 text-xs text-cqi-muted cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={useExactSpend}
                  onChange={(e) => setUseExactSpend(e.target.checked)}
                  className="rounded border-cqi-border bg-cqi-surface-2 text-cqi-accent focus:ring-0"
                />
                <span>Enter Exact Amount</span>
              </label>
            </div>

            {useExactSpend ? (
              <input
                type="text"
                placeholder="$50,000"
                value={spendExactInput}
                onChange={(e) => setSpendExactInput(e.target.value)}
                className="w-full bg-cqi-surface-2 border border-cqi-border rounded-md px-4 py-2.5 text-sm font-mono text-cqi-text focus:outline-none focus:border-cqi-accent focus:ring-1 focus:ring-cqi-accent placeholder-cqi-muted/50"
                required
              />
            ) : (
              <SliderField
                label=""
                min={5000}
                max={500000}
                step={5000}
                value={spend}
                onChange={setSpend}
                formatValue={(val) => `$${val.toLocaleString()}`}
              />
            )}
          </div>

          {/* AOV */}
          <SliderField
            label="Average Order Value (AOV)"
            min={20}
            max={500}
            step={5}
            value={aov}
            onChange={setAov}
            formatValue={(val) => `$${val}`}
          />

          {/* Return refund rate */}
          <SliderField
            label="Return / Refund Rate"
            min={0.0}
            max={0.6}
            step={0.01}
            value={returnRate}
            onChange={setReturnRate}
            formatValue={(val) => `${Math.round(val * 100)}%`}
          />

          {/* Promo Frequency Dropdown */}
          <div className="space-y-2">
            <label className="block text-cqi-muted font-medium uppercase tracking-wider text-xs">Promo / Coupon Frequency</label>
            <select
              value={promoFrequency}
              onChange={(e) => setPromoFrequency(parseFloat(e.target.value))}
              className="w-full bg-cqi-surface-2 border border-cqi-border rounded-md px-4 py-2.5 text-sm text-cqi-text focus:outline-none focus:border-cqi-accent focus:ring-1 focus:ring-cqi-accent"
            >
              <option value="0.0">Never (0%)</option>
              <option value="0.25">Rare (25%)</option>
              <option value="0.5">Sometimes (50%)</option>
              <option value="0.75">Often (75%)</option>
              <option value="1.0">Always (100%)</option>
            </select>
          </div>

          {/* Vertical Dropdown */}
          <div className="space-y-2">
            <label className="block text-cqi-muted font-medium uppercase tracking-wider text-xs">Vertical (Category)</label>
            <select
              value={vertical}
              onChange={(e) => setVertical(e.target.value)}
              className="w-full bg-cqi-surface-2 border border-cqi-border rounded-md px-4 py-2.5 text-sm text-cqi-text focus:outline-none focus:border-cqi-accent focus:ring-1 focus:ring-cqi-accent"
            >
              <option value="auto">Auto-detect (Recommended)</option>
              <option value="Apparel">Apparel</option>
              <option value="Beauty">Beauty</option>
              <option value="CPG">CPG</option>
              <option value="Supplements">Supplements</option>
              <option value="Digital Products">Digital Products</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        {error && (
          <p className="text-cqi-danger text-xs bg-cqi-danger-dim border border-cqi-danger/20 rounded p-2.5 font-mono">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center rounded-md bg-cqi-accent text-cqi-text-inverse text-sm font-semibold px-5 py-3 hover:bg-cqi-accent-hover transition-colors shadow-sm"
        >
          Run CQI Diagnostic
        </button>
      </form>
    </div>
  )
}
