import { NextResponse } from 'next/server';
import {
  DatabaseUnavailableError,
  fetchScenarioById,
  removeScenario,
} from '@/lib/repository';
import { isValidUuid } from '@/lib/schema';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params;

  if (!isValidUuid(id)) {
    return NextResponse.json({ errors: ['Invalid scenario ID.'] }, { status: 404 });
  }

  try {
    const record = await fetchScenarioById(id);
    if (!record) {
      return NextResponse.json({ errors: ['Scenario not found.'] }, { status: 404 });
    }
    return NextResponse.json(record, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ errors: [err.message] }, { status: 503 });
    }
    console.error('GET /api/scenarios/[id] error:', err);
    return NextResponse.json(
      { errors: ['Unable to load scenario.'] },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;

  if (!isValidUuid(id)) {
    return NextResponse.json({ errors: ['Invalid scenario ID.'] }, { status: 404 });
  }

  try {
    const deleted = await removeScenario(id);
    if (!deleted) {
      return NextResponse.json({ errors: ['Scenario not found.'] }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ errors: [err.message] }, { status: 503 });
    }
    console.error('DELETE /api/scenarios/[id] error:', err);
    return NextResponse.json(
      { errors: ['Unable to delete scenario.'] },
      { status: 500 }
    );
  }
}
