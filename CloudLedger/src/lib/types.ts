export type ServiceModel = 'IaaS' | 'PaaS' | 'SaaS';
export type DeploymentModel =
  | 'Public Cloud'
  | 'Private Cloud'
  | 'Community Cloud'
  | 'Hybrid Cloud';

export type PlanFamily = 'IaaS' | 'PaaS' | 'SaaS' | 'On-Premise';

export interface ComputeTier {
  id: string;
  label: string;
  hourlyRate: number;
  rawCapacityRps: number;
}

export interface WorkloadInput {
  name?: string;
  users: number;
  storageGb: number;
  egressGb: number;
  requiresOsAccess: boolean;
  dataResidencyOnCampus: boolean;
  multiInstitution: boolean;
  warmStandby?: boolean;
  hourlyRps: number[];
}

export interface CostPlan {
  id: string;
  family: PlanFamily;
  title: string;
  subtitle: string;
  computeCost: number;
  dataCost: number;
  totalCost: number;
  eligible: boolean;
  isLowestOverall: boolean;
  isRecommended: boolean;
  deltaFromLowest: number;
}

export interface HourlyPoint {
  hour: number;
  demandRps: number;
  neededInstances: number;
  activeInstances: number;
  capacityRps: number;
  servedRps: number;
  unservedRps: number;
  fixedCapacityRps: number;
  utilizationPct: number;
}

export interface BreakEvenPoint {
  month: number;
  cloud: number;
  onPrem: number;
  saas: number;
}

export interface DecisionFactor {
  label: string;
  value: string;
  detail: string;
}

export interface HybridCommitmentPlan {
  tierLabel: string;
  reservedUnits: number;
  maxOnDemandUnits: number;
  burstUnitHoursPerDay: number;
  computeCost: number;
  dataCost: number;
  monthlyTotal: number;
  savingsVsAutoscale: number;
  savingsVsFixedPeak: number;
  paasCounterpart: {
    reservedUnits: number;
    maxOnDemandUnits: number;
    monthlyTotal: number;
  };
}

export interface AnalysisReport {
  input: WorkloadInput;
  generatedAt: string;
  currency: string;
  recommendation: {
    serviceModel: ServiceModel;
    deploymentModel: DeploymentModel;
    planTitle: string;
    monthlyTotal: number;
    annualEstimate: number;
    lowestOverall: {
      family: PlanFamily;
      title: string;
      totalCost: number;
    };
    factors: DecisionFactor[];
    advisories: string[];
  };
  metrics: {
    peakRps: number;
    avgRps: number;
    minRps: number;
    peakToAvgRatio: number;
    storageCost: number;
    egressCost: number;
    dataCost: number;
  };
  plans: CostPlan[];
  elasticity: {
    simulatedTier: string;
    scaleDelayHours: number;
    warmStandbyActive: boolean;
    effectiveCapPerUnit: number;
    fixedPeakUnits: number;
    fixedCapacityRps: number;
    shortfallHours: number;
    totalDemandRpsHrs: number;
    totalServedRpsHrs: number;
    totalUnservedRpsHrs: number;
    serviceLevelPct: number;
    autoscaleUtilPct: number;
    fixedUtilPct: number;
    overprovisioningCutPct: number;
    series: HourlyPoint[];
  };
  commitmentPlan: HybridCommitmentPlan;
  breakEven: {
    horizonMonths: number;
    cloudReferenceLabel: string;
    cloudMonthly: number;
    onPremUpfront: number;
    onPremAmortizedMonthly: number;
    onPremRecurringMonthly: number;
    onPremAllInMonthly: number;
    onPremCrossoverMonth: number | null;
    onPremSummary: string;
    saasUserThreshold: number | null;
    saasSummary: string;
    reservedBreakEvenUtilPct: number;
    curve: BreakEvenPoint[];
  };
}

export interface SavedScenarioSummary {
  id: string;
  name: string;
  createdAt: string;
  input: WorkloadInput;
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  monthlyTotal: number;
  peakRps: number;
  shortfallHours: number;
  serviceLevelPct: number;
}

export interface SavedScenarioRecord {
  id: string;
  name: string;
  createdAt: string;
  input: WorkloadInput;
  report: AnalysisReport;
}
