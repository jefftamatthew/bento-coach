import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { DM_Sans, Geist_Mono } from "next/font/google";
import { BottomNav } from "@/components/BottomNav";
import { UndoBar } from "@/components/UndoBar";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bento Coach",
  description: "Snap your meal, see the macros, and get a quick tip to make it better.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#efebe5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${dmSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <main className="mx-auto w-full max-w-md px-4 pb-32 pt-6">{children}</main>
        {/* BottomNav reads the URL; Suspense keeps pages with a dynamic id (/meal/[id]) prerenderable. */}
        <Suspense fallback={null}>
          <BottomNav />
        </Suspense>
        <UndoBar />
      </body>
    </html>
  );
}
