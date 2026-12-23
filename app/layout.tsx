import type { Metadata } from "next";

import { Suspense } from "react";

import { Geist, Geist_Mono } from "next/font/google";

import AdminNavbar from "@/components/AdminNavbar";

import "./globals.css";

// ==========================================
// FONTS
// ==========================================

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

// ==========================================
// METADATA
// ==========================================

export const metadata: Metadata = {
  title: {
    default: "GetKnowify Admin",
    template: "%s | GetKnowify Admin",
  },

  description:
    "Manage GetKnowify quizzes, letters, wishes and analytics.",

  robots: {
    index: false,
    follow: false,
    nocache: true,

    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

// ==========================================
// ROOT LAYOUT
// ==========================================

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body className={`${geistSans.className} antialiased`}>
        <div className="admin-root-layout">

          {/* GLOBAL NAVIGATION */}

          <div className="admin-navbar-wrapper">
            <Suspense fallback={null}>
              <AdminNavbar />
            </Suspense>
          </div>

          {/* DASHBOARD CONTENT */}

          <div className="admin-page-content">
            {children}
          </div>

        </div>
      </body>
    </html>
  );
}
