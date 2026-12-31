import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="panel" style={{ maxWidth: 560, margin: '40px auto' }}>
      <p className="eyebrow">404</p>
      <h1>Entry not found</h1>
      <p className="hero-sub" style={{ marginBottom: 18 }}>
        This route or saved scenario does not exist in the ledger.
      </p>
      <Link href="/" className="btn">
        Return to Workbench
      </Link>
    </section>
  );
}
