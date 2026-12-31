import { NextResponse } from 'next/server';
import { analyzeWorkload } from '@/lib/engine';
import { parseWorkloadInput } from '@/lib/schema';

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ errors: ['Request body is not valid JSON.'] }, { status: 400 });
  }

  const parsed = parseWorkloadInput(payload, { requireName: false });
  if (parsed.errors.length > 0 || !parsed.value) {
    return NextResponse.json({ errors: parsed.errors }, { status: 400 });
  }

  const report = analyzeWorkload(parsed.value);
  return NextResponse.json(report, { status: 200 });
}
