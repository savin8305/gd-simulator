import type { Metadata } from 'next';
import { AppProvider } from '@/lib/context/AppContext';
import Header from '@/components/layout/Header';
import LoadingOverlay from '@/app/LoadingOverlay';
import ModelBar from '@/app/ModelBar';
import './globals.css';

export const metadata: Metadata = {
  title: 'ArenaGD — AI Group Discussion Platform',
  description: 'Practice group discussions with AI opponents. Get scored, improve, and ace your interviews.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;700&family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" crossOrigin="anonymous" />
      </head>
      <body className="overflow-x-hidden antialiased">
        <AppProvider>
          <div className="flex flex-col min-h-screen bg-white">
            <Header />
            <main className="flex-1 relative">
              {children}
            </main>
            <LoadingOverlay />
            <ModelBar />
            <footer className="py-5 text-center border-t border-gray-100">
              <p className="text-xs text-gray-400">ArenaGD &middot; AI-Powered Group Discussion Platform</p>
            </footer>
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
