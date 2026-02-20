import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "./components/Navbar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://opa-five-ruddy.vercel.app'),
  title: "OPA - Publicaciones Privadas",
  description: "Plataforma de publicaciones técnicas para grupos privados",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark">
      <body className={`${inter.className} min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100`}>
        <Navbar />
        <main className="container-custom py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
