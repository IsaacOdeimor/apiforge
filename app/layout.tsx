import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'APIForge — Visual REST API Builder & Tester',
  description: 'Open source Postman alternative. Build, test, and chain REST API requests with a beautiful UI.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} overflow-hidden`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
