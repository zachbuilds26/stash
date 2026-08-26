import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Stash — Private DeFi Auto-Compounder',
  description: 'Shield your tokens. Earn yield. Nobody sees your strategy, positions, or earnings. Built on Starknet with STRK20.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}