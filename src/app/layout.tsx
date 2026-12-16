import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "./components/Navbar";
import BottomNav from "./components/BottomNav";
import PushManager from "./components/PushManager";
import { Toaster } from "react-hot-toast";
import { Suspense } from "react";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://opa-five-ruddy.vercel.app'),
  title: "OPA - Publicaciones Privadas",
  description: "Plataforma de publicaciones técnicas para grupos privados",
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark" suppressHydrationWarning>
      <body suppressHydrationWarning className={`${inter.className} min-h-screen bg-gradient-to-br from-white via-zinc-50 to-zinc-100 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 text-zinc-900 dark:text-zinc-100 selection:bg-zinc-200 dark:selection:bg-white/20 selection:text-black dark:selection:text-white relative overflow-x-hidden`}>
        {/* Ambient Top Glow */}
        <div className="absolute top-[-20%] left-1/2 w-full max-w-4xl -translate-x-1/2 h-96 bg-zinc-200/50 dark:bg-white/5 blur-[120px] pointer-events-none -z-10" />

        <PushManager />
        <Toaster
          position="bottom-right"
          toastOptions={{
            className: '!bg-white dark:!bg-zinc-900 !text-zinc-900 dark:!text-zinc-100 !border !border-zinc-200 dark:!border-zinc-800 !rounded-xl !shadow-xl !font-medium !text-sm',
            style: {
              backdropFilter: 'blur(12px)',
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#ffffff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#ffffff' } },
          }}
        />

        <Navbar />
        <main className="container-custom py-8 pb-32 relative">
          {children}
        </main>
        <Suspense fallback={null}>
          <BottomNav />
        </Suspense>
      </body>
    </html>
  );
}
