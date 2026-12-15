import type { Metadata, Viewport } from 'next';
import './globals.css';
import LoadingScreen from './components/LoadingScreen';
import TurnstileGate from './components/TurnstileGate';
export const metadata: Metadata = {
  title: 'Yuami',
  description: 'Asisten AI, musik, dan video dalam satu aplikasi.',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Yuami' },
  formatDetection: { telephone: false },
  other: { 'mobile-web-app-capable': 'yes' },
};
export const viewport: Viewport = {
  themeColor: '#e3ebf8',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body><TurnstileGate /><LoadingScreen />{children}</body></html>;
}
