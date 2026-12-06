import type { Metadata, Viewport } from "next";
import {
  Newsreader,
  Lexend,
  Bricolage_Grotesque,
  Manrope,
  Quicksand,
  IBM_Plex_Mono,
} from "next/font/google";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin", "vietnamese"],
  variable: "--font-newsreader",
});
const lexend = Lexend({
  subsets: ["latin", "vietnamese"],
  variable: "--font-lexend",
});
const bricolage = Bricolage_Grotesque({
  subsets: ["latin", "vietnamese"],
  variable: "--font-bricolage",
});
const manrope = Manrope({
  subsets: ["latin", "vietnamese"],
  variable: "--font-manrope",
});
const quicksand = Quicksand({
  subsets: ["latin", "vietnamese"],
  variable: "--font-quicksand",
});
const ibmMono = IBM_Plex_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
};

const appBaseUrl =
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(appBaseUrl),
  title: "KronoFlow — Không gian học tập & quản lý thời gian",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/logo.png", type: "image/png", sizes: "512x512" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "180x180", type: "image/png" }],
  },
  description:
    "Pomodoro chạy nền, Time Blocking, Mục tiêu học kỳ, Thời khóa biểu, Sổ điểm GPA, Kanban, Eisenhower, Flashcards Quiz 3D & Habit Tracker trên PostgreSQL.",
  openGraph: {
    title: "KronoFlow — Không gian học tập & quản lý thời gian",
    description:
      "Pomodoro chạy nền, Lịch học, GPA tín chỉ, Ghi chú, Flashcards, Habit Tracker & AI Study Copilot.",
    type: "website",
    locale: "vi_VN",
    images: [{ url: "/logo.png", width: 512, height: 512, alt: "KronoFlow" }],
  },
  twitter: {
    card: "summary",
    title: "KronoFlow — Không gian học tập & quản lý thời gian",
    description:
      "Không gian quản lý thời gian, Pomodoro, Lịch học, GPA, Ghi chú & AI Copilot.",
    images: ["/logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${newsreader.variable} ${lexend.variable} ${bricolage.variable} ${manrope.variable} ${quicksand.variable} ${ibmMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
