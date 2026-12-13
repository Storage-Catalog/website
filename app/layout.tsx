import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./styles/layout.css";
import "./styles/home.css";
import "./styles/catalog.css";
import "./styles/dictionary.css";
import "./styles/article.css";
import "./styles/info.css";
import { siteConfig } from "@/lib/siteConfig";
import { GoogleAnalytics } from "@next/third-parties/google";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { AutoReloadOnChunkError } from "@/components/AutoReloadOnChunkError";
import { EmbedProvider } from "@/components/embed/EmbedProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: siteConfig.siteName,
  description: siteConfig.siteDescription,
  metadataBase: new URL(siteConfig.siteUrl),
  openGraph: {
    title: siteConfig.siteName,
    siteName: siteConfig.siteName,
    description: siteConfig.siteDescription,
    url: "/",
    images: [
      {
        url: "/social.png",
        alt: siteConfig.siteName,
      },
    ],
  },
  twitter: {
    card: "summary",
    title: siteConfig.siteName,
    description: siteConfig.siteDescription,
    images: ["/social.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="system" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          try {
            const saved = localStorage.getItem("catalog-theme");
            if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved;
          } catch {}
        ` }} />
        <GoogleAnalytics gaId="G-77Y9ZBT4TY" />
      </head>
      <body className="antialiased">
        <AutoReloadOnChunkError />
        <ServiceWorkerRegister />
        <EmbedProvider>{children}</EmbedProvider>
      </body>
    </html>
  );
}
