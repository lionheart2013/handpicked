import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "handpicked", description: "Hire with an AI assistant, not a form." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
