import React from 'react'

export type TabId = 'ad-signal' | 'stockout' | 'tech-stack' | 'ai-visibility' | 'valuation' | 'resolution'

interface TabOption {
  id: TabId
  label: string
  hasAlert?: boolean
}

interface ModuleTabsProps {
  selectedTab: string
  onTabChange: (tab: string) => void
  alerts?: {
    'ad-signal'?: boolean
    'stockout'?: boolean
    'tech-stack'?: boolean
    'ai-visibility'?: boolean
    'valuation'?: boolean
  }
}

export default function ModuleTabs({ selectedTab, onTabChange, alerts = {} }: ModuleTabsProps) {
  const tabs: TabOption[] = [
    { id: 'ad-signal', label: 'Ad Signal', hasAlert: alerts['ad-signal'] },
    { id: 'stockout', label: 'Stockout', hasAlert: alerts['stockout'] },
    { id: 'tech-stack', label: 'Tech Stack', hasAlert: alerts['tech-stack'] },
    { id: 'ai-visibility', label: 'AI Visibility', hasAlert: alerts['ai-visibility'] },
    { id: 'valuation', label: 'Valuation', hasAlert: alerts['valuation'] },
    { id: 'resolution', label: 'Resolution / Plan' },
  ]

  return (
    <div className="border-b border-cqi-border w-full">
      <nav 
        className="flex space-x-1 md:space-x-4 overflow-x-auto no-scrollbar scroll-smooth -mb-px" 
        aria-label="Module Diagnostics Tabs"
      >
        {tabs.map((tab) => {
          const isActive = selectedTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`group relative min-w-max py-4 px-3.5 border-b-2 font-mono text-xs uppercase tracking-wider font-semibold transition-all duration-150 select-none focus:outline-none focus:ring-2 focus:ring-cqi-accent/50 focus:ring-offset-2 ${
                isActive
                  ? 'border-cqi-accent text-cqi-accent'
                  : 'border-transparent text-cqi-muted hover:text-cqi-text hover:border-cqi-border-strong'
              }`}
              aria-selected={isActive}
              role="tab"
            >
              <span className="flex items-center gap-1.5">
                {tab.label}
                {tab.hasAlert && (
                  <span className="h-1.5 w-1.5 rounded-full bg-cqi-danger animate-pulse" />
                )}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  )
}
