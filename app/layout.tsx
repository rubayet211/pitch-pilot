import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PitchPilot — Investor briefings in 30 seconds",
  description:
    "AI-generated one-page investor briefings on any company, built live from public web data. No login, no subscription.",
};

export const viewport: Viewport = {
  themeColor: "#070d1a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full bg-page-bg antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
