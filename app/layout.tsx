import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import { NavShell } from '@/components/nav/nav-shell';
import { DebugOverlay } from '@/components/debug-overlay';

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-plus-jakarta',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'PlantKeeper',
  description: 'Track your house plants',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#7B9E87',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={plusJakarta.variable} suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className="min-h-full antialiased" style={{ fontFamily: 'system-ui, sans-serif' }}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <NavShell>{children}</NavShell>
          <Toaster richColors position="top-center" />
          <DebugOverlay />
        </ThemeProvider>
      </body>
    </html>
  );
}
