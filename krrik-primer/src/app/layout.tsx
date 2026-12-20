import type { Metadata } from "next";
import { Geist, Geist_Mono, IM_Fell_English } from "next/font/google";
import { site } from "../../content/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Old-press serif with the feel of card flavor text: home page title, commander names, one-liners.
const imFell = IM_Fell_English({
  variable: "--font-im-fell",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Defaults for every page; each deck page sets its own title and description from its deck.ts.
export const metadata: Metadata = {
  title: site.title,
  description: site.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${imFell.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
