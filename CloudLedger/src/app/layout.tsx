import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import './globals.css';

export const metadata: Metadata = {
  title: 'CloudLedger — Cloud Architecture & Cost Studio',
  description:
    'Interactive cloud service-model advisor, elasticity simulator, commitment optimizer, and 36-month break-even studio.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        <main className="shell">{children}</main>
        <footer className="footer">
          <span>
            <strong>CloudLedger</strong> · Problem 2 Cloud Service-Model &amp; Cost Advisor
          </span>
          <span className="mono">Next.js 15 · TypeScript · Neon Postgres · Render</span>
        </footer>
      </body>
    </html>
  );
}
