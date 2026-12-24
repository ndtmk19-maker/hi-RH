import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, DM_Sans, DM_Mono, Cairo } from "next/font/google";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { I18nProvider } from "@/components/i18n-provider";
import { getServerLocale } from "@/lib/i18n-server";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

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

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getServerLocale();
  const isRtl = locale === "ar";

  return (
    <html
      lang={locale}
      dir={isRtl ? "rtl" : "ltr"}
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${dmSans.variable} ${dmMono.variable} ${cairo.variable}`}
    >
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
