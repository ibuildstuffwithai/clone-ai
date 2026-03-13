/**
 * @file layout.tsx — Root layout for the CloneAI Next.js application.
 *
 * Sets up the global HTML structure, loads the Inter font, applies the dark
 * theme background, and injects global CSS. All pages render inside this layout.
 */

import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

// --- Font Setup ---
const inter = Inter({ subsets: ['latin'] })

// --- SEO Metadata ---
export const metadata: Metadata = {
  title: 'CloneAI — Enterprise Software Built Through Conversation',
  description: 'Describe a business problem, get production-ready enterprise software. AI agents build full-stack apps that integrate with your existing systems.',
}

/**
 * RootLayout — wraps every page with <html> and <body>, applying the dark
 * theme class and the Inter font globally.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-[#0e0e10] antialiased`}>{children}</body>
    </html>
  )
}
