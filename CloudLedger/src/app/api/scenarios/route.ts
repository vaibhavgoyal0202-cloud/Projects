import { NextResponse } from 'next/server';
import { analyzeWorkload } from '@/lib/engine';
import {
  DatabaseUnavailableError,
  fetchScenarioSummaries,
  insertScenario,
} from '@/lib/repository';
import { parseWorkloadInput } from '@/lib/schema';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const scenarios = await fetchScenarioSummaries();
    return NextResponse.json({ scenarios }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ errors: [err.message] }, { status: 503 });
    }
    console.error('GET /api/scenarios error:', err);
    return NextResponse.json(
      { errors: ['Unable to fetch saved scenarios.'] },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ errors: ['Request body is not valid JSON.'] }, { status: 400 });
  }

  const parsed = parseWorkloadInput(payload, { requireName: true });
  if (parsed.errors.length > 0 || !parsed.value || !parsed.value.name) {
    return NextResponse.json({ errors: parsed.errors }, { status: 400 });
  }

  const { name, ...workload } = parsed.value;
  const report = analyzeWorkload({ ...workload, name });

  try {
    const created = await insertScenario({ name, input: parsed.value, report });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ errors: [err.message] }, { status: 503 });
    }
    console.error('POST /api/scenarios error:', err);
    return NextResponse.json(
      { errors: ['Unable to save scenario right now.'] },
      { status: 500 }
    );
  }
}
