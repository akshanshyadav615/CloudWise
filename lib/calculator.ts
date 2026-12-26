import { RATE_CARD, SYSTEM_PARAMETERS, VmSizeConfig } from "./config";

export type VmSizeId = "small" | "medium" | "large";

export interface WorkloadInput {
  name?: string;
  users: number;
  trafficCurve: number[]; // exactly 24 non-negative numbers (req/s)
  storageGb: number;
  dataOutGb: number;
  osControlNeeded: boolean;
  dataOnCampus: boolean;
  vmSize?: VmSizeId; // defaults to "medium"
}

export interface CostBreakdownItem {
  model: string;
  key: "iaas_on_demand" | "iaas_reserved" | "paas" | "saas" | "on_premise";
  compute: number;
  storage: number;
  transfer: number;
  total: number;
  notes: string;
}

export interface HourlyElasticityPoint {
  hour: number;
  label: string;
  rps: number;
  neededInstances: number;
  activeInstances: number; // reflects 1-hour scale-up delay
  peakFixedInstances: number;
  slaBreach: boolean;
  capacityProvided: number;
}

export interface ElasticityResult {
  vmUsed: VmSizeConfig;
  points: HourlyElasticityPoint[];
  peakRps: number;
  peakFixedInstances: number;
  totalInstanceHoursElastic: number;
  totalInstanceHoursFixed: number;
  overProvisioningWastePct: number;
  monthlyElasticComputeCost: number;
  monthlyFixedComputeCost: number;
  monthlyMoneySaved: number;
  slaBreachHours: number[];
}

export interface RecommendationResult {
  serviceModel: "IaaS" | "PaaS" | "SaaS";
  deploymentModel: "Public" | "Private" | "Hybrid" | "Community";
  serviceReason: string;
  deploymentReason: string;
}

export interface MixedPlanResult {
  vmSize: VmSizeConfig;
  baseReservedInstances: number;
  monthlyReservedCompute: number;
  monthlyOnDemandCompute: number;
  monthlyTotalCompute: number;
  monthlyTotalWithStorageTransfer: number;
  savingsVsAllOnDemand: number;
  savingsVsAllReserved: number;
}

export interface BreakEvenPoint {
  month: number;
  onPremCumulative: number;
  cheapestCloudCumulative: number;
  cheapestCloudName: string;
}

export interface EstimateOutput {
  input: Required<WorkloadInput>;
  recommendation: RecommendationResult;
  costComparison: CostBreakdownItem[];
  cheapestOption: CostBreakdownItem;
  elasticity: ElasticityResult;
  mixedPlan: MixedPlanResult;
  breakEven: {
    series: BreakEvenPoint[];
    breakEvenMonth: number | null;
    comparedAgainst: string;
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function instancesNeeded(rps: number, instanceCapacity: number): number {
  const effectiveCapacity = instanceCapacity * SYSTEM_PARAMETERS.targetUtilisation;
  const raw = Math.ceil(Math.max(0, rps) / effectiveCapacity);
  return Math.max(SYSTEM_PARAMETERS.minInstances, raw);
}

export function normalizeWorkload(raw: WorkloadInput): Required<WorkloadInput> {
  const curve = Array.isArray(raw.trafficCurve) ? raw.trafficCurve.slice(0, 24) : [];
  while (curve.length < 24) curve.push(0);
  const sanitizedCurve = curve.map((v) => Math.max(0, Number(v) || 0));

  return {
    name: (raw.name || "Untitled Scenario").trim().slice(0, 100),
    users: Math.max(0, Math.round(Number(raw.users) || 0)),
    trafficCurve: sanitizedCurve,
    storageGb: Math.max(0, Number(raw.storageGb) || 0),
    dataOutGb: Math.max(0, Number(raw.dataOutGb) || 0),
    osControlNeeded: Boolean(raw.osControlNeeded),
    dataOnCampus: Boolean(raw.dataOnCampus),
    vmSize: raw.vmSize && RATE_CARD.iaasVms[raw.vmSize] ? raw.vmSize : "medium",
  };
}

export function recommendModels(input: Required<WorkloadInput>): RecommendationResult {
  const peakRps = Math.max(...input.trafficCurve);
  const avgRps = input.trafficCurve.reduce((a, b) => a + b, 0) / 24;
  const burstRatio = avgRps > 0 ? peakRps / avgRps : 1;

  // Service model rules (transparent and matched on /how-we-decide)
  let serviceModel: "IaaS" | "PaaS" | "SaaS";
  let serviceReason: string;

  if (input.osControlNeeded) {
    serviceModel = "IaaS";
    serviceReason =
      "OS-level / root control is required, which only IaaS virtual machines provide.";
  } else if (input.users > 0 && peakRps <= 80 && input.users * RATE_CARD.saas.pricePerUserPerMonth <= 18000) {
    serviceModel = "SaaS";
    serviceReason = `Low peak traffic (${peakRps} req/s) and ${input.users} users make a turnkey SaaS subscription cheaper and zero-maintenance.`;
  } else {
    serviceModel = "PaaS";
    serviceReason =
      "No OS-level control is needed and the workload scales with web traffic, so PaaS reduces ops overhead while scaling automatically.";
  }

  // Deployment model rules
  let deploymentModel: "Public" | "Private" | "Hybrid" | "Community";
  let deploymentReason: string;

  if (input.dataOnCampus && burstRatio >= 2.2) {
    deploymentModel = "Hybrid";
    deploymentReason = `Data must remain on campus, while traffic is very bursty (peak ${peakRps} vs avg ${round2(avgRps)} req/s). Keep sensitive data on-premise and burst compute to Public Cloud.`;
  } else if (input.dataOnCampus) {
    deploymentModel = "Private";
    deploymentReason =
      "Data must stay on campus with predictable traffic, pointing to a Private Cloud deployment.";
  } else if (input.users >= 500 && input.name.toLowerCase().includes("college")) {
    deploymentModel = "Community";
    deploymentReason =
      "Shared academic/campus workloads with no strict private isolation fit a Community Cloud model.";
  } else {
    deploymentModel = "Public";
    deploymentReason =
      "No on-campus data restriction allows full pay-as-you-go elasticity on the Public Cloud.";
  }

  return { serviceModel, deploymentModel, serviceReason, deploymentReason };
}

export function simulateElasticity(
  trafficCurve: number[],
  vm: VmSizeConfig
): ElasticityResult {
  const needed = trafficCurve.map((rps) => instancesNeeded(rps, vm.capacityReqPerSec));
  const peakRps = Math.max(...trafficCurve);
  const peakFixedInstances = Math.max(...needed);

  const slaBreachHours: number[] = [];
  const points: HourlyElasticityPoint[] = trafficCurve.map((rps, hour) => {
    const need = needed[hour];
    // 1-hour scale-up delay: a newly launched instance serves traffic only from the NEXT hour.
    // Hour 0 starts with hour 0's needed count (or steady state from hour 23).
    // Scale-down is instant; scale-up lags by 1 hour.
    const actualActive = hour === 0 ? need : needed[hour - 1] < need ? needed[hour - 1] : need;
    const slaBreach = hour > 0 && needed[hour] > needed[hour - 1];
    if (slaBreach) slaBreachHours.push(hour);

    return {
      hour,
      label: `${String(hour).padStart(2, "0")}:00`,
      rps,
      neededInstances: need,
      activeInstances: actualActive,
      peakFixedInstances,
      slaBreach,
      capacityProvided: round2(actualActive * vm.capacityReqPerSec * SYSTEM_PARAMETERS.targetUtilisation),
    };
  });

  const dailyElasticHours = needed.reduce((a, b) => a + b, 0);
  const dailyFixedHours = peakFixedInstances * SYSTEM_PARAMETERS.hoursPerDay;

  const totalInstanceHoursElastic = dailyElasticHours * SYSTEM_PARAMETERS.daysPerMonth;
  const totalInstanceHoursFixed = dailyFixedHours * SYSTEM_PARAMETERS.daysPerMonth;

  const wastePct =
    totalInstanceHoursFixed > 0
      ? round2(((totalInstanceHoursFixed - totalInstanceHoursElastic) / totalInstanceHoursFixed) * 100)
      : 0;

  const monthlyElasticComputeCost = round2(totalInstanceHoursElastic * vm.pricePerHour);
  const monthlyFixedComputeCost = round2(totalInstanceHoursFixed * vm.pricePerHour);
  const monthlyMoneySaved = round2(monthlyFixedComputeCost - monthlyElasticComputeCost);

  return {
    vmUsed: vm,
    points,
    peakRps,
    peakFixedInstances,
    totalInstanceHoursElastic,
    totalInstanceHoursFixed,
    overProvisioningWastePct: wastePct,
    monthlyElasticComputeCost,
    monthlyFixedComputeCost,
    monthlyMoneySaved,
    slaBreachHours,
  };
}

export function findCheapestMixedPlan(
  trafficCurve: number[],
  vm: VmSizeConfig,
  storageCost: number,
  transferCost: number,
  allOnDemandCompute: number,
  allReservedCompute: number
): MixedPlanResult {
  const needed = trafficCurve.map((rps) => instancesNeeded(rps, vm.capacityReqPerSec));
  const peakInstances = Math.max(...needed);
  const reservedHourlyRate = vm.pricePerHour * (1 - RATE_CARD.reservedDiscount);

  let best: MixedPlanResult | null = null;

  for (let base = 0; base <= peakInstances; base++) {
    const reservedCompute = base * SYSTEM_PARAMETERS.hoursPerMonth * reservedHourlyRate;
    const dailyOnDemandHours = needed.reduce((sum, n) => sum + Math.max(0, n - base), 0);
    const onDemandCompute = dailyOnDemandHours * SYSTEM_PARAMETERS.daysPerMonth * vm.pricePerHour;
    const totalCompute = reservedCompute + onDemandCompute;

    if (!best || totalCompute < best.monthlyTotalCompute) {
      best = {
        vmSize: vm,
        baseReservedInstances: base,
        monthlyReservedCompute: round2(reservedCompute),
        monthlyOnDemandCompute: round2(onDemandCompute),
        monthlyTotalCompute: round2(totalCompute),
        monthlyTotalWithStorageTransfer: round2(totalCompute + storageCost + transferCost),
        savingsVsAllOnDemand: round2(allOnDemandCompute - totalCompute),
        savingsVsAllReserved: round2(allReservedCompute - totalCompute),
      };
    }
  }

  return best!;
}

export function estimateWorkload(raw: WorkloadInput): EstimateOutput {
  const input = normalizeWorkload(raw);
  const vm = RATE_CARD.iaasVms[input.vmSize];
  const recommendation = recommendModels(input);
  const elasticity = simulateElasticity(input.trafficCurve, vm);

  const storageCost = round2(input.storageGb * RATE_CARD.storagePerGbMonth);
  const transferCost = round2(input.dataOutGb * RATE_CARD.dataTransferOutPerGb);

  // 1. On-demand IaaS (elastic hourly scaling)
  const iaasOnDemandCompute = elasticity.monthlyElasticComputeCost;

  // 2. Reserved IaaS (peak count reserved 24x7 for 720 hours at 40% discount)
  const reservedHourly = vm.pricePerHour * (1 - RATE_CARD.reservedDiscount);
  const iaasReservedCompute = round2(
    elasticity.peakFixedInstances * SYSTEM_PARAMETERS.hoursPerMonth * reservedHourly
  );

  // 3. PaaS (elastic hourly scaling at 150 req/s per instance, ₹6/hr)
  const paasDailyHours = input.trafficCurve.reduce(
    (sum, rps) => sum + instancesNeeded(rps, RATE_CARD.paas.capacityReqPerSec),
    0
  );
  const paasCompute = round2(
    paasDailyHours * SYSTEM_PARAMETERS.daysPerMonth * RATE_CARD.paas.pricePerHour
  );

  // 4. SaaS (₹150/user/month; unlimited traffic; storage & transfer included or shown cleanly as 0 for SaaS note)
  const saasCompute = round2(input.users * RATE_CARD.saas.pricePerUserPerMonth);

  // 5. On-premise (= VM Large, 400 req/s, ₹2,40,000 over 36 months + ₹3,000/month upkeep per server)
  const peakRps = Math.max(...input.trafficCurve);
  const onPremServers = instancesNeeded(peakRps, RATE_CARD.onPremise.capacityReqPerSec);
  const onPremAmortizedPerServer =
    RATE_CARD.onPremise.oneTimeCost / SYSTEM_PARAMETERS.onPremAmortizationMonths;
  const onPremMonthlyCompute = round2(
    onPremServers * (onPremAmortizedPerServer + RATE_CARD.onPremise.monthlyPowerAndUpkeep)
  );

  const costComparison: CostBreakdownItem[] = [
    {
      model: "On-Demand IaaS",
      key: "iaas_on_demand",
      compute: iaasOnDemandCompute,
      storage: storageCost,
      transfer: transferCost,
      total: round2(iaasOnDemandCompute + storageCost + transferCost),
      notes: `${vm.label}, billed only for elastic instance-hours`,
    },
    {
      model: "Reserved IaaS",
      key: "iaas_reserved",
      compute: iaasReservedCompute,
      storage: storageCost,
      transfer: transferCost,
      total: round2(iaasReservedCompute + storageCost + transferCost),
      notes: `${elasticity.peakFixedInstances} × ${vm.label} reserved all 720 hrs (40% off)`,
    },
    {
      model: "PaaS",
      key: "paas",
      compute: paasCompute,
      storage: storageCost,
      transfer: transferCost,
      total: round2(paasCompute + storageCost + transferCost),
      notes: `₹${RATE_CARD.paas.pricePerHour}/hr, ${RATE_CARD.paas.capacityReqPerSec} req/s per instance, elastic scaling`,
    },
    {
      model: "SaaS",
      key: "saas",
      compute: saasCompute,
      storage: 0,
      transfer: 0,
      total: saasCompute,
      notes: `₹${RATE_CARD.saas.pricePerUserPerMonth}/user/mo (${input.users} users); storage & transfer bundled`,
    },
    {
      model: "On-Premise",
      key: "on_premise",
      compute: onPremMonthlyCompute,
      storage: 0,
      transfer: 0,
      total: onPremMonthlyCompute,
      notes: `${onPremServers} server(s): ₹2,40,000 capex ÷ 36 mo + ₹3,000/mo upkeep each`,
    },
  ];

  const cheapestOption = costComparison.reduce((min, cur) => (cur.total < min.total ? cur : min));

  const mixedPlan = findCheapestMixedPlan(
    input.trafficCurve,
    vm,
    storageCost,
    transferCost,
    iaasOnDemandCompute,
    iaasReservedCompute
  );

  // Break-even chart (months 1 to 36): upfront on-prem capex + monthly upkeep vs cheapest cloud model
  const cloudCandidates = costComparison.filter((c) => c.key !== "on_premise");
  const cheapestCloud = cloudCandidates.reduce((min, cur) => (cur.total < min.total ? cur : min));
  const onPremUpfrontTotal = onPremServers * RATE_CARD.onPremise.oneTimeCost;
  const onPremMonthlyOpex = onPremServers * RATE_CARD.onPremise.monthlyPowerAndUpkeep;

  let breakEvenMonth: number | null = null;
  const series: BreakEvenPoint[] = [];
  for (let m = 1; m <= 36; m++) {
    const onPremCum = round2(onPremUpfrontTotal + m * onPremMonthlyOpex);
    const cloudCum = round2(m * cheapestCloud.total);
    if (breakEvenMonth === null && onPremCum <= cloudCum) {
      breakEvenMonth = m;
    }
    series.push({
      month: m,
      onPremCumulative: onPremCum,
      cheapestCloudCumulative: cloudCum,
      cheapestCloudName: cheapestCloud.model,
    });
  }

  return {
    input,
    recommendation,
    costComparison,
    cheapestOption,
    elasticity,
    mixedPlan,
    breakEven: {
      series,
      breakEvenMonth,
      comparedAgainst: cheapestCloud.model,
    },
  };
}
