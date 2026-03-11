import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Holly Code — AI Coding Platform',
  description: 'Build apps with AI. Describe what you want, get code instantly.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-[#0e0e10] antialiased`}>{children}</body>
    </html>
  )
}
