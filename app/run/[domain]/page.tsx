'use client'

import React, { Suspense, useEffect, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import ExecutionLog, { LogStep } from '@/components/execution/ExecutionLog'

function RunAuditPipeline() {
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()

  const rawDomain = params?.domain as string
  const cleanDomain = rawDomain || ''

  const [logStatus, setLogStatus] = useState<'idle' | 'running' | 'success' | 'error'>('idle')
  const [logSteps, setLogSteps] = useState<LogStep[]>([
    { label: 'Validating store domain', status: 'pending' },
    { label: 'Crawling Shopify storefront & catalog', status: 'pending' },
    { label: 'Executing NIM LLM data normalization', status: 'pending' },
    { label: 'Running CQI scoring engines', status: 'pending' },
  ])
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!cleanDomain) return

    let isMounted = true
    setLogStatus('running')

    const updateSteps = (idx: number, status: LogStep['status']) => {
      if (!isMounted) return
      setLogSteps((prev) =>
        prev.map((step, i) => (i === idx ? { ...step, status } : step))
      )
    }

    // Set up step transition timers
    const timers: NodeJS.Timeout[] = []

    // 1. Validating immediately active
    updateSteps(0, 'active')

    timers.push(
      setTimeout(() => {
        updateSteps(0, 'done')
        updateSteps(1, 'active')
      }, 800)
    )

    timers.push(
      setTimeout(() => {
        updateSteps(1, 'done')
        updateSteps(2, 'active')
      }, 2000)
    )

    timers.push(
      setTimeout(() => {
        updateSteps(2, 'done')
        updateSteps(3, 'active')
      }, 3500)
    )

    const executeAudit = async () => {
      try {
        const payload = {
          domain: cleanDomain,
          spend: parseFloat(searchParams.get('spend') || '50000'),
          spendExact: searchParams.get('spendExact') ? parseFloat(searchParams.get('spendExact')!) : undefined,
          aov: parseFloat(searchParams.get('aov') || '80'),
          returnRate: parseFloat(searchParams.get('returnRate') || '0.15'),
          promoFrequency: parseFloat(searchParams.get('promoFrequency') || '0.5'),
          vertical: searchParams.get('vertical') || 'auto',
        }

        const response = await fetch('/api/audit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        })

        if (!response.ok) {
          const errData = await response.json()
          throw new Error(errData.error || 'Server error occurred during diagnostic.')
        }

        if (!isMounted) return

        // Mark all steps as complete
        setLogSteps([
          { label: 'Validating store domain', status: 'done' },
          { label: 'Crawling Shopify storefront & catalog', status: 'done' },
          { label: 'Executing NIM LLM data normalization', status: 'done' },
          { label: 'Running CQI scoring engines', status: 'done' },
        ])
        setLogStatus('success')

        // Delay redirect slightly to let user see success state
        const redirectTimer = setTimeout(() => {
          if (isMounted) {
            router.push(`/report/${encodeURIComponent(cleanDomain)}`)
          }
        }, 1000)
        timers.push(redirectTimer)
      } catch (err: unknown) {
        if (!isMounted) return
        timers.forEach(clearTimeout)
        const errorObj = err as Error
        console.error('[Pipeline Run Error]', errorObj)

        setLogSteps((prev) => {
          let marked = false
          return prev.map((step) => {
            if (!marked && (step.status === 'active' || step.status === 'pending')) {
              marked = true
              return { ...step, status: 'failed' }
            }
            return step
          })
        })

        setLogStatus('error')
        setErrorMessage(errorObj.message || 'Connection failed.')
      }
    }

    executeAudit()

    return () => {
      isMounted = false
      timers.forEach(clearTimeout)
    }
  }, [cleanDomain, searchParams, router])

  return (
    <div className="space-y-6 text-left">
      <ExecutionLog status={logStatus} steps={logSteps} />

      {logStatus === 'error' && errorMessage && (
        <div className="bg-cqi-surface border border-cqi-danger/20 rounded-xl p-6 space-y-4 shadow-sm animate-fadeIn">
          <div className="space-y-1">
            <h4 className="text-xs uppercase font-mono tracking-widest text-cqi-danger font-bold">Pipeline Aborted</h4>
            <p className="text-xs text-cqi-muted leading-normal">{errorMessage}</p>
          </div>
          <div>
            <Link
              href={`/configure/${encodeURIComponent(cleanDomain)}`}
              className="inline-flex items-center justify-center rounded bg-cqi-accent text-cqi-text-inverse text-xs font-semibold px-4 py-2 hover:bg-cqi-accent-hover transition-colors shadow-sm"
            >
              Back to Configuration
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

export default function RunPage() {
  return (
    <div className="max-w-xl mx-auto space-y-8 py-8 text-center">
      <div className="space-y-2">
        <h1 className="text-xs font-mono tracking-[0.2em] text-cqi-accent uppercase font-bold animate-pulse">
          DIAGNOSTIC PIPELINE RUNNING
        </h1>
        <h2 className="text-xl font-display font-extrabold text-cqi-text">
          Compiling Audit Ledger...
        </h2>
      </div>

      <Suspense fallback={
        <div className="bg-cqi-surface border border-cqi-border rounded-xl p-8 animate-pulse text-center font-mono text-xs text-cqi-muted">
          Loading parameters...
        </div>
      }>
        <RunAuditPipeline />
      </Suspense>
    </div>
  )
}
