import { PRICING } from '@/data/pricing';
import type {
  AnalysisReport,
  BreakEvenPoint,
  ComputeTier,
  CostPlan,
  DecisionFactor,
  DeploymentModel,
  HourlyPoint,
  PlanFamily,
  ServiceModel,
  WorkloadInput,
} from '@/lib/types';

interface TierEvaluation {
  tier: ComputeTier;
  effectiveCap: number;
  neededByHour: number[];
  peakUnits: number;
  autoscaleCompute: number;
  fixedPeakCompute: number;
  reservedFixedCompute: number;
  commitment: {
    reservedUnits: number;
    maxOnDemandUnits: number;
    burstUnitHoursPerDay: number;
    computeCost: number;
  };
}

const r0 = (n: number) => Math.round(n);
const r1 = (n: number) => Math.round(n * 10) / 10;

function evaluateTier(tier: ComputeTier, hourlyRps: number[]): TierEvaluation {
  const effectiveCap = tier.rawCapacityRps * PRICING.targetUtilization;
  const neededByHour = hourlyRps.map((rps) =>
    Math.max(PRICING.minInstances, rps <= 0 ? PRICING.minInstances : Math.ceil(rps / effectiveCap))
  );

  const peakUnits = Math.max(...neededByHour);
  const dailyUnitHours = neededByHour.reduce((sum, n) => sum + n, 0);

  const autoscaleCompute = dailyUnitHours * tier.hourlyRate * PRICING.billingDays;
  const fixedPeakCompute = peakUnits * tier.hourlyRate * PRICING.billingHours;
  const reservedFixedCompute = fixedPeakCompute * (1 - PRICING.reservedDiscount);

  let bestReserved = 0;
  let bestBurstDaily = dailyUnitHours;
  let bestCompute = autoscaleCompute;

  for (let base = 0; base <= peakUnits; base++) {
    const burstDaily = neededByHour.reduce((sum, n) => sum + Math.max(0, n - base), 0);
    const total =
      base * tier.hourlyRate * PRICING.billingHours * (1 - PRICING.reservedDiscount) +
      burstDaily * tier.hourlyRate * PRICING.billingDays;
    if (total < bestCompute) {
      bestCompute = total;
      bestReserved = base;
      bestBurstDaily = burstDaily;
    }
  }

  return {
    tier,
    effectiveCap,
    neededByHour,
    peakUnits,
    autoscaleCompute: r0(autoscaleCompute),
    fixedPeakCompute: r0(fixedPeakCompute),
    reservedFixedCompute: r0(reservedFixedCompute),
    commitment: {
      reservedUnits: bestReserved,
      maxOnDemandUnits: Math.max(0, peakUnits - bestReserved),
      burstUnitHoursPerDay: bestBurstDaily,
      computeCost: r0(bestCompute),
    },
  };
}

function simulateElasticity(
  evalResult: TierEvaluation,
  hourlyRps: number[],
  warmStandby: boolean
) {
  const delay = warmStandby ? 0 : PRICING.scaleDelayHours;
  const cap = evalResult.effectiveCap;
  const fixedCapacityRps = r1(evalResult.peakUnits * cap);

  const series: HourlyPoint[] = hourlyRps.map((demandRps, hour) => {
    let provisioned = evalResult.neededByHour[hour];
    for (let lag = 1; lag <= delay; lag++) {
      const prior = evalResult.neededByHour[(hour - lag + 24) % 24];
      if (prior < provisioned) provisioned = prior;
    }
    const activeInstances = Math.max(PRICING.minInstances, provisioned);
    const capacityRps = r1(activeInstances * cap);
    const servedRps = r1(Math.min(demandRps, capacityRps));
    const unservedRps = r1(Math.max(0, demandRps - capacityRps));
    const utilizationPct = capacityRps > 0 ? r1((servedRps / capacityRps) * 100) : 0;

    return {
      hour,
      demandRps,
      neededInstances: evalResult.neededByHour[hour],
      activeInstances,
      capacityRps,
      servedRps,
      unservedRps,
      fixedCapacityRps,
      utilizationPct,
    };
  });

  const totalDemandRpsHrs = r1(hourlyRps.reduce((s, v) => s + v, 0));
  const totalServedRpsHrs = r1(series.reduce((s, p) => s + p.servedRps, 0));
  const totalUnservedRpsHrs = r1(series.reduce((s, p) => s + p.unservedRps, 0));
  const totalAutoCap = series.reduce((s, p) => s + p.capacityRps, 0);
  const totalFixedCap = fixedCapacityRps * 24;
  const shortfallHours = series.filter((p) => p.unservedRps > 0).length;

  const fixedIdle = totalFixedCap - totalDemandRpsHrs;
  const autoIdle = totalAutoCap - totalServedRpsHrs;

  return {
    simulatedTier: evalResult.tier.label,
    scaleDelayHours: delay,
    warmStandbyActive: warmStandby,
    effectiveCapPerUnit: cap,
    fixedPeakUnits: evalResult.peakUnits,
    fixedCapacityRps,
    shortfallHours,
    totalDemandRpsHrs,
    totalServedRpsHrs,
    totalUnservedRpsHrs,
    serviceLevelPct:
      totalDemandRpsHrs > 0 ? r1((totalServedRpsHrs / totalDemandRpsHrs) * 100) : 100,
    autoscaleUtilPct: totalAutoCap > 0 ? r1((totalServedRpsHrs / totalAutoCap) * 100) : 0,
    fixedUtilPct: totalFixedCap > 0 ? r1((totalDemandRpsHrs / totalFixedCap) * 100) : 0,
    overprovisioningCutPct:
      fixedIdle > 0 ? r1(Math.max(0, (1 - autoIdle / fixedIdle) * 100)) : 0,
    series,
  };
}

export function analyzeWorkload(input: WorkloadInput): AnalysisReport {
  const {
    users,
    storageGb,
    egressGb,
    requiresOsAccess,
    dataResidencyOnCampus,
    multiInstitution,
    warmStandby = false,
    hourlyRps,
  } = input;

  const storageCost = r0(storageGb * PRICING.storagePerGbMonthly);
  const egressCost = r0(egressGb * PRICING.egressPerGbMonthly);
  const dataCost = storageCost + egressCost;

  const peakRps = Math.max(...hourlyRps);
  const minRps = Math.min(...hourlyRps);
  const avgRps = r1(hourlyRps.reduce((s, v) => s + v, 0) / 24);
  const peakToAvgRatio = avgRps > 0 ? r1(peakRps / avgRps) : 1;

  // Evaluate VM tiers and PaaS runtime
  const vmEvals = PRICING.vmTiers.map((tier) => evaluateTier(tier, hourlyRps));
  const bestVm = vmEvals.reduce((best, cur) =>
    cur.autoscaleCompute < best.autoscaleCompute ? cur : best
  );
  const paasEval = evaluateTier(PRICING.paasUnit, hourlyRps);

  // Warm standby adds 1 extra reserved unit of capacity to remove scale-up lag
  const standbyVmFee = warmStandby
    ? r0(bestVm.tier.hourlyRate * PRICING.billingHours * (1 - PRICING.reservedDiscount))
    : 0;
  const standbyPaasFee = warmStandby
    ? r0(paasEval.tier.hourlyRate * PRICING.billingHours * (1 - PRICING.reservedDiscount))
    : 0;

  const saasTotal = r0(users * PRICING.saasPerUserMonthly);

  const onPremAmortizedMonthly = r0(
    PRICING.onPrem.capex / PRICING.onPrem.amortizationMonths
  );
  const onPremRecurringMonthly = r0(PRICING.onPrem.monthlyMaintenance + dataCost);
  const onPremAllInMonthly = r0(onPremAmortizedMonthly + onPremRecurringMonthly);
  const onPremEffCap = r1(PRICING.onPrem.rawCapacityRps * PRICING.targetUtilization);
  const fitsOnPremPeak = peakRps <= PRICING.onPrem.rawCapacityRps;
  const fitsOnPremTarget = peakRps <= onPremEffCap;

  const eligibleFamilies = new Set<PlanFamily>(
    requiresOsAccess
      ? ['IaaS']
      : dataResidencyOnCampus
        ? ['IaaS', 'PaaS']
        : ['IaaS', 'PaaS', 'SaaS']
  );

  const rawPlans = [
    {
      id: 'iaas-commitment',
      family: 'IaaS' as PlanFamily,
      title: `Reserved + Burst (${bestVm.tier.label})`,
      subtitle: `${bestVm.commitment.reservedUnits} reserved + up to ${bestVm.commitment.maxOnDemandUnits} burst${warmStandby ? ' + 1 warm standby' : ''}`,
      computeCost: bestVm.commitment.computeCost + standbyVmFee,
      dataCost,
    },
    {
      id: 'iaas-autoscale',
      family: 'IaaS' as PlanFamily,
      title: `Elastic On-Demand (${bestVm.tier.label})`,
      subtitle: `Up to ${bestVm.peakUnits} × ${bestVm.tier.label}${warmStandby ? ' + 1 warm standby' : ''}`,
      computeCost: bestVm.autoscaleCompute + standbyVmFee,
      dataCost,
    },
    {
      id: 'iaas-reserved',
      family: 'IaaS' as PlanFamily,
      title: `All-Reserved Fixed (${bestVm.tier.label})`,
      subtitle: `${bestVm.peakUnits} reserved running 24×7 (40% off)`,
      computeCost: bestVm.reservedFixedCompute,
      dataCost,
    },
    {
      id: 'iaas-fixed',
      family: 'IaaS' as PlanFamily,
      title: `On-Demand Fixed (${bestVm.tier.label})`,
      subtitle: `${bestVm.peakUnits} units sized for peak permanently`,
      computeCost: bestVm.fixedPeakCompute,
      dataCost,
    },
    {
      id: 'paas-commitment',
      family: 'PaaS' as PlanFamily,
      title: 'Managed Reserved + Burst',
      subtitle: `${paasEval.commitment.reservedUnits} reserved + up to ${paasEval.commitment.maxOnDemandUnits} burst${warmStandby ? ' + 1 warm standby' : ''}`,
      computeCost: paasEval.commitment.computeCost + standbyPaasFee,
      dataCost,
    },
    {
      id: 'paas-autoscale',
      family: 'PaaS' as PlanFamily,
      title: 'Managed Autoscale',
      subtitle: `Up to ${paasEval.peakUnits} PaaS units, zero OS ops${warmStandby ? ' + standby' : ''}`,
      computeCost: paasEval.autoscaleCompute + standbyPaasFee,
      dataCost,
    },
    {
      id: 'paas-fixed',
      family: 'PaaS' as PlanFamily,
      title: 'Managed Fixed Peak',
      subtitle: `${paasEval.peakUnits} PaaS units 24×7`,
      computeCost: paasEval.fixedPeakCompute,
      dataCost,
    },
    {
      id: 'saas-seat',
      family: 'SaaS' as PlanFamily,
      title: 'Per-Seat Subscription',
      subtitle: `${users} seats × ${PRICING.currency}${PRICING.saasPerUserMonthly}/mo (all-inclusive)`,
      computeCost: saasTotal,
      dataCost: 0,
    },
    {
      id: 'onprem-owned',
      family: 'On-Premise' as PlanFamily,
      title: `Owned Hardware (${PRICING.onPrem.amortizationMonths}-mo)`,
      subtitle: fitsOnPremPeak
        ? `Cap ${PRICING.onPrem.rawCapacityRps} RPS (${onPremEffCap} RPS at 70% target)`
        : `Over capacity at ${peakRps} RPS (cap ${PRICING.onPrem.rawCapacityRps})`,
      computeCost: onPremAmortizedMonthly + PRICING.onPrem.monthlyMaintenance,
      dataCost,
    },
  ];

  const lowestTotal = Math.min(...rawPlans.map((p) => p.computeCost + p.dataCost));

  const eligibleCloudPlans = rawPlans.filter((p) => eligibleFamilies.has(p.family));
  const bestChoice = eligibleCloudPlans.reduce((best, cur) =>
    cur.computeCost + cur.dataCost < best.computeCost + best.dataCost ? cur : best
  );

  const plans: CostPlan[] = rawPlans
    .map((p) => {
      const totalCost = p.computeCost + p.dataCost;
      return {
        ...p,
        totalCost,
        eligible: eligibleFamilies.has(p.family),
        isLowestOverall: totalCost === lowestTotal,
        isRecommended: p.id === bestChoice.id,
        deltaFromLowest: totalCost - lowestTotal,
      };
    })
    .sort((a, b) => a.totalCost - b.totalCost);

  const lowestOverallPlan = plans[0];

  // NIST Deployment Model classification
  let deploymentModel: DeploymentModel;
  let residencyDetail: string;

  if (dataResidencyOnCampus && multiInstitution) {
    deploymentModel = fitsOnPremPeak ? 'Community Cloud' : 'Hybrid Cloud';
    residencyDetail = fitsOnPremPeak
      ? 'Shared across institutions with on-campus data sovereignty.'
      : `Shared & on-campus, but ${peakRps} RPS peak exceeds ${PRICING.onPrem.rawCapacityRps} RPS cap — requires public cloud burst.`;
  } else if (dataResidencyOnCampus) {
    deploymentModel = fitsOnPremPeak ? 'Private Cloud' : 'Hybrid Cloud';
    residencyDetail = fitsOnPremPeak
      ? 'Dedicated on-campus infrastructure satisfies residency rules.'
      : `${peakRps} RPS peak exceeds ${PRICING.onPrem.rawCapacityRps} RPS on-campus cap — pair private base with cloud burst.`;
  } else if (multiInstitution) {
    deploymentModel = 'Community Cloud';
    residencyDetail = 'Infrastructure is jointly shared across partner institutions.';
  } else {
    deploymentModel = 'Public Cloud';
    residencyDetail = 'No residency or cross-institution constraints; maximum elasticity.';
  }

  const serviceModel = bestChoice.family as ServiceModel;

  const factors: DecisionFactor[] = [
    {
      label: 'Service Layer',
      value: serviceModel,
      detail: requiresOsAccess
        ? 'Kernel/OS access restricts eligibility to IaaS.'
        : serviceModel === 'SaaS'
          ? 'Lowest-cost all-inclusive model with zero ops burden.'
          : serviceModel === 'PaaS'
            ? 'Best cost among managed models with automated runtime patching.'
            : `Lowest eligible monthly total at ${PRICING.currency}${(bestChoice.computeCost + bestChoice.dataCost).toLocaleString('en-IN')}.`,
    },
    {
      label: 'Deployment Scope',
      value: deploymentModel,
      detail: residencyDetail,
    },
    {
      label: 'Traffic Profile',
      value: `${peakToAvgRatio}× peak/avg`,
      detail:
        peakToAvgRatio >= 2.2
          ? 'Highly variable load rewards elastic burst capacity over fixed sizing.'
          : 'Relatively steady load rewards higher reserved-instance coverage.',
    },
    {
      label: 'Scale-Up Policy',
      value: warmStandby ? 'Warm Standby (0h)' : `Reactive (${PRICING.scaleDelayHours}h lag)`,
      detail: warmStandby
        ? 'Extra reserved standby unit eliminates reactive provisioning lag.'
        : `Provisioning lags by ${PRICING.scaleDelayHours} hour during sharp upward ramps.`,
    },
  ];

  const simEval = serviceModel === 'PaaS' ? paasEval : bestVm;
  const elasticity = simulateElasticity(simEval, hourlyRps, warmStandby);

  const advisories: string[] = [];
  if (dataResidencyOnCampus && !fitsOnPremPeak) {
    advisories.push(
      `Peak traffic (${peakRps} RPS) exceeds single on-premise hardware capacity (${PRICING.onPrem.rawCapacityRps} RPS). Hybrid burst is advised.`
    );
  } else if (dataResidencyOnCampus && !fitsOnPremTarget) {
    advisories.push(
      `Peak traffic (${peakRps} RPS) breaches the 70% headroom target (${onPremEffCap} RPS) on local hardware.`
    );
  }
  if (elasticity.shortfallHours > 0) {
    advisories.push(
      `${elasticity.shortfallHours} hour(s) show unserved capacity (${elasticity.totalUnservedRpsHrs} RPS-hrs). Toggle Warm Standby to eliminate reactive lag.`
    );
  }
  if (!eligibleFamilies.has(lowestOverallPlan.family)) {
    advisories.push(
      `${lowestOverallPlan.family} (${lowestOverallPlan.title}) is cheaper overall at ${PRICING.currency}${lowestOverallPlan.totalCost.toLocaleString('en-IN')}/mo, but excluded by your current constraints.`
    );
  }

  // Break-even curve across 36 months
  const cloudPlans = plans.filter((p) => p.family === 'IaaS' || p.family === 'PaaS');
  const cloudRef = cloudPlans[0];
  const horizonMonths = PRICING.onPrem.amortizationMonths;

  const curve: BreakEvenPoint[] = [];
  for (let month = 0; month <= horizonMonths; month++) {
    curve.push({
      month,
      cloud: r0(cloudRef.totalCost * month),
      onPrem: r0(PRICING.onPrem.capex + onPremRecurringMonthly * month),
      saas: r0(saasTotal * month),
    });
  }

  const monthlySpread = cloudRef.totalCost - onPremRecurringMonthly;
  const onPremCrossoverMonth =
    monthlySpread > 0 ? r1(PRICING.onPrem.capex / monthlySpread) : null;

  const saasUserThreshold =
    PRICING.saasPerUserMonthly > 0
      ? Math.ceil(cloudRef.totalCost / PRICING.saasPerUserMonthly)
      : null;

  return {
    input,
    generatedAt: new Date().toISOString(),
    currency: PRICING.currency,
    recommendation: {
      serviceModel,
      deploymentModel,
      planTitle: bestChoice.title,
      monthlyTotal: bestChoice.computeCost + bestChoice.dataCost,
      annualEstimate: (bestChoice.computeCost + bestChoice.dataCost) * 12,
      lowestOverall: {
        family: lowestOverallPlan.family,
        title: lowestOverallPlan.title,
        totalCost: lowestOverallPlan.totalCost,
      },
      factors,
      advisories,
    },
    metrics: {
      peakRps,
      avgRps,
      minRps,
      peakToAvgRatio,
      storageCost,
      egressCost,
      dataCost,
    },
    plans,
    elasticity,
    commitmentPlan: {
      tierLabel: bestVm.tier.label,
      reservedUnits: bestVm.commitment.reservedUnits,
      maxOnDemandUnits: bestVm.commitment.maxOnDemandUnits,
      burstUnitHoursPerDay: bestVm.commitment.burstUnitHoursPerDay,
      computeCost: bestVm.commitment.computeCost + standbyVmFee,
      dataCost,
      monthlyTotal: bestVm.commitment.computeCost + standbyVmFee + dataCost,
      savingsVsAutoscale:
        bestVm.autoscaleCompute - bestVm.commitment.computeCost,
      savingsVsFixedPeak:
        bestVm.fixedPeakCompute - (bestVm.commitment.computeCost + standbyVmFee),
      paasCounterpart: {
        reservedUnits: paasEval.commitment.reservedUnits,
        maxOnDemandUnits: paasEval.commitment.maxOnDemandUnits,
        monthlyTotal: paasEval.commitment.computeCost + standbyPaasFee + dataCost,
      },
    },
    breakEven: {
      horizonMonths,
      cloudReferenceLabel: `${cloudRef.family} · ${cloudRef.title}`,
      cloudMonthly: cloudRef.totalCost,
      onPremUpfront: PRICING.onPrem.capex,
      onPremAmortizedMonthly,
      onPremRecurringMonthly,
      onPremAllInMonthly,
      onPremCrossoverMonth,
      onPremSummary:
        onPremCrossoverMonth === null
          ? `Cloud (${PRICING.currency}${cloudRef.totalCost.toLocaleString('en-IN')}/mo) stays below ongoing hardware upkeep (${PRICING.currency}${onPremRecurringMonthly.toLocaleString('en-IN')}/mo), so owned hardware never breaks even.`
          : `Owned hardware recovers its ${PRICING.currency}${PRICING.onPrem.capex.toLocaleString('en-IN')} upfront spend after ${onPremCrossoverMonth} months vs ${cloudRef.family}.`,
      saasUserThreshold,
      saasSummary:
        saasUserThreshold === null
          ? 'Seat-based pricing unavailable.'
          : users < saasUserThreshold
            ? `SaaS costs less below ${saasUserThreshold} seats (current: ${users}).`
            : `At ${users} seats (≥ ${saasUserThreshold}), dedicated cloud compute outperforms SaaS.`,
      reservedBreakEvenUtilPct: r1((1 - PRICING.reservedDiscount) * 100),
      curve,
    },
  };
}
