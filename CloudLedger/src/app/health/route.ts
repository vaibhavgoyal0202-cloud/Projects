import { NextResponse } from 'next/server';
import { pingDatabase } from '@/lib/repository';

export const dynamic = 'force-dynamic';

export async function GET() {
  const timestamp = new Date().toISOString();
  const rollNo = process.env.ROLL_NO?.trim() || null;

  try {
    const db = await pingDatabase();
    return NextResponse.json(
      {
        status: 'ok',
        service: 'cloudledger',
        version: '2.0.0',
        rollNo,
        db,
        timestamp,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        status: 'degraded',
        service: 'cloudledger',
        version: '2.0.0',
        rollNo,
        db: 'error',
        error: 'Database ping failed.',
        timestamp,
      },
      { status: 503 }
    );
  }
}
