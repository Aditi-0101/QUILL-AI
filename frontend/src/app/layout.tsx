import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QUILL AI — The Enchanted Desk",
  description: "AI-powered voice-to-writing platform. Words captured. Intelligence applied. Stories created.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-[#171522] text-[#F1E7D2] font-sans selection:bg-[#C6A36A]/30 selection:text-[#F1E7D2]">
        {children}
      </body>
    </html>
  );
}
