/**
 * CloudWise — Core Cost, Recommendation, Elasticity & Optimizer Engine
 * Pure deterministic functions driven solely by cloudwise.config.js.
 */

import {
  SYSTEM_PARAMETERS,
  ABES_RATE_CARD,
} from "../config/cloudwise.config.js";

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/**
 * Validate and normalize workload input.
 */
export function normalizeWorkload(input = {}) {
  const users = Math.max(1, Math.floor(Number(input.users) || 1));
  const storageGb = Math.max(0, Number(input.storageGb) || 0);
  const dataOutGb = Math.max(0, Number(input.dataOutGb) || 0);
  const osControlNeeded = Boolean(input.osControlNeeded);
  const dataOnCampus = Boolean(input.dataOnCampus);

  const rawCurve = Array.isArray(input.trafficCurve) ? input.trafficCurve : [];
  if (rawCurve.length !== SYSTEM_PARAMETERS.hoursInDay) {
    throw new Error(
      `trafficCurve must contain exactly ${SYSTEM_PARAMETERS.hoursInDay} hourly req/s values.`
    );
  }

  const trafficCurve = rawCurve.map((v, idx) => {
    const num = Number(v);
    if (!Number.isFinite(num) || num < 0) {
      throw new Error(`Invalid traffic value at hour ${idx}: must be a non-negative number.`);
    }
    return num;
  });

  return {
    name: String(input.name || "Untitled Scenario").trim().slice(0, 80) || "Untitled Scenario",
    users,
    storageGb,
    dataOutGb,
    osControlNeeded,
    dataOnCampus,
    trafficCurve,
  };
}

/**
 * Page 1 formula:
 * instancesNeeded(hour) = max(minInstances, ceil(rps / (capacity * targetUtilisation)))
 */
export function calcInstancesNeeded(rps, capacityRps) {
  const effectiveCap = capacityRps * SYSTEM_PARAMETERS.targetUtilisation;
  if (effectiveCap <= 0) return SYSTEM_PARAMETERS.minInstances;
  const raw = Math.ceil(rps / effectiveCap);
  return Math.max(SYSTEM_PARAMETERS.minInstances, raw);
}

/**
 * Simulate 24-hour elastic scaling with scale-up delay (1 hour default).
 *
 * At hour 0, we start warm with the instances needed at hour 0.
 * For hour h >= 1:
 *   If target[h] > running[h-1]: scale-up is triggered now, but due to scaleUpDelayHours,
 *   new instances only come online starting at hour h + scaleUpDelayHours.
 *   If running[h] < target[h]: SLA breach occurs during hour h!
 *   Scale-down happens immediately at the end of the hour when demand drops.
 */
export function simulateElasticity(trafficCurve, capacityRps, hourlyPrice) {
  const { hoursInDay, daysInMonth, scaleUpDelayHours, targetUtilisation } = SYSTEM_PARAMETERS;
  const effectiveCapPerInstance = capacityRps * targetUtilisation;

  const targetInstances = trafficCurve.map((rps) => calcInstancesNeeded(rps, capacityRps));
  const peakInstances = Math.max(...targetInstances);

  // Track scheduled additions arriving at each hour
  const arrivals = new Array(hoursInDay).fill(0);
  const runningInstances = new Array(hoursInDay).fill(0);

  let currentRunning = targetInstances[0];
  let pendingAdd = 0; // instances already requested and booting

  const hourly = [];
  const slaBreaches = [];

  for (let h = 0; h < hoursInDay; h++) {
    if (h > 0) {
      // Apply instances that finished booting
      if (arrivals[h] > 0) {
        currentRunning += arrivals[h];
        pendingAdd = Math.max(0, pendingAdd - arrivals[h]);
      }

      const needed = targetInstances[h];
      if (needed > currentRunning) {
        const deficit = needed - (currentRunning + pendingAdd);
        if (deficit > 0) {
          const arrivalHour = h + scaleUpDelayHours;
          if (arrivalHour < hoursInDay) {
            arrivals[arrivalHour] += deficit;
          }
          pendingAdd += deficit;
        }
      } else if (needed < currentRunning) {
        // Scale down gracefully when demand drops below current running
        currentRunning = needed;
        // Cancel any pending boot if no longer needed (keep simple: drop excess pending)
        pendingAdd = 0;
        for (let f = h + 1; f < hoursInDay; f++) arrivals[f] = 0;
      }
    }

    runningInstances[h] = currentRunning;
    const demandRps = trafficCurve[h];
    const safeCapacityRps = round2(currentRunning * effectiveCapPerInstance);
    const needed = targetInstances[h];
    const isBreach = currentRunning < needed;

    if (isBreach) {
      slaBreaches.push({
        hour: h,
        demandRps,
        neededInstances: needed,
        runningInstances: currentRunning,
        safeCapacityRps,
        shortfallInstances: needed - currentRunning,
        shortfallRps: round2(demandRps - safeCapacityRps),
        reason: `Scale-up delay (${scaleUpDelayHours}h): requested ${needed - currentRunning} extra instance(s), serving next hour.`,
      });
    }

    hourly.push({
      hour: h,
      label: `${String(h).padStart(2, "0")}:00`,
      rps: demandRps,
      neededInstances: needed,
      runningInstances: currentRunning,
      fixedPeakInstances: peakInstances,
      safeCapacityRps,
      slaBreach: isBreach,
    });
  }

  const dailyElasticInstanceHours = targetInstances.reduce((sum, x) => sum + x, 0);
  const dailyFixedInstanceHours = peakInstances * hoursInDay;

  const monthlyElasticInstanceHours = dailyElasticInstanceHours * daysInMonth;
  const monthlyFixedInstanceHours = dailyFixedInstanceHours * daysInMonth;

  const monthlyElasticComputeCost = round2(monthlyElasticInstanceHours * hourlyPrice);
  const monthlyFixedComputeCost = round2(monthlyFixedInstanceHours * hourlyPrice);
  const moneySavedByScaling = round2(monthlyFixedComputeCost - monthlyElasticComputeCost);

  const overProvisioningWastePct =
    dailyFixedInstanceHours > 0
      ? round2(((dailyFixedInstanceHours - dailyElasticInstanceHours) / dailyFixedInstanceHours) * 100)
      : 0;

  return {
    peakInstances,
    avgNeededInstances: round2(dailyElasticInstanceHours / hoursInDay),
    minNeededInstances: Math.min(...targetInstances),
    dailyElasticInstanceHours,
    dailyFixedInstanceHours,
    monthlyElasticInstanceHours,
    monthlyFixedInstanceHours,
    monthlyElasticComputeCost,
    monthlyFixedComputeCost,
    moneySavedByScaling,
    savingsPct: overProvisioningWastePct,
    overProvisioningWastePct,
    slaBreachCount: slaBreaches.length,
    slaBreaches,
    hourly,
  };
}

/**
 * Bonus feature: Mixed Plan Optimizer
 * Finds the cheapest combination of Reserved instances (base load, 40% off * 720h)
 * + On-Demand instances (peaks) across Small, Medium, and Large VMs.
 */
export function optimizeMixedPlan(trafficCurve, storageCost, transferCost) {
  const { daysInMonth, hoursInMonth } = SYSTEM_PARAMETERS;
  const discountFactor = 1 - ABES_RATE_CARD.reservedDiscount;

  let best = null;
  const allOptions = [];

  for (const vm of Object.values(ABES_RATE_CARD.iaasVms)) {
    const neededCurve = trafficCurve.map((rps) => calcInstancesNeeded(rps, vm.capacityRps));
    const maxNeeded = Math.max(...neededCurve);
    const minNeeded = Math.min(...neededCurve);

    let bestForVm = null;
    for (let r = 0; r <= maxNeeded; r++) {
      const reservedCompute = r * vm.hourlyPrice * discountFactor * hoursInMonth;
      const dailyOnDemandHours = neededCurve.reduce((sum, n) => sum + Math.max(0, n - r), 0);
      const onDemandCompute = dailyOnDemandHours * daysInMonth * vm.hourlyPrice;
      const computeTotal = round2(reservedCompute + onDemandCompute);
      const monthlyTotal = round2(computeTotal + storageCost + transferCost);

      if (!bestForVm || computeTotal < bestForVm.compute) {
        bestForVm = {
          vmTier: vm.id,
          vmLabel: vm.label,
          reservedInstances: r,
          peakInstances: maxNeeded,
          minInstances: minNeeded,
          reservedCompute: round2(reservedCompute),
          onDemandCompute: round2(onDemandCompute),
          compute: computeTotal,
          storage: storageCost,
          transfer: transferCost,
          total: monthlyTotal,
        };
      }
    }

    allOptions.push(bestForVm);
    if (!best || bestForVm.compute < best.compute) {
      best = bestForVm;
    }
  }

  // Compare against pure On-Demand (elastic) and pure Reserved (peak) for the winning VM tier
  const winVm = ABES_RATE_CARD.iaasVms[best.vmTier];
  const winSim = simulateElasticity(trafficCurve, winVm.capacityRps, winVm.hourlyPrice);
  const pureOnDemandCompute = winSim.monthlyElasticComputeCost;
  const pureReservedCompute = round2(
    winSim.peakInstances * winVm.hourlyPrice * discountFactor * hoursInMonth
  );

  return {
    ...best,
    savingsVsOnDemand: round2(pureOnDemandCompute - best.compute),
    savingsVsReserved: round2(pureReservedCompute - best.compute),
    byVmTier: allOptions,
  };
}

/**
 * Compute full monthly cost breakdown for a normalized workload.
 */
export function calculateEstimate(rawInput) {
  const workload = normalizeWorkload(rawInput);
  const { hoursInMonth, breakEvenHorizonMonths } = SYSTEM_PARAMETERS;

  const storageCost = round2(workload.storageGb * ABES_RATE_CARD.storagePerGbMonth);
  const transferCost = round2(workload.dataOutGb * ABES_RATE_CARD.dataTransferOutPerGb);

  const peakRps = Math.max(...workload.trafficCurve);
  const avgRps = round2(
    workload.trafficCurve.reduce((a, b) => a + b, 0) / workload.trafficCurve.length
  );
  const peakToAvgRatio = avgRps > 0 ? round2(peakRps / avgRps) : 1;

  // Evaluate all 3 IaaS VM tiers
  const iaasTiers = Object.values(ABES_RATE_CARD.iaasVms).map((vm) => {
    const sim = simulateElasticity(workload.trafficCurve, vm.capacityRps, vm.hourlyPrice);
    const reservedCompute = round2(
      sim.peakInstances * vm.hourlyPrice * (1 - ABES_RATE_CARD.reservedDiscount) * hoursInMonth
    );
    return {
      id: vm.id,
      label: vm.label,
      specs: vm.specs,
      hourlyPrice: vm.hourlyPrice,
      capacityRps: vm.capacityRps,
      peakInstances: sim.peakInstances,
      onDemand: {
        compute: sim.monthlyElasticComputeCost,
        storage: storageCost,
        transfer: transferCost,
        total: round2(sim.monthlyElasticComputeCost + storageCost + transferCost),
      },
      reserved: {
        compute: reservedCompute,
        storage: storageCost,
        transfer: transferCost,
        total: round2(reservedCompute + storageCost + transferCost),
      },
      simulation: sim,
    };
  });

  // Pick cheapest on-demand IaaS tier as default representative
  const bestIaasOnDemandTier = iaasTiers.reduce((a, b) =>
    a.onDemand.total <= b.onDemand.total ? a : b
  );
  const bestIaasReservedTier = iaasTiers.reduce((a, b) =>
    a.reserved.total <= b.reserved.total ? a : b
  );

  // PaaS
  const paasSim = simulateElasticity(
    workload.trafficCurve,
    ABES_RATE_CARD.paas.capacityRps,
    ABES_RATE_CARD.paas.hourlyPrice
  );
  const paasBreakdown = {
    label: ABES_RATE_CARD.paas.label,
    detail: `${paasSim.peakInstances} peak inst. (₹${ABES_RATE_CARD.paas.hourlyPrice}/hr, ${ABES_RATE_CARD.paas.capacityRps} req/s)`,
    compute: paasSim.monthlyElasticComputeCost,
    storage: storageCost,
    transfer: transferCost,
    total: round2(paasSim.monthlyElasticComputeCost + storageCost + transferCost),
  };

  // SaaS
  const saasCompute = round2(workload.users * ABES_RATE_CARD.saas.monthlyPricePerUser);
  const saasBreakdown = {
    label: ABES_RATE_CARD.saas.label,
    detail: `${workload.users} users × ₹${ABES_RATE_CARD.saas.monthlyPricePerUser}/mo`,
    compute: saasCompute,
    storage: storageCost,
    transfer: transferCost,
    total: round2(saasCompute + storageCost + transferCost),
  };

  // On-Premise (= VM Large capacity 400 req/s)
  const onPremServers = calcInstancesNeeded(peakRps, ABES_RATE_CARD.onPremise.capacityRps);
  const onPremCapexOneTime = onPremServers * ABES_RATE_CARD.onPremise.capexOneTime;
  const onPremAmortizedMonthly = round2(
    onPremCapexOneTime / ABES_RATE_CARD.onPremise.amortizationMonths
  );
  const onPremPowerMonthly = onPremServers * ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeep;
  const onPremComputeMonthly = round2(onPremAmortizedMonthly + onPremPowerMonthly);
  const onPremBreakdown = {
    label: ABES_RATE_CARD.onPremise.label,
    detail: `${onPremServers} server(s) (${onPremServers * 400} req/s peak cap)`,
    serversRequired: onPremServers,
    capexOneTime: onPremCapexOneTime,
    amortizedHardwareMonthly: onPremAmortizedMonthly,
    powerAndUpkeepMonthly: onPremPowerMonthly,
    compute: onPremComputeMonthly,
    storage: storageCost,
    transfer: transferCost,
    total: round2(onPremComputeMonthly + storageCost + transferCost),
  };

  const monthlyComparison = [
    {
      key: "iaasOnDemand",
      label: `IaaS On-Demand (${bestIaasOnDemandTier.label.replace("IaaS VM ", "")})`,
      detail: `${bestIaasOnDemandTier.peakInstances} peak VM(s), elastic billing`,
      compute: bestIaasOnDemandTier.onDemand.compute,
      storage: storageCost,
      transfer: transferCost,
      total: bestIaasOnDemandTier.onDemand.total,
    },
    {
      key: "iaasReserved",
      label: `IaaS Reserved (${bestIaasReservedTier.label.replace("IaaS VM ", "")})`,
      detail: `${bestIaasReservedTier.peakInstances} VM(s), 40% off × 720h`,
      compute: bestIaasReservedTier.reserved.compute,
      storage: storageCost,
      transfer: transferCost,
      total: bestIaasReservedTier.reserved.total,
    },
    { key: "paas", ...paasBreakdown },
    { key: "saas", ...saasBreakdown },
    { key: "onPremise", ...onPremBreakdown },
  ];

  // Mixed Plan Optimizer (Bonus)
  const mixedPlan = optimizeMixedPlan(workload.trafficCurve, storageCost, transferCost);

  // Recommendation Engine (matches DECISION_RULES transparently)
  let serviceModel;
  let serviceRuleId;
  let serviceReason;

  const cheapestCloud = Math.min(
    bestIaasOnDemandTier.onDemand.total,
    bestIaasReservedTier.reserved.total,
    paasBreakdown.total
  );

  if (workload.osControlNeeded) {
    serviceModel = "IaaS";
    serviceRuleId = "S1";
    serviceReason =
      "You requested OS-level control, which requires full virtual machine access (custom OS packages, kernel tuning, or firewall rules) available only in IaaS.";
  } else if (peakToAvgRatio <= 2.0 && saasBreakdown.total <= cheapestCloud) {
    serviceModel = "SaaS";
    serviceRuleId = "S2";
    serviceReason = `With low traffic variance (${peakToAvgRatio}x peak/avg) and ${workload.users} users, SaaS (₹${saasBreakdown.total.toLocaleString("en-IN")}/mo) is cheaper than managing cloud compute while eliminating ops overhead.`;
  } else {
    serviceModel = "PaaS";
    serviceRuleId = "S3";
    serviceReason = `No OS-level control is required and traffic shifts ${peakToAvgRatio}x from average (${avgRps} req/s) to peak (${peakRps} req/s). PaaS auto-scales one instance at a time with zero server patching.`;
  }

  let deploymentModel;
  let deploymentRuleId;
  let deploymentReason;

  if (workload.dataOnCampus && peakToAvgRatio <= 2.5) {
    deploymentModel = "Private";
    deploymentRuleId = "D1";
    deploymentReason = `Data must stay on campus and traffic is relatively predictable (${peakToAvgRatio}x peak/avg), favoring a dedicated Private cloud deployment.`;
  } else if (workload.dataOnCampus && peakToAvgRatio > 2.5) {
    deploymentModel = "Hybrid";
    deploymentRuleId = "D2";
    deploymentReason = `Data must stay on campus for compliance, but traffic spikes ${peakToAvgRatio}x above average—keep sensitive data private and burst stateless app traffic to public cloud.`;
  } else if (workload.users >= 150 && peakToAvgRatio <= 3.0) {
    deploymentModel = "Community";
    deploymentRuleId = "D3";
    deploymentReason = `With ${workload.users} users and no strict on-campus residency lock, a Community cloud shared across academic departments balances cost and governance.`;
  } else {
    deploymentModel = "Public";
    deploymentRuleId = "D4";
    deploymentReason =
      "No on-campus data restriction applies. Public cloud delivers instant elasticity, pay-as-you-go billing, and zero upfront hardware CAPEX.";
  }

  // Break-even Chart (Bonus): cumulative cash outlay (on-prem upfront CAPEX + monthly upkeep/storage/transfer)
  // vs best cloud option (Mixed Plan / On-Demand / PaaS)
  const cloudBaselineMonthly = Math.min(
    bestIaasOnDemandTier.onDemand.total,
    bestIaasReservedTier.reserved.total,
    paasBreakdown.total,
    mixedPlan.total
  );
  const onPremOngoingMonthly = round2(onPremPowerMonthly + storageCost + transferCost);
  let breakEvenMonth = null;
  const breakEvenSeries = [];

  for (let m = 1; m <= breakEvenHorizonMonths; m++) {
    const cloudCumulative = round2(cloudBaselineMonthly * m);
    const onPremCumulative = round2(onPremCapexOneTime + onPremOngoingMonthly * m);
    if (breakEvenMonth === null && onPremCumulative <= cloudCumulative) {
      breakEvenMonth = m;
    }
    breakEvenSeries.push({
      month: m,
      label: `M${m}`,
      cloudCumulative,
      onPremCumulative,
    });
  }

  // Elasticity Simulator (default shown for the winning On-Demand IaaS tier, plus PaaS available)
  const elasticity = {
    activeTier: bestIaasOnDemandTier.label,
    capacityRps: bestIaasOnDemandTier.capacityRps,
    hourlyPrice: bestIaasOnDemandTier.hourlyPrice,
    ...bestIaasOnDemandTier.simulation,
    paasSimulation: paasSim,
  };

  return {
    workload,
    summary: {
      peakRps,
      avgRps,
      peakToAvgRatio,
      storageCost,
      transferCost,
      cheapestOption: monthlyComparison.reduce((a, b) => (a.total <= b.total ? a : b)).label,
    },
    recommendation: {
      serviceModel,
      serviceRuleId,
      serviceReason,
      deploymentModel,
      deploymentRuleId,
      deploymentReason,
    },
    monthlyComparison,
    iaasTiers,
    elasticity,
    mixedPlan,
    breakEven: {
      horizonMonths: breakEvenHorizonMonths,
      breakEvenMonth,
      cloudBaselineMonthly,
      onPremCapexOneTime,
      onPremOngoingMonthly,
      message: breakEvenMonth
        ? `On-premise becomes cheaper than the best cloud plan starting in Month ${breakEvenMonth}.`
        : `On-premise does NOT break even within ${breakEvenHorizonMonths} months (cloud remains cheaper).`,
      series: breakEvenSeries,
    },
  };
}
