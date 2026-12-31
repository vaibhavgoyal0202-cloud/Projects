import Link from 'next/link';
import { notFound } from 'next/navigation';
import DeleteScenarioButton from '@/components/DeleteScenarioButton';
import ReportView from '@/components/ReportView';
import {
  fetchScenarioById,
  isDatabaseConfigured,
} from '@/lib/repository';
import { isValidUuid } from '@/lib/schema';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ id: string }> };

export default async function SavedScenarioPage({ params }: PageProps) {
  const { id } = await params;

  if (!isValidUuid(id)) {
    notFound();
  }

  if (!isDatabaseConfigured()) {
    return (
      <section className="panel">
        <p className="eyebrow">Storage offline</p>
        <h1>Database not configured</h1>
        <p className="hero-sub" style={{ marginBottom: 18 }}>
          Set <code>DATABASE_URL</code> in your environment to inspect saved ledger
          entries.
        </p>
        <Link href="/" className="btn">
          Open Workbench
        </Link>
      </section>
    );
  }

  let record = null;
  try {
    record = await fetchScenarioById(id);
  } catch {
    return (
      <section className="panel">
        <h1>Unable to load scenario</h1>
        <p className="hero-sub" style={{ marginBottom: 18 }}>
          The database query failed while retrieving this entry.
        </p>
        <Link href="/scenarios" className="btn btn-secondary">
          Back to Scenarios
        </Link>
      </section>
    );
  }

  if (!record) {
    notFound();
  }

  return (
    <div className="stack">
      <section className="hero">
        <div>
          <p className="eyebrow">Saved Snapshot</p>
          <h1>{record.name}</h1>
          <p className="hero-sub">
            Recorded{' '}
            {new Date(record.createdAt).toLocaleString('en-IN', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}{' '}
            · {record.input.users} users · {record.input.storageGb} GB storage ·{' '}
            {record.input.egressGb} GB/mo egress
            {record.input.requiresOsAccess ? ' · OS access' : ''}
            {record.input.dataResidencyOnCampus ? ' · On-campus' : ''}
            {record.input.multiInstitution ? ' · Multi-institution' : ''}
          </p>
        </div>

        <div className="btn-row no-print">
          <Link href="/" className="btn btn-secondary">
            New estimate
          </Link>
          <Link href="/scenarios" className="btn btn-secondary">
            All scenarios
          </Link>
          <DeleteScenarioButton id={record.id} redirectTo="/scenarios" />
        </div>
      </section>

      <ReportView report={record.report} scenarioName={record.name} />
    </div>
  );
}
