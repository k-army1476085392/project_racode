import type { Metadata, Viewport } from "next"
import { Geist_Mono, Inter } from "next/font/google"

import "./globals.css"
import { ServiceWorker } from "@/components/service-worker"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toast"
import { cn } from "@/lib/utils"

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: "프로젝트 노트",
  description: "프로젝트 현황을 관리하고, 배운 것과 참고 자료를 기록하는 엔지니어링 노트입니다.",
  // 아이폰 홈 화면에 추가했을 때의 이름과 모양
  appleWebApp: { capable: true, title: "프로젝트 노트" },
}

export const viewport: Viewport = {
  // 휴대폰 위쪽 상태 표시줄 색을 앱 배경색에 맞춥니다.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, "font-sans", inter.variable)}
    >
      <body>
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
        <ServiceWorker />
      </body>
    </html>
  )
}
