import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GridForge — Visual CSS Grid Layout Builder",
  description:
    "Design CSS Grid layouts visually: place blocks, set spans, and copy production-ready CSS, Tailwind classes or a full HTML file. Free, no sign-up, 100% client-side.",
  keywords: ["css grid generator", "grid layout builder", "tailwind grid", "css grid playground"],
  openGraph: {
    title: "GridForge — Design Grid Layouts Visually",
    description: "Click, span, copy the code. CSS, Tailwind and HTML export — free and private.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-100 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
