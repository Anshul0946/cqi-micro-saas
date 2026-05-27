import type { Metadata } from 'next'
import { Syne, Inter, JetBrains_Mono } from 'next/font/google'
import Link from 'next/link'
import './globals.css'

const syne = Syne({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400', '600', '700', '800'],
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-body',
  weight: ['300', '400', '500', '600'],
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500'],
})

export const metadata: Metadata = {
  title: 'CQI — Customer Quality Index',
  description: 'Institutional-grade diagnostic for Shopify brands.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${syne.variable} ${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-cqi-bg text-cqi-text font-body antialiased">
        <div className="min-h-screen flex flex-col">
          <header className="sticky top-0 z-50 bg-cqi-bg/85 backdrop-blur-md border-b border-cqi-border">
            <div className="max-w-[1200px] mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
              <Link href="/" className="font-display font-bold text-lg tracking-tight text-cqi-text hover:text-cqi-accent transition-colors">
                CQI Diagnostic
              </Link>
              <a
                href="https://calendly.com/your-agency/cqi-strategy-call"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded bg-cqi-accent text-cqi-text-inverse text-xs font-semibold px-4 py-2 hover:bg-cqi-accent-hover transition-colors font-mono tracking-wider"
              >
                BOOK A CALL
              </a>
            </div>
          </header>
          <main className="flex-1 px-6 md:px-10 py-10 max-w-[1200px] w-full mx-auto">
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}
