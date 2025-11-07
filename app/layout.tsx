import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Echo Canvas - Complete Sound Visualization',
  description: 'Transform sounds into beautiful, accessible art through AI',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        {/* Animated Particles Background */}
        <div className="particles-container">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="particle" />
          ))}
        </div>
        {children}
      </body>
    </html>
  )
}

