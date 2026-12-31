import type { WorkloadInput } from '@/lib/types';

const MAX_NAME_LENGTH = 100;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readNonNegative(
  raw: unknown,
  label: string,
  errors: string[],
  { integer = false, max = 1_000_000 } = {}
): number {
  if (raw === '' || raw === null || raw === undefined) {
    errors.push(`${label} is required.`);
    return 0;
  }
  const num = Number(raw);
  if (!Number.isFinite(num)) {
    errors.push(`${label} must be a valid number.`);
    return 0;
  }
  if (num < 0) {
    errors.push(`${label} cannot be negative.`);
    return 0;
  }
  if (num > max) {
    errors.push(`${label} cannot exceed ${max.toLocaleString('en-IN')}.`);
    return 0;
  }
  if (integer && !Number.isInteger(num)) {
    errors.push(`${label} must be a whole number.`);
    return 0;
  }
  return num;
}

/**
 * Parses either the new CloudLedger field names or the legacy Problem 2
 * field names (`storage`, `transfer`, `osControl`, `onCampus`, `shared`, `traffic`)
 * so `/api/estimate` stays compatible with automated checks.
 */
export function parseWorkloadInput(
  payload: unknown,
  { requireName = false }: { requireName?: boolean } = {}
): { errors: string[]; value?: WorkloadInput } {
  const errors: string[] = [];

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { errors: ['Request body must be a JSON object.'] };
  }

  const body = payload as Record<string, unknown>;

  let name: string | undefined;
  if (requireName || body.name !== undefined) {
    const trimmed = typeof body.name === 'string' ? body.name.trim() : '';
    if (requireName && !trimmed) {
      errors.push('Scenario name is required.');
    }
    if (trimmed.length > MAX_NAME_LENGTH) {
      errors.push(`Scenario name must be ${MAX_NAME_LENGTH} characters or fewer.`);
    }
    name = trimmed || undefined;
  }

  const users = readNonNegative(body.users, 'Users', errors, {
    integer: true,
    max: 1_000_000,
  });

  const storageGb = readNonNegative(
    body.storageGb ?? body.storage,
    'Storage (GB)',
    errors,
    { max: 1_000_000 }
  );

  const egressGb = readNonNegative(
    body.egressGb ?? body.transfer,
    'Outbound transfer (GB)',
    errors,
    { max: 1_000_000 }
  );

  const requiresOsAccess = Boolean(body.requiresOsAccess ?? body.osControl);
  const dataResidencyOnCampus = Boolean(body.dataResidencyOnCampus ?? body.onCampus);
  const multiInstitution = Boolean(body.multiInstitution ?? body.shared);
  const warmStandby = Boolean(body.warmStandby);

  const rawSeries = body.hourlyRps ?? body.traffic;
  let hourlyRps: number[] = [];
  if (!Array.isArray(rawSeries) || rawSeries.length !== 24) {
    errors.push('Hourly traffic must contain exactly 24 values (hours 0–23).');
  } else {
    hourlyRps = rawSeries.map((entry, hour) =>
      readNonNegative(entry, `Hour ${hour} RPS`, errors, { max: 100_000 })
    );
  }

  if (errors.length > 0) {
    return { errors };
  }

  return {
    errors: [],
    value: {
      ...(name ? { name } : {}),
      users,
      storageGb,
      egressGb,
      requiresOsAccess,
      dataResidencyOnCampus,
      multiInstitution,
      warmStandby,
      hourlyRps,
    },
  };
}

export function isValidUuid(id: string): boolean {
  return UUID_PATTERN.test(id);
}
