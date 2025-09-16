import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { AuthProvider } from '@/components/providers/auth-provider'
import { Navigation } from '@/components/navigation'

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "MedOrb - Medical Professional Network",
  description: "Connect with medical professionals, students, and healthcare providers",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased bg-gray-50`}>
        <AuthProvider>
          <Navigation />
          <main className="min-h-screen">
            {children}
          </main>
        </AuthProvider>
      </body>
    </html>
  )
}
