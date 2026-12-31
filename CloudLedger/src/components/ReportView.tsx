'use client';

import { useState } from 'react';
import BreakEvenCurveChart from '@/components/charts/BreakEvenCurveChart';
import CostBarChart from '@/components/charts/CostBarChart';
import UtilizationAreaChart from '@/components/charts/UtilizationAreaChart';
import { buildReportCsv, formatInr, triggerDownload } from '@/lib/format';
import type { AnalysisReport } from '@/lib/types';

type TabKey = 'overview' | 'elasticity' | 'breakeven' | 'ledger';

interface Props {
  report: AnalysisReport;
  scenarioName?: string;
}

export default function ReportView({ report, scenarioName }: Props) {
  const [tab, setTab] = useState<TabKey>('overview');
  const cur = report.currency;
  const slug = (scenarioName || 'cloudledger-report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'cloudledger-report';

  const handleExportCsv = () => {
    triggerDownload(`${slug}.csv`, buildReportCsv(report), 'text/csv;charset=utf-8');
  };

  const handleExportJson = () => {
    triggerDownload(
      `${slug}.json`,
      JSON.stringify(report, null, 2),
      'application/json;charset=utf-8'
    );
  };

  const tabs: Array<{ id: TabKey; label: string }> = [
    { id: 'overview', label: 'Overview & Cost Chart' },
    { id: 'elasticity', label: '24h Elasticity' },
    { id: 'breakeven', label: '36-Mo Break-Even' },
    { id: 'ledger', label: 'Full Cost Sheet' },
  ];

  return (
    <div className="stack">
      {/* Executive Verdict Band */}
      <section className="verdict-band" aria-label="Recommendation verdict">
        <div>
          <div className="verdict-kicker">Recommended Model</div>
          <div className="verdict-value accent">{report.recommendation.serviceModel}</div>
          <div className="verdict-sub">{report.recommendation.planTitle}</div>
        </div>
        <div>
          <div className="verdict-kicker">Deployment Topology</div>
          <div className="verdict-value">{report.recommendation.deploymentModel}</div>
          <div className="verdict-sub">
            Peak {report.metrics.peakRps} RPS · Avg {report.metrics.avgRps} RPS ({report.metrics.peakToAvgRatio}×)
          </div>
        </div>
        <div>
          <div className="verdict-kicker">Monthly Estimate</div>
          <div className="verdict-value mono">
            {formatInr(report.recommendation.monthlyTotal, cur)}
          </div>
          <div className="verdict-sub">
            {formatInr(report.recommendation.annualEstimate, cur)} / yr projected
          </div>
        </div>
      </section>

      {/* Main Analysis Card */}
      <section className="panel">
        <div className="tab-bar no-print" role="tablist" aria-label="Analysis views">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`tab-btn${tab === t.id ? ' active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div>
            <div className="panel-head">
              <h2>Cost breakdown across plans</h2>
              <span className="panel-note">
                Data: {formatInr(report.metrics.storageCost, cur)} storage +{' '}
                {formatInr(report.metrics.egressCost, cur)} egress
              </span>
            </div>

            <CostBarChart plans={report.plans} currency={cur} />

            <div className="factor-grid">
              {report.recommendation.factors.map((f) => (
                <div key={f.label} className="factor-card">
                  <div className="factor-top">
                    <span className="factor-label">{f.label}</span>
                    <span className="factor-val">{f.value}</span>
                  </div>
                  <p className="factor-detail">{f.detail}</p>
                </div>
              ))}
            </div>

            {report.recommendation.advisories.map((msg, i) => (
              <div key={i} className="advisory">
                <strong>Advisory:</strong>
                <span>{msg}</span>
              </div>
            ))}
          </div>
        )}

        {/* ELASTICITY */}
        {tab === 'elasticity' && (
          <div>
            <div className="panel-head">
              <h2>
                24-hour elasticity ({report.elasticity.simulatedTier})
              </h2>
              <span className="panel-note">
                {report.elasticity.warmStandbyActive
                  ? 'Warm standby active (0h scale-up lag)'
                  : `${report.elasticity.scaleDelayHours}h reactive scale-up lag`}
              </span>
            </div>

            <div className="kpi-row">
              <div className="kpi-card">
                <div className="kpi-label">Service Level</div>
                <div className="kpi-value">{report.elasticity.serviceLevelPct}%</div>
                <div className="kpi-foot">of hourly demand served</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Shortfall Hours</div>
                <div className="kpi-value">{report.elasticity.shortfallHours}h</div>
                <div className="kpi-foot">
                  {report.elasticity.totalUnservedRpsHrs} RPS-hrs unserved
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Elastic Util</div>
                <div className="kpi-value">{report.elasticity.autoscaleUtilPct}%</div>
                <div className="kpi-foot">vs {report.elasticity.fixedUtilPct}% fixed peak</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Waste Cut</div>
                <div className="kpi-value">{report.elasticity.overprovisioningCutPct}%</div>
                <div className="kpi-foot">idle capacity avoided</div>
              </div>
            </div>

            <UtilizationAreaChart
              series={report.elasticity.series}
              fixedCapacityRps={report.elasticity.fixedCapacityRps}
            />

            <div className="advisory" style={{ marginTop: 14 }}>
              <strong>Committed + Burst ({report.commitmentPlan.tierLabel}):</strong>
              <span>
                Reserve <b>{report.commitmentPlan.reservedUnits}</b> base unit(s) and burst up to{' '}
                <b>+{report.commitmentPlan.maxOnDemandUnits}</b> on-demand for{' '}
                <b>{formatInr(report.commitmentPlan.monthlyTotal, cur)}/mo</b> — saving{' '}
                {formatInr(Math.max(0, report.commitmentPlan.savingsVsAutoscale), cur)} vs pure autoscale
                and {formatInr(Math.max(0, report.commitmentPlan.savingsVsFixedPeak), cur)} vs fixed peak.
              </span>
            </div>
          </div>
        )}

        {/* BREAK-EVEN */}
        {tab === 'breakeven' && (
          <div>
            <div className="panel-head">
              <h2>{report.breakEven.horizonMonths}-month cumulative TCO curve</h2>
              <span className="panel-note">{report.breakEven.cloudReferenceLabel}</span>
            </div>

            <div className="kpi-row">
              <div className="kpi-card">
                <div className="kpi-label">Cloud Monthly</div>
                <div className="kpi-value">
                  {formatInr(report.breakEven.cloudMonthly, cur)}
                </div>
                <div className="kpi-foot">zero upfront capex</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">On-Prem Upfront</div>
                <div className="kpi-value">
                  {formatInr(report.breakEven.onPremUpfront, cur)}
                </div>
                <div className="kpi-foot">
                  +{formatInr(report.breakEven.onPremRecurringMonthly, cur)}/mo upkeep &amp; data
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Hardware Payback</div>
                <div className="kpi-value">
                  {report.breakEven.onPremCrossoverMonth !== null
                    ? `${report.breakEven.onPremCrossoverMonth} mo`
                    : 'Never'}
                </div>
                <div className="kpi-foot">vs best cloud option</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">SaaS Threshold</div>
                <div className="kpi-value">
                  {report.breakEven.saasUserThreshold ?? '—'} seats
                </div>
                <div className="kpi-foot">above favors cloud</div>
              </div>
            </div>

            <BreakEvenCurveChart
              curve={report.breakEven.curve}
              crossoverMonth={report.breakEven.onPremCrossoverMonth}
              currency={cur}
            />

            <div className="split-2" style={{ marginTop: 14 }}>
              <div className="factor-card">
                <div className="factor-label">On-Premise Verdict</div>
                <p className="factor-detail" style={{ marginTop: 4 }}>
                  {report.breakEven.onPremSummary}
                </p>
              </div>
              <div className="factor-card">
                <div className="factor-label">SaaS &amp; Commitment Verdict</div>
                <p className="factor-detail" style={{ marginTop: 4 }}>
                  {report.breakEven.saasSummary} Reserved instances beat on-demand above{' '}
                  <b>{report.breakEven.reservedBreakEvenUtilPct}%</b> average utilization.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* FULL COST SHEET */}
        {tab === 'ledger' && (
          <div>
            <div className="panel-head">
              <h2>Full monthly cost ledger</h2>
              <span className="panel-note">Sorted lowest to highest total cost</span>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>Plan</th>
                    <th>Status</th>
                    <th className="num">Compute</th>
                    <th className="num">Data</th>
                    <th className="num">Total / mo</th>
                    <th className="num">Delta</th>
                  </tr>
                </thead>
                <tbody>
                  {report.plans.map((p) => (
                    <tr
                      key={p.id}
                      className={
                        p.isRecommended
                          ? 'row-recommended'
                          : !p.eligible
                            ? 'row-excluded'
                            : undefined
                      }
                    >
                      <td>
                        <strong>{p.family}</strong>
                      </td>
                      <td>
                        {p.title}
                        <small>{p.subtitle}</small>
                      </td>
                      <td>
                        {p.isRecommended ? (
                          <span className="badge badge-sage">Recommended</span>
                        ) : p.isLowestOverall ? (
                          <span className="badge badge-terracotta">Lowest</span>
                        ) : !p.eligible ? (
                          <span className="badge badge-muted">Excluded</span>
                        ) : (
                          <span className="badge badge-muted">Eligible</span>
                        )}
                      </td>
                      <td className="num">{formatInr(p.computeCost, cur)}</td>
                      <td className="num">{formatInr(p.dataCost, cur)}</td>
                      <td className="num">
                        <strong>{formatInr(p.totalCost, cur)}</strong>
                      </td>
                      <td className="num">
                        {p.deltaFromLowest === 0
                          ? 'Baseline'
                          : `+${formatInr(p.deltaFromLowest, cur)}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Export Toolbar */}
        <div className="report-toolbar no-print">
          <span className="panel-note">
            Generated from ABES Cloud rate card · All totals in INR ({cur})
          </span>
          <div className="btn-row">
            <button type="button" className="btn btn-secondary" onClick={handleExportCsv}>
              Export CSV
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleExportJson}>
              Export JSON
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
              Print / PDF
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
