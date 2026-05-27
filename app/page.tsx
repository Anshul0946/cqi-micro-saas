'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { normalizeDomain, isValidDomain } from '@/lib/utils/validation'

export default function Home() {
  const router = useRouter()
  const [domainInput, setDomainInput] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const cleanDomain = normalizeDomain(domainInput)
    if (!cleanDomain || !isValidDomain(cleanDomain)) {
      setError('Please enter a valid store domain (e.g. brand.com).')
      setLoading(false)
      return
    }

    try {
      // Check Supabase cache via the GET API route
      const response = await fetch(`/api/report?domain=${encodeURIComponent(cleanDomain)}`)
      
      if (response.ok) {
        // Cached audit exists -> immediately open report page
        router.push(`/report/${encodeURIComponent(cleanDomain)}`)
      } else if (response.status === 404) {
        // No cached audit found -> redirect to configure sliders page
        router.push(`/configure/${encodeURIComponent(cleanDomain)}`)
      } else {
        // Validation error (400, 422) or server error
        const data = await response.json().catch(() => ({}))
        setError(data.error || `Error status: ${response.status}`)
        setLoading(false)
      }
    } catch (err) {
      console.error('[Onboarding Cache Check Error]', err)
      setError('A connection error occurred. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-center justify-center py-16 md:py-24 text-center max-w-2xl mx-auto space-y-10">
      {/* Hero Section */}
      <div className="space-y-4">
        <h1 className="text-sm font-mono tracking-[0.25em] text-cqi-accent uppercase font-bold">
          CUSTOMER QUALITY INDEX
        </h1>
        <h2 className="text-4xl md:text-5xl font-display font-extrabold text-cqi-text leading-[1.1] tracking-tight">
          Audit your Shopify brand’s Customer Quality in minutes
        </h2>
        <p className="text-cqi-muted text-sm md:text-base leading-relaxed max-w-xl mx-auto">
          CQI runs a diagnostic scan across public storefront nodes, schema configurations, and ad index libraries to map Customer Quality, system integrity, and financial leakage.
        </p>
      </div>

      {/* URL Input Form */}
      <form onSubmit={handleFormSubmit} className="w-full bg-cqi-surface border border-cqi-border shadow-sm rounded-xl p-6 md:p-8 space-y-4 text-left">
        <div className="space-y-2">
          <label className="block text-cqi-muted font-semibold uppercase tracking-wider text-xs">
            Shopify Store URL
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="brand.com"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              disabled={loading}
              className="flex-1 bg-cqi-surface-2 border border-cqi-border rounded-md px-4 py-3 text-sm font-mono text-cqi-text focus:outline-none focus:border-cqi-accent focus:ring-1 focus:ring-cqi-accent placeholder-cqi-muted/50"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="sm:w-48 inline-flex items-center justify-center rounded-md bg-cqi-accent text-cqi-text-inverse text-sm font-semibold px-5 py-3 hover:bg-cqi-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Checking Cache...' : 'Continue'}
            </button>
          </div>
        </div>

        {error && (
          <p className="text-cqi-danger text-xs bg-cqi-danger-dim border border-cqi-danger/20 rounded p-2.5 font-mono">
            {error}
          </p>
        )}

        <div className="text-[10px] text-cqi-muted leading-normal">
          <strong>Note:</strong> CQI diagnostic scanner requires a Shopify-compatible storefront structure to crawl product metadata. Non-Shopify domains will run in simulation mode.
        </div>
      </form>
    </div>
  )
}
