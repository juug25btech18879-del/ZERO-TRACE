import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ZERO TRACE | Share the document. Not your identity.",
  description: "A privacy-first document protection prototype.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
