import type { ComputeTier } from '@/lib/types';

export const PRICING = {
  currency: '₹',
  targetUtilization: 0.7,
  minInstances: 1,
  scaleDelayHours: 1,
  billingDays: 30,
  billingHours: 720,
  reservedDiscount: 0.4,
  vmTiers: [
    { id: 'small', label: 'Small VM', hourlyRate: 4, rawCapacityRps: 100 },
    { id: 'medium', label: 'Medium VM', hourlyRate: 8, rawCapacityRps: 200 },
    { id: 'large', label: 'Large VM', hourlyRate: 16, rawCapacityRps: 400 },
  ] satisfies ComputeTier[],
  paasUnit: {
    id: 'paas',
    label: 'Managed PaaS Unit',
    hourlyRate: 6,
    rawCapacityRps: 150,
  } satisfies ComputeTier,
  saasPerUserMonthly: 150,
  onPrem: {
    capex: 240_000,
    amortizationMonths: 36,
    monthlyMaintenance: 3_000,
    rawCapacityRps: 400,
  },
  storagePerGbMonthly: 2,
  egressPerGbMonthly: 5,
} as const;

export interface WorkloadPreset {
  id: string;
  label: string;
  tagline: string;
  users: number;
  storageGb: number;
  egressGb: number;
  requiresOsAccess: boolean;
  dataResidencyOnCampus: boolean;
  multiInstitution: boolean;
  warmStandby: boolean;
  hourlyRps: number[];
}

export const WORKLOAD_PRESETS: WorkloadPreset[] = [
  {
    id: 'university-portal',
    label: 'University Portal',
    tagline: 'Daytime lectures, exams & evening assignments',
    users: 220,
    storageGb: 60,
    egressGb: 120,
    requiresOsAccess: false,
    dataResidencyOnCampus: false,
    multiInstitution: false,
    warmStandby: false,
    hourlyRps: [
      6, 4, 3, 2, 4, 10, 28, 75, 195, 310, 340, 290, 210, 250, 295, 270, 190,
      125, 95, 115, 135, 85, 35, 14,
    ],
  },
  {
    id: 'quick-commerce',
    label: 'Quick-Commerce Peak',
    tagline: 'Sharp lunch & dinner surges above 400 RPS',
    users: 350,
    storageGb: 120,
    egressGb: 400,
    requiresOsAccess: false,
    dataResidencyOnCampus: false,
    multiInstitution: false,
    warmStandby: false,
    hourlyRps: [
      28, 16, 10, 6, 6, 14, 38, 70, 95, 115, 175, 340, 560, 490, 210, 155, 180,
      275, 480, 640, 590, 380, 190, 75,
    ],
  },
  {
    id: 'steady-saas',
    label: 'Steady B2B SaaS',
    tagline: 'Predictable business traffic suited to commitments',
    users: 140,
    storageGb: 80,
    egressGb: 90,
    requiresOsAccess: false,
    dataResidencyOnCampus: false,
    multiInstitution: false,
    warmStandby: true,
    hourlyRps: [
      55, 50, 48, 46, 52, 65, 90, 120, 145, 160, 165, 160, 150, 158, 162, 155,
      140, 118, 96, 84, 72, 66, 60, 56,
    ],
  },
  {
    id: 'nightly-batch',
    label: 'Nightly Batch Analytics',
    tagline: 'Near-idle daytime, intense overnight ETL jobs',
    users: 45,
    storageGb: 450,
    egressGb: 220,
    requiresOsAccess: true,
    dataResidencyOnCampus: true,
    multiInstitution: false,
    warmStandby: false,
    hourlyRps: [
      420, 460, 440, 380, 190, 30, 12, 10, 15, 18, 22, 20, 18, 16, 20, 18, 15,
      12, 14, 20, 45, 90, 210, 360,
    ],
  },
];
