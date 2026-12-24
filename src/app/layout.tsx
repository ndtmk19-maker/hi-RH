import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { I18nProvider } from "@/components/i18n-provider";
import { getServerLocale } from "@/lib/i18n-server";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "House of Ideas · HR Control Room",
    template: "%s · HOI HR",
  },
  description:
    "Internal Human Resources Management System for House of Ideas (University of Algiers 3).",
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#140F1E",
  width: "device-width",
  initialScale: 1,
};

const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getServerLocale();
  const isRtl = locale === "ar";

  return (
    <html lang={locale} dir={isRtl ? "rtl" : "ltr"} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
      </head>
      <body className="min-h-screen overflow-x-hidden">
        <ThemeProvider>
          <I18nProvider initialLocale={locale}>
            {children}
            <Toaster
              position={isRtl ? "bottom-left" : "bottom-right"}
              richColors
              toastOptions={{
                className: "rounded-2xl font-sans text-sm",
              }}
            />
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
