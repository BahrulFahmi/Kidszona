import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import { AuthProvider } from "@/lib/auth";
import { ConfirmProvider } from "@/lib/confirm";
import { SettingsProvider } from "@/lib/settings";
import { StarsProvider } from "@/lib/stars";
import { SwRegister } from "@/components/sw-register";
import { ZoomLock } from "@/components/zoom-lock";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });
const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Kidszona — Main & Berkreasi untuk Anak", template: "%s · Kidszona" },
  description: "Ruang bermain dan berkreasi digital yang aman untuk anak 3–9 tahun: menggambar, mewarnai, menulis, dan game edukatif.",
  appleWebApp: { capable: true, title: "Kidszona", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#FF8A3D",
  width: "device-width",
  initialScale: 1,
  // HP & tablet: halaman tidak ikut membesar (termasuk zoom otomatis saat mengetik).
  // Zoom hanya di kanvas mewarnai/menggambar, yang punya pinch-zoom sendiri.
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${nunito.variable} ${fredoka.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <AuthProvider>
          <SettingsProvider>
            <StarsProvider>
              <ConfirmProvider>{children}</ConfirmProvider>
            </StarsProvider>
          </SettingsProvider>
        </AuthProvider>
        <SwRegister />
        <ZoomLock />
      </body>
    </html>
  );
}
