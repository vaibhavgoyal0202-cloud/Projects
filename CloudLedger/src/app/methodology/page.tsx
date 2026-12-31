import Link from 'next/link';
import { PRICING } from '@/data/pricing';

export default function MethodologyPage() {
  const c = PRICING.currency;

  return (
    <div className="stack">
      <section className="hero">
        <div>
          <p className="eyebrow">Methodology &amp; Rate Card</p>
          <h1>Every assumption, in plain sight.</h1>
          <p className="hero-sub">
            CloudLedger derives every recommendation, chart, and break-even point
            deterministically from the rules and ABES Cloud rate table below.
          </p>
        </div>
        <Link href="/" className="btn">
          Launch Workbench
        </Link>
      </section>

      <div className="split-2">
        <section className="panel">
          <h2>1. NIST Deployment Matrix</h2>
          <p className="panel-note" style={{ marginTop: 4, marginBottom: 12 }}>
            Mapped from data residency, institution sharing, and hardware capacity.
          </p>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>On-Campus</th>
                  <th>Shared</th>
                  <th>Topology</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>No</td>
                  <td>No</td>
                  <td><strong>Public Cloud</strong></td>
                </tr>
                <tr>
                  <td>No</td>
                  <td>Yes</td>
                  <td><strong>Community Cloud</strong></td>
                </tr>
                <tr>
                  <td>Yes</td>
                  <td>No</td>
                  <td>
                    <strong>Private Cloud</strong>
                    <small>Hybrid burst if peak &gt; {PRICING.onPrem.rawCapacityRps} RPS</small>
                  </td>
                </tr>
                <tr>
                  <td>Yes</td>
                  <td>Yes</td>
                  <td>
                    <strong>Community Cloud</strong>
                    <small>Hybrid burst if peak &gt; {PRICING.onPrem.rawCapacityRps} RPS</small>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <h2>2. Service-Model Eligibility</h2>
          <p className="panel-note" style={{ marginTop: 4, marginBottom: 12 }}>
            Lowest monthly cost wins among models allowed by your workload.
          </p>
          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.75 }}>
            <li>
              <strong>OS / root access required:</strong> Only <b>IaaS</b> is eligible.
              PaaS and SaaS abstract away the underlying OS.
            </li>
            <li>
              <strong>On-campus residency required:</strong> Compares <b>IaaS</b> and{' '}
              <b>PaaS</b> only (external multi-tenant SaaS excluded).
            </li>
            <li>
              <strong>Standard public workload:</strong> Evaluates <b>IaaS</b>,{' '}
              <b>PaaS</b>, and <b>SaaS</b> together and selects the most economical fit.
            </li>
            <li>
              <strong>Warm standby (optional):</strong> Adds 1 reserved buffer unit to
              eliminate the {PRICING.scaleDelayHours}-hour reactive scale-up lag.
            </li>
          </ul>
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>3. Rate card (source: <code>src/data/pricing.ts</code>)</h2>
          <span className="panel-note">
            Billing month: {PRICING.billingDays} days / {PRICING.billingHours} hours
          </span>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Resource</th>
                <th className="num">Rate</th>
                <th>Capacity &amp; Rule</th>
              </tr>
            </thead>
            <tbody>
              {PRICING.vmTiers.map((t) => (
                <tr key={t.id}>
                  <td><strong>IaaS — {t.label}</strong></td>
                  <td className="num">{c}{t.hourlyRate}/unit-hr</td>
                  <td>
                    {t.rawCapacityRps} RPS raw ·{' '}
                    {t.rawCapacityRps * PRICING.targetUtilization} RPS effective at{' '}
                    {PRICING.targetUtilization * 100}% target
                  </td>
                </tr>
              ))}
              <tr>
                <td><strong>PaaS — {PRICING.paasUnit.label}</strong></td>
                <td className="num">{c}{PRICING.paasUnit.hourlyRate}/unit-hr</td>
                <td>
                  {PRICING.paasUnit.rawCapacityRps} RPS raw ·{' '}
                  {PRICING.paasUnit.rawCapacityRps * PRICING.targetUtilization} RPS effective
                </td>
              </tr>
              <tr>
                <td><strong>Reserved Commitment Discount</strong></td>
                <td className="num">{PRICING.reservedDiscount * 100}% off</td>
                <td>
                  Beats on-demand above {(1 - PRICING.reservedDiscount) * 100}% average utilization
                </td>
              </tr>
              <tr>
                <td><strong>SaaS Seat License</strong></td>
                <td className="num">{c}{PRICING.saasPerUserMonthly}/seat-mo</td>
                <td>All-inclusive (hosting, storage &amp; egress bundled)</td>
              </tr>
              <tr>
                <td><strong>On-Premise Hardware</strong></td>
                <td className="num">
                  {c}{PRICING.onPrem.capex.toLocaleString('en-IN')}
                </td>
                <td>
                  Amortized over {PRICING.onPrem.amortizationMonths} mo +{' '}
                  {c}{PRICING.onPrem.monthlyMaintenance.toLocaleString('en-IN')}/mo upkeep ·{' '}
                  {PRICING.onPrem.rawCapacityRps} RPS cap
                </td>
              </tr>
              <tr>
                <td><strong>Storage &amp; Outbound Egress</strong></td>
                <td className="num">
                  {c}{PRICING.storagePerGbMonthly} / {c}{PRICING.egressPerGbMonthly} per GB
                </td>
                <td>Charged monthly on IaaS, PaaS, and On-Premise plans</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>4. Optimization &amp; Simulation Equations</h2>
        <div className="factor-grid">
          <div className="factor-card">
            <div className="factor-label">Hourly Unit Sizing</div>
            <p className="factor-detail" style={{ marginTop: 4 }}>
              <code>needed(h) = max({PRICING.minInstances}, ceil(rps(h) / (cap × {PRICING.targetUtilization})))</code>
            </p>
          </div>
          <div className="factor-card">
            <div className="factor-label">Reactive Lag Model</div>
            <p className="factor-detail" style={{ marginTop: 4 }}>
              Scaling down is immediate; scaling up waits {PRICING.scaleDelayHours} hour on a
              cyclic 24h profile, exposing shortfall hours accurately.
            </p>
          </div>
          <div className="factor-card">
            <div className="factor-label">Reserved + Burst Split</div>
            <p className="factor-detail" style={{ marginTop: 4 }}>
              Exhaustive search over integer reserved base counts <code>0..peak</code> minimizes
              combined reserved and hourly burst billing.
            </p>
          </div>
          <div className="factor-card">
            <div className="factor-label">Hardware Payback</div>
            <p className="factor-detail" style={{ marginTop: 4 }}>
              <code>capex / (cloudMonthly − (upkeep + dataCost))</code> months, plotted across
              a full {PRICING.onPrem.amortizationMonths}-month TCO curve.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
