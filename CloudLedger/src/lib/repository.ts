import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';
import type {
  AnalysisReport,
  SavedScenarioRecord,
  SavedScenarioSummary,
  WorkloadInput,
} from '@/lib/types';

let initialized = false;

export class DatabaseUnavailableError extends Error {
  constructor() {
    super('DATABASE_URL is not configured. Add a Neon Postgres URL to save scenarios.');
    this.name = 'DatabaseUnavailableError';
  }
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function getClient() {
  if (!isDatabaseConfigured()) {
    throw new DatabaseUnavailableError();
  }
  return neon(process.env.DATABASE_URL as string);
}

async function ensureTable() {
  const sql = getClient();
  if (!initialized) {
    await sql`
      CREATE TABLE IF NOT EXISTS ledger_scenarios (
        id UUID PRIMARY KEY,
        name TEXT NOT NULL,
        input JSONB NOT NULL,
        report JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    initialized = true;
  }
  return sql;
}

export async function pingDatabase(): Promise<'connected' | 'not_configured'> {
  if (!isDatabaseConfigured()) return 'not_configured';
  const sql = getClient();
  await sql`SELECT 1`;
  return 'connected';
}

export async function insertScenario(params: {
  name: string;
  input: WorkloadInput;
  report: AnalysisReport;
}): Promise<{ id: string }> {
  const sql = await ensureTable();
  const id = crypto.randomUUID();
  await sql`
    INSERT INTO ledger_scenarios (id, name, input, report)
    VALUES (
      ${id},
      ${params.name},
      ${JSON.stringify(params.input)}::jsonb,
      ${JSON.stringify(params.report)}::jsonb
    )
  `;
  return { id };
}

export async function fetchScenarioSummaries(
  limit = 60
): Promise<SavedScenarioSummary[]> {
  const sql = await ensureTable();
  const rows = await sql`
    SELECT id, name, input, report, created_at
    FROM ledger_scenarios
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;
  return rows.map((row) => {
    const rep = row.report as AnalysisReport;
    return {
      id: String(row.id),
      name: String(row.name),
      createdAt: String(row.created_at),
      input: row.input as WorkloadInput,
      serviceModel: rep.recommendation.serviceModel,
      deploymentModel: rep.recommendation.deploymentModel,
      monthlyTotal: rep.recommendation.monthlyTotal,
      peakRps: rep.metrics.peakRps,
      shortfallHours: rep.elasticity.shortfallHours,
      serviceLevelPct: rep.elasticity.serviceLevelPct,
    };
  });
}

export async function fetchScenarioById(
  id: string
): Promise<SavedScenarioRecord | null> {
  const sql = await ensureTable();
  const rows = await sql`
    SELECT id, name, input, report, created_at
    FROM ledger_scenarios
    WHERE id = ${id}
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    id: String(row.id),
    name: String(row.name),
    createdAt: String(row.created_at),
    input: row.input as WorkloadInput,
    report: row.report as AnalysisReport,
  };
}

export async function removeScenario(id: string): Promise<boolean> {
  const sql = await ensureTable();
  const rows = await sql`
    DELETE FROM ledger_scenarios
    WHERE id = ${id}
    RETURNING id
  `;
  return rows.length > 0;
}
