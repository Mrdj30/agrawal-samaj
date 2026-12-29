import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { AuthProvider } from "@/components/auth/AuthContext";
import { InactivityLockGuard } from "@/components/auth/InactivityLockGuard";
import { getServerSession } from "@/lib/auth/serverAuth";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Akola Agrawal Samaj — Private Community Portal",
  description:
    "A private community website and admin portal for Akola Agrawal Samaj connecting families across Akola, Maharashtra.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getServerSession();

  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans bg-canvas text-ink antialiased overflow-x-hidden">
        <AuthProvider initialUser={session?.user ?? null}>
          <InactivityLockGuard />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
