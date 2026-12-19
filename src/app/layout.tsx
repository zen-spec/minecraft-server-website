import { Suspense } from "react";
import type { Metadata } from "next";
import { Chakra_Petch, JetBrains_Mono, Manrope } from "next/font/google";
import "./globals.css";
import { AppHeader } from "@/components/layout/app-header";
import { AppHeaderServer } from "@/components/layout/app-header-server";
import { AppFooter } from "@/components/layout/app-footer";
import { ToastProvider } from "@/components/layout/toast-provider";
import { siteConfig } from "@/data/site-config";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const chakraPetch = Chakra_Petch({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-chakra-petch",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.brandName} | ${siteConfig.parentBrand}`,
    template: `%s | ${siteConfig.brandName}`,
  },
  description: siteConfig.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${chakraPetch.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-dvh flex flex-col bg-[#08090d] text-[#f1f3f9] antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <Suspense
          fallback={
            <AppHeader
              initialUser={null}
              initialProfile={null}
              isAuthLoading
            />
          }
        >
          <AppHeaderServer />
        </Suspense>
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <AppFooter />
        <ToastProvider />
      </body>
    </html>
  );
}
