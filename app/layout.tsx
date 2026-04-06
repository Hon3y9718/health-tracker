import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: "Umesh's Health Tracker",
  description: '60-day health transformation tracker',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
