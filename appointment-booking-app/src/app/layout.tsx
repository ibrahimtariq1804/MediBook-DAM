import type { Metadata } from "next";
import { DM_Sans, Syne } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { AppShell } from "@/components/AppShell";
import { ToastProvider } from "@/components/ui/Toast";

const syne = Syne({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-syne",
  display: "swap",
  preload: true,
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm",
  display: "swap",
  preload: true,
});

export const metadata: Metadata = {
  title: "MediBook — Appointment Booking",
  description: "Book medical appointments with ease. MediBook dark experience.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" style={{ colorScheme: "dark" }}>
      <body
        className={`${syne.variable} ${dmSans.variable} min-h-screen bg-[#0a0a0f] text-[#e8e6f0] antialiased`}
      >
        <Providers>
          <ToastProvider>
            <AppShell />
            {children}
          </ToastProvider>
        </Providers>
      </body>
    </html>
  );
}
