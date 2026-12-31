import Link from 'next/link';
import DeleteScenarioButton from '@/components/DeleteScenarioButton';
import { PRICING, WORKLOAD_PRESETS } from '@/data/pricing';
import { analyzeWorkload } from '@/lib/engine';
import { formatInr } from '@/lib/format';
import {
  fetchScenarioSummaries,
  isDatabaseConfigured,
} from '@/lib/repository';
import type { SavedScenarioSummary } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function ScenariosPage() {
  const presets = WORKLOAD_PRESETS.map((p) => {
    const rep = analyzeWorkload(p);
    return {
      id: p.id,
      label: p.label,
      tagline: p.tagline,
      serviceModel: rep.recommendation.serviceModel,
      deploymentModel: rep.recommendation.deploymentModel,
      monthlyTotal: rep.recommendation.monthlyTotal,
      peakRps: rep.metrics.peakRps,
      serviceLevelPct: rep.elasticity.serviceLevelPct,
      shortfallHours: rep.elasticity.shortfallHours,
      onPremCrossoverMonth: rep.breakEven.onPremCrossoverMonth,
    };
  });

  let saved: SavedScenarioSummary[] = [];
  let dbNote: string | null = null;

  if (!isDatabaseConfigured()) {
    dbNote =
      'DATABASE_URL is not configured yet. Connect a Neon Postgres database to persist, compare, and delete your custom scenarios.';
  } else {
    try {
      saved = await fetchScenarioSummaries();
    } catch {
      dbNote = 'Could not reach the database while loading saved scenarios.';
    }
  }

  return (
    <div className="stack">
      <section className="hero">
        <div>
          <p className="eyebrow">Scenario Ledger</p>
          <h1>Compare workloads side by side.</h1>
          <p className="hero-sub">
            Benchmark the four built-in reference archetypes alongside your saved
            Neon Postgres evaluations.
          </p>
        </div>
        <Link href="/" className="btn">
          New workload
        </Link>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Reference workload matrix</h2>
          <span className="panel-note">Computed live from pricing catalog</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Archetype</th>
                <th>Service</th>
                <th>Deployment</th>
                <th className="num">Peak RPS</th>
                <th className="num">SLA Served</th>
                <th className="num">On-Prem BE</th>
                <th className="num">Monthly Est.</th>
              </tr>
            </thead>
            <tbody>
              {presets.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.label}</strong>
                    <small>{p.tagline}</small>
                  </td>
                  <td>
                    <span className="badge badge-sage">{p.serviceModel}</span>
                  </td>
                  <td>{p.deploymentModel}</td>
                  <td className="num">{p.peakRps}</td>
                  <td className="num">
                    {p.serviceLevelPct}%
                    {p.shortfallHours > 0 && <small>{p.shortfallHours}h lag</small>}
                  </td>
                  <td className="num">
                    {p.onPremCrossoverMonth !== null
                      ? `${p.onPremCrossoverMonth} mo`
                      : 'Never'}
                  </td>
                  <td className="num">
                    <strong>{formatInr(p.monthlyTotal, PRICING.currency)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Saved scenarios</h2>
          <span className="panel-note">
            {dbNote ? 'Storage offline' : `${saved.length} saved`}
          </span>
        </div>

        {dbNote && (
          <div className="advisory">
            <strong>Database notice:</strong>
            <span>{dbNote}</span>
          </div>
        )}

        {!dbNote && saved.length === 0 && (
          <p className="panel-note">
            No saved records yet. Head to the <Link href="/">Workbench</Link> and
            click <strong>Save scenario to DB</strong>.
          </p>
        )}

        {saved.length > 0 && (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Service</th>
                  <th>Deployment</th>
                  <th className="num">Peak RPS</th>
                  <th className="num">SLA</th>
                  <th className="num">Monthly</th>
                  <th>Saved</th>
                  <th className="num">Action</th>
                </tr>
              </thead>
              <tbody>
                {saved.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/scenarios/${s.id}`}>
                        <strong>{s.name}</strong>
                      </Link>
                      <small>
                        {s.input.users} seats · {s.input.storageGb} GB storage
                      </small>
                    </td>
                    <td>
                      <span className="badge badge-sage">{s.serviceModel}</span>
                    </td>
                    <td>{s.deploymentModel}</td>
                    <td className="num">{s.peakRps}</td>
                    <td className="num">{s.serviceLevelPct}%</td>
                    <td className="num">
                      <strong>{formatInr(s.monthlyTotal, PRICING.currency)}</strong>
                    </td>
                    <td>
                      <small>
                        {new Date(s.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </small>
                    </td>
                    <td className="num">
                      <DeleteScenarioButton id={s.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
