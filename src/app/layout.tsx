import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Playfair_Display, Monsieur_La_Doulaise } from "next/font/google";
import "./globals.css";
import NavBar from "@/components/NavBar";
import SmoothWrapper from "@/components/PageWrapper";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jbm = JetBrains_Mono({
  variable: "--font-jbm",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const mld = Monsieur_La_Doulaise({
  variable: "--font-mld",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  title: "Vinity | Asset Registry",
  description: "Unified lost and found tracking engine",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${jbm.variable} ${playfair.variable} ${mld.variable} antialiased bg-[#050505] text-white selection:bg-blue-500 selection:text-white`}>
        <NavBar />
        <SmoothWrapper>
          {children}
        </SmoothWrapper>
      </body>
    </html>
  );
}
