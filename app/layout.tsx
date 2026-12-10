import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif, Noto_Sans_Bengali } from "next/font/google";
import { Toaster } from "sonner";
import { AppShell } from "@/components/app-shell";
import { AuthProvider } from "@/components/auth";
import { ThemeProvider } from "@/components/theme";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const bangla = Noto_Sans_Bengali({ variable: "--font-noto-bengali", subsets: ["bengali"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: "Revscam: check if it's a scam", template: "%s · Revscam" },
  description: "Paste a link, message, email, phone number or screenshot. Revscam tells you if it's likely a scam, how sure it is, and why.",
  manifest: "/manifest.webmanifest",
  applicationName: "Revscam",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0e0f" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geist.variable} ${geistMono.variable} ${serif.variable} ${bangla.variable}`}>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <AppShell>{children}</AppShell>
            <Toaster position="top-center" toastOptions={{ className: "!rounded-card !border-hairline !bg-surface !text-ink !shadow-2 !font-sans" }} />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
