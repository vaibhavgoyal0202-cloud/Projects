import type { AnalysisReport } from '@/lib/types';

export function formatInr(amount: number, currency = '₹'): string {
  return `${currency}${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatCompactInr(amount: number, currency = '₹'): string {
  const abs = Math.abs(amount);
  if (abs >= 1_00_000) return `${currency}${(amount / 1_00_000).toFixed(1)}L`;
  if (abs >= 1_000) return `${currency}${(amount / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}k`;
  return `${currency}${Math.round(amount)}`;
}

export function buildReportCsv(report: AnalysisReport): string {
  const lines: string[] = [
    ['Plan Family', 'Plan Title', 'Compute (INR)', 'Data (INR)', 'Monthly Total (INR)', 'Eligible', 'Recommended']
      .map((h) => `"${h}"`)
      .join(','),
  ];

  for (const plan of report.plans) {
    lines.push(
      [
        `"${plan.family}"`,
        `"${plan.title.replace(/"/g, '""')}"`,
        plan.computeCost,
        plan.dataCost,
        plan.totalCost,
        plan.eligible ? 'Yes' : 'No',
        plan.isRecommended ? 'Yes' : 'No',
      ].join(',')
    );
  }

  lines.push('');
  lines.push(
    ['Hour', 'Demand RPS', 'Needed Units', 'Active Units', 'Capacity RPS', 'Served RPS', 'Unserved RPS', 'Utilization %']
      .map((h) => `"${h}"`)
      .join(',')
  );

  for (const pt of report.elasticity.series) {
    lines.push(
      [
        pt.hour,
        pt.demandRps,
        pt.neededInstances,
        pt.activeInstances,
        pt.capacityRps,
        pt.servedRps,
        pt.unservedRps,
        pt.utilizationPct,
      ].join(',')
    );
  }

  return lines.join('\n');
}

export function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
