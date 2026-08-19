import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Team Board",
  description: "A no-login, live-synced team task board.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
