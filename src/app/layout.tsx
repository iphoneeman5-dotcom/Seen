import type { Metadata, Viewport } from "next";
import { Geist, Instrument_Serif } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { Toaster } from "@/components/ui/sonner";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "Seen — One closet. Every device.",
    template: "%s · Seen",
  },
  description:
    "Seen is an AI-powered personal fashion memory. Save clothing from TikTok, Instagram, Pinterest, Safari, Chrome, images, and your camera into one searchable wardrobe inspiration library.",
  applicationName: "Seen",
  keywords: [
    "fashion app",
    "wardrobe inspiration",
    "AI fashion",
    "save outfits",
    "style board",
    "clothing organizer",
  ],
  authors: [{ name: "Seen" }],
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    url: APP_URL,
    title: "Seen — One closet. Every device.",
    description:
      "The AI-powered personal fashion memory. Save clothing from anywhere into one searchable wardrobe.",
    siteName: "Seen",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Seen" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Seen — One closet. Every device.",
    description:
      "The AI-powered personal fashion memory. Save clothing from anywhere into one searchable wardrobe.",
    images: ["/og.png"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <QueryProvider>
            {children}
            <Toaster position="bottom-right" />
            <PwaRegister />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
