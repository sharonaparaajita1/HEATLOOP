import { COOLING_TECH_SPECS, DEFAULT_THRESHOLDS } from '../data/demoData';
import type {
  AlertThresholds,
  ConstraintCheck,
  CoolingTechnology,
  InfrastructureConfig,
  OptimizationResult,
  OptimizationVariableDelta,
  OptimizationWeights,
  ParetoPoint,
  SystemSnapshot,
} from '../types/heatloop';
import { evaluateSystem } from './systemModel';

const ALL_TECHS: CoolingTechnology[] = ['air', 'hybrid', 'direct_liquid', 'immersion'];

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function checkConstraints(snap: SystemSnapshot): ConstraintCheck[] {
  const { config, thermal, heatRecovery, water } = snap;
  return [
    {
      id: 'temp',
      name: 'Safe Operating Temperature',
      value: `${thermal.estimatedPeakJunctionTempC.toFixed(1)} °C`,
      limit: `≤ ${config.maxOperatingTempC.toFixed(1)} °C`,
      passed: thermal.estimatedPeakJunctionTempC <= config.maxOperatingTempC + 0.01,
      margin: `${(config.maxOperatingTempC - thermal.estimatedPeakJunctionTempC).toFixed(1)} °C`,
    },
    {
      id: 'cooling_cap',
      name: 'Cooling Plant Capacity',
      value: `${config.coolingSystemCapacityKW.toFixed(1)} kW`,
      limit: `≥ ${thermal.requiredCoolingCapacityKW.toFixed(1)} kW`,
      passed: config.coolingSystemCapacityKW + 0.05 >= thermal.requiredCoolingCapacityKW,
      margin: `${thermal.coolingMarginKW.toFixed(1)} kW`,
    },
    {
      id: 'heat_cap',
      name: 'Heat Recovery Upper Bound',
      value: `${heatRecovery.recoveredThermalPowerKW.toFixed(1)} kW`,
      limit: `≤ ${heatRecovery.recoverableHeatKW.toFixed(1)} kW`,
      passed: heatRecovery.recoveredThermalPowerKW <= heatRecovery.recoverableHeatKW + 0.05,
      margin: `${(heatRecovery.recoverableHeatKW - heatRecovery.recoveredThermalPowerKW).toFixed(1)} kW`,
    },
    {
      id: 'water_reuse_cap',
      name: 'Water Reuse Treatment Bound',
      value: `${Math.round(water.reusedWaterLPerDay).toLocaleString()} L/d`,
      limit: `≤ ${Math.round(Math.min(water.recycledAvailableLPerDay, config.reuseCapacityLPerDay)).toLocaleString()} L/d`,
      passed:
        water.reusedWaterLPerDay <=
        Math.min(water.recycledAvailableLPerDay, config.reuseCapacityLPerDay) + 0.5,
      margin: `${Math.round(Math.min(water.recycledAvailableLPerDay, config.reuseCapacityLPerDay) - water.reusedWaterLPerDay)} L/d`,
    },
    {
      id: 'water_balance',
      name: 'Water Mass Balance Closure',
      value: `${water.massBalanceResidualL.toFixed(3)} L/d`,
      limit: '≤ 0.500 L/d',
      passed: water.massBalanceResidualL <= 0.5,
      margin: `${(0.5 - water.massBalanceResidualL).toFixed(3)} L/d`,
    },
    {
      id: 'freshwater_supply',
      name: 'Freshwater Supply Availability',
      value: `${Math.round(water.netFreshwaterConsumptionLPerDay).toLocaleString()} L/d`,
      limit: `≤ ${Math.round(config.initialFreshwaterSupplyLPerDay).toLocaleString()} L/d`,
      passed: water.netFreshwaterConsumptionLPerDay <= config.initialFreshwaterSupplyLPerDay + 0.5,
      margin: `${Math.round(config.initialFreshwaterSupplyLPerDay - water.netFreshwaterConsumptionLPerDay).toLocaleString()} L/d`,
    },
  ];
}

function normalizedObjective(
  snap: SystemSnapshot,
  base: SystemSnapshot,
  weights: OptimizationWeights
): number {
  const wSum =
    Math.max(0, weights.electricity) +
      Math.max(0, weights.water) +
      Math.max(0, weights.carbon) +
      Math.max(0, weights.cost) +
      Math.max(0, weights.unrecoveredHeat) || 1;

  const wE = Math.max(0, weights.electricity) / wSum;
  const wW = Math.max(0, weights.water) / wSum;
  const wC = Math.max(0, weights.carbon) / wSum;
  const wCost = Math.max(0, weights.cost) / wSum;
  const wH = Math.max(0, weights.unrecoveredHeat) / wSum;

  const eNorm = snap.energy.totalKWhDay / Math.max(1, base.energy.totalKWhDay);
  const wNorm = snap.water.netFreshwaterConsumptionLPerDay / Math.max(1, base.water.netFreshwaterConsumptionLPerDay);
  const cNorm = snap.carbon.netOperationalEmissionsKgDay / Math.max(1, base.carbon.netOperationalEmissionsKgDay);
  const costNorm = snap.energy.totalOpExDayUSD / Math.max(1, base.energy.totalOpExDayUSD);
  const hNorm = snap.heatRecovery.unrecoveredKWhDay / Math.max(1, base.heatRecovery.unrecoveredKWhDay);

  // Small realistic capex preference so cost-heavy weighting avoids over-engineering unnecessarily
  const techCapexPenalty =
    (COOLING_TECH_SPECS[snap.config.coolingTech].capexIndex - 1) * 0.025 * wCost;

  // Hard constraint penalty barrier
  const constraints = checkConstraints(snap);
  let penalty = 0;
  for (const c of constraints) {
    if (!c.passed) penalty += 10;
  }

  return wE * eNorm + wW * wNorm + wC * cNorm + wCost * costNorm + wH * hNorm + techCapexPenalty + penalty;
}

function applyCoolingTechDefaults(
  cfg: InfrastructureConfig,
  tech: CoolingTechnology
): InfrastructureConfig {
  const spec = COOLING_TECH_SPECS[tech];
  return {
    ...cfg,
    coolingTech: tech,
    coolingEfficiencyOverride: null,
    pumpPowerFractionPct: spec.basePumpFractionPct,
    waterConsumptionRateLPerKWh: spec.baseWaterRateLPerKWh,
    outletTempC:
      tech === 'air'
        ? Math.min(cfg.outletTempC, 39)
        : tech === 'hybrid'
          ? clamp(cfg.outletTempC, 38, 45)
          : tech === 'direct_liquid'
            ? clamp(Math.max(cfg.outletTempC, 46), 44, 54)
            : clamp(Math.max(cfg.outletTempC, 49), 47, 58),
  };
}

interface VariableBound {
  key: keyof Pick<
    InfrastructureConfig,
    | 'inletTempC'
    | 'heatRecoveryEfficiencyPct'
    | 'heatExchangerEffectivenessPct'
    | 'waterCirculationRatePct'
    | 'recyclingEfficiencyPct'
    | 'treatmentEfficiencyPct'
    | 'evaporationLossPct'
    | 'leakageLossPct'
    | 'solarContributionKW'
    | 'renewableFractionPct'
  >;
  min: number;
  max: number;
  step: number;
}

function solveForTechAndWeights(
  baseConfig: InfrastructureConfig,
  baseSnap: SystemSnapshot,
  tech: CoolingTechnology,
  weights: OptimizationWeights,
  thresholds: AlertThresholds
): { config: InfrastructureConfig; snap: SystemSnapshot; score: number; iterations: number } {
  let current = applyCoolingTechDefaults(baseConfig, tech);
  let currentSnap = evaluateSystem(current, weights, thresholds);
  let currentScore = normalizedObjective(currentSnap, baseSnap, weights);
  let iterations = 1;

  const maxSafeInlet = Math.max(18, Math.min(26, baseConfig.maxOperatingTempC - 8));
  const bounds: VariableBound[] = [
    { key: 'inletTempC', min: 18, max: maxSafeInlet, step: 1.5 },
    {
      key: 'heatRecoveryEfficiencyPct',
      min: Math.min(baseConfig.heatRecoveryEfficiencyPct, 88),
      max: Math.max(baseConfig.heatRecoveryEfficiencyPct, 88),
      step: 4,
    },
    {
      key: 'heatExchangerEffectivenessPct',
      min: Math.min(baseConfig.heatExchangerEffectivenessPct, 92),
      max: Math.max(baseConfig.heatExchangerEffectivenessPct, 92),
      step: 3,
    },
    {
      key: 'waterCirculationRatePct',
      min: Math.min(baseConfig.waterCirculationRatePct, 96),
      max: Math.max(baseConfig.waterCirculationRatePct, 96),
      step: 3,
    },
    {
      key: 'recyclingEfficiencyPct',
      min: Math.min(baseConfig.recyclingEfficiencyPct, 94),
      max: Math.max(baseConfig.recyclingEfficiencyPct, 94),
      step: 3,
    },
    {
      key: 'treatmentEfficiencyPct',
      min: Math.min(baseConfig.treatmentEfficiencyPct, 97),
      max: Math.max(baseConfig.treatmentEfficiencyPct, 97),
      step: 2,
    },
    {
      key: 'evaporationLossPct',
      min: tech === 'immersion' ? 4 : tech === 'direct_liquid' ? 6 : 9,
      max: Math.max(baseConfig.evaporationLossPct, 12),
      step: 2.5,
    },
    {
      key: 'leakageLossPct',
      min: 1.0,
      max: Math.max(baseConfig.leakageLossPct, 2),
      step: 0.75,
    },
    {
      key: 'solarContributionKW',
      min: Math.max(0, baseConfig.solarContributionKW),
      max: Math.min(180, Math.max(baseConfig.solarContributionKW + 65, 110)),
      step: 15,
    },
    {
      key: 'renewableFractionPct',
      min: Math.max(0, baseConfig.renewableFractionPct),
      max: Math.min(70, Math.max(baseConfig.renewableFractionPct + 26, 50)),
      step: 6,
    },
  ];

  // Coordinate-descent with adaptive step halving (deterministic derivative-free NLP solver)
  for (const scale of [1.0, 0.5]) {
    let improved = true;
    let pass = 0;
    while (improved && pass < 5) {
      improved = false;
      pass += 1;
      for (const b of bounds) {
        const delta = b.step * scale;
        const currVal = current[b.key];
        for (const dir of [-1, 1]) {
          const nextVal = clamp(currVal + dir * delta, b.min, b.max);
          if (Math.abs(nextVal - currVal) < 1e-4) continue;

          const trialCfg: InfrastructureConfig = {
            ...current,
            [b.key]: Number(nextVal.toFixed(2)),
          };
          const trialSnap = evaluateSystem(trialCfg, weights, thresholds);
          const trialScore = normalizedObjective(trialSnap, baseSnap, weights);
          iterations += 1;

          if (trialScore + 1e-5 < currentScore) {
            current = trialCfg;
            currentSnap = trialSnap;
            currentScore = trialScore;
            improved = true;
          }
        }
      }
    }
  }

  return { config: current, snap: currentSnap, score: currentScore, iterations };
}

function dominates(a: ParetoPoint, b: ParetoPoint): boolean {
  const noWorse =
    a.totalKWhDay <= b.totalKWhDay + 0.5 &&
    a.freshwaterLDay <= b.freshwaterLDay + 1 &&
    a.netCarbonKgDay <= b.netCarbonKgDay + 0.5 &&
    a.opExDayUSD <= b.opExDayUSD + 0.2;
  const strictlyBetter =
    a.totalKWhDay < b.totalKWhDay - 0.5 ||
    a.freshwaterLDay < b.freshwaterLDay - 1 ||
    a.netCarbonKgDay < b.netCarbonKgDay - 0.5 ||
    a.opExDayUSD < b.opExDayUSD - 0.2;
  return noWorse && strictlyBetter;
}

export function runWholeSystemOptimization(
  baselineConfig: InfrastructureConfig,
  weights: OptimizationWeights,
  thresholds: AlertThresholds = DEFAULT_THRESHOLDS
): OptimizationResult {
  const t0 = performance.now();
  const baselineSnapshot = evaluateSystem(baselineConfig, weights, thresholds);
  let totalIterations = 0;

  // 1. Evaluate all 4 cooling technologies under the user's objective weights
  let best = solveForTechAndWeights(
    baselineConfig,
    baselineSnapshot,
    baselineConfig.coolingTech,
    weights,
    thresholds
  );
  totalIterations += best.iterations;

  for (const tech of ALL_TECHS) {
    if (tech === baselineConfig.coolingTech) continue;
    const candidate = solveForTechAndWeights(
      baselineConfig,
      baselineSnapshot,
      tech,
      weights,
      thresholds
    );
    totalIterations += candidate.iterations;
    if (candidate.score < best.score) {
      best = candidate;
    }
  }

  // 2. Construct deterministic Pareto frontier across diverse priority profiles
  const paretoWeights: Array<{ label: string; w: OptimizationWeights }> = [
    { label: 'Balanced Sustainability', w: { electricity: 0.25, water: 0.2, carbon: 0.25, cost: 0.15, unrecoveredHeat: 0.15 } },
    { label: 'Min Electricity', w: { electricity: 0.7, water: 0.05, carbon: 0.1, cost: 0.1, unrecoveredHeat: 0.05 } },
    { label: 'Min Freshwater', w: { electricity: 0.05, water: 0.75, carbon: 0.05, cost: 0.05, unrecoveredHeat: 0.1 } },
    { label: 'Min Carbon', w: { electricity: 0.1, water: 0.05, carbon: 0.7, cost: 0.05, unrecoveredHeat: 0.1 } },
    { label: 'Min OpEx', w: { electricity: 0.1, water: 0.05, carbon: 0.05, cost: 0.75, unrecoveredHeat: 0.05 } },
    { label: 'Max Heat Recovery', w: { electricity: 0.1, water: 0.05, carbon: 0.1, cost: 0.05, unrecoveredHeat: 0.7 } },
  ];

  const rawPareto: ParetoPoint[] = [
    {
      id: 'baseline',
      label: 'Baseline (Current)',
      coolingTech: baselineConfig.coolingTech,
      totalKWhDay: Number(baselineSnapshot.energy.totalKWhDay.toFixed(1)),
      freshwaterLDay: Number(baselineSnapshot.water.netFreshwaterConsumptionLPerDay.toFixed(0)),
      netCarbonKgDay: Number(baselineSnapshot.carbon.netOperationalEmissionsKgDay.toFixed(1)),
      opExDayUSD: Number(baselineSnapshot.energy.totalOpExDayUSD.toFixed(2)),
      heatReusedPct: Number(baselineSnapshot.heatRecovery.usefulReusePct.toFixed(1)),
      waterReusePct: Number(baselineSnapshot.water.waterReusePct.toFixed(1)),
      isFeasible: checkConstraints(baselineSnapshot).every((c) => c.passed),
      isParetoOptimal: false,
      isSelected: false,
    },
  ];

  for (const tech of ALL_TECHS) {
    const snap = evaluateSystem(applyCoolingTechDefaults(baselineConfig, tech), weights, thresholds);
    rawPareto.push({
      id: `tech-${tech}`,
      label: `${COOLING_TECH_SPECS[tech].shortLabel} (Retrofit)`,
      coolingTech: tech,
      totalKWhDay: Number(snap.energy.totalKWhDay.toFixed(1)),
      freshwaterLDay: Number(snap.water.netFreshwaterConsumptionLPerDay.toFixed(0)),
      netCarbonKgDay: Number(snap.carbon.netOperationalEmissionsKgDay.toFixed(1)),
      opExDayUSD: Number(snap.energy.totalOpExDayUSD.toFixed(2)),
      heatReusedPct: Number(snap.heatRecovery.usefulReusePct.toFixed(1)),
      waterReusePct: Number(snap.water.waterReusePct.toFixed(1)),
      isFeasible: checkConstraints(snap).every((c) => c.passed),
      isParetoOptimal: false,
      isSelected: false,
    });
  }

  for (const pw of paretoWeights) {
    const bestForW = ALL_TECHS.map((t) =>
      solveForTechAndWeights(baselineConfig, baselineSnapshot, t, pw.w, thresholds)
    ).sort((a, b) => a.score - b.score)[0];
    rawPareto.push({
      id: `pw-${pw.label.toLowerCase().replace(/\s+/g, '-')}`,
      label: pw.label,
      coolingTech: bestForW.config.coolingTech,
      totalKWhDay: Number(bestForW.snap.energy.totalKWhDay.toFixed(1)),
      freshwaterLDay: Number(bestForW.snap.water.netFreshwaterConsumptionLPerDay.toFixed(0)),
      netCarbonKgDay: Number(bestForW.snap.carbon.netOperationalEmissionsKgDay.toFixed(1)),
      opExDayUSD: Number(bestForW.snap.energy.totalOpExDayUSD.toFixed(2)),
      heatReusedPct: Number(bestForW.snap.heatRecovery.usefulReusePct.toFixed(1)),
      waterReusePct: Number(bestForW.snap.water.waterReusePct.toFixed(1)),
      isFeasible: checkConstraints(bestForW.snap).every((c) => c.passed),
      isParetoOptimal: false,
      isSelected: false,
    });
  }

  const selectedPoint: ParetoPoint = {
    id: 'selected-opt',
    label: 'Selected Optimal',
    coolingTech: best.config.coolingTech,
    totalKWhDay: Number(best.snap.energy.totalKWhDay.toFixed(1)),
    freshwaterLDay: Number(best.snap.water.netFreshwaterConsumptionLPerDay.toFixed(0)),
    netCarbonKgDay: Number(best.snap.carbon.netOperationalEmissionsKgDay.toFixed(1)),
    opExDayUSD: Number(best.snap.energy.totalOpExDayUSD.toFixed(2)),
    heatReusedPct: Number(best.snap.heatRecovery.usefulReusePct.toFixed(1)),
    waterReusePct: Number(best.snap.water.waterReusePct.toFixed(1)),
    isFeasible: checkConstraints(best.snap).every((c) => c.passed),
    isParetoOptimal: false,
    isSelected: true,
  };
  rawPareto.push(selectedPoint);

  // Mark non-dominated feasible Pareto optimal points
  const feasiblePts = rawPareto.filter((p) => p.isFeasible);
  for (const p of feasiblePts) {
    const isDominated = feasiblePts.some((q) => q.id !== p.id && dominates(q, p));
    p.isParetoOptimal = !isDominated;
  }

  const constraints = checkConstraints(best.snap);
  const failed = constraints.filter((c) => !c.passed);
  const status: 'optimal' | 'feasible' | 'infeasible' =
    failed.length > 0
      ? 'infeasible'
      : best.score < normalizedObjective(baselineSnapshot, baselineSnapshot, weights) - 0.005
        ? 'optimal'
        : 'feasible';

  const limitingConstraints = failed.map((c) => `${c.name}: ${c.value} (required ${c.limit})`);

  const deltas: OptimizationVariableDelta[] = [];
  const pushDelta = (variable: string, b: string, o: string, note: string) => {
    if (b !== o) {
      deltas.push({ variable, baselineValue: b, optimizedValue: o, changeNote: note });
    }
  };

  pushDelta(
    'Cooling Technology',
    COOLING_TECH_SPECS[baselineConfig.coolingTech].label,
    COOLING_TECH_SPECS[best.config.coolingTech].label,
    'Selected lowest weighted cooling penalty while meeting thermal compliance.'
  );
  pushDelta(
    'Server Inlet Temp',
    `${baselineConfig.inletTempC.toFixed(1)} °C`,
    `${best.config.inletTempC.toFixed(1)} °C`,
    'Adjusted inside safe ASHRAE thermal envelope.'
  );
  pushDelta(
    'Heat Recovery Efficiency',
    `${baselineConfig.heatRecoveryEfficiencyPct.toFixed(1)}%`,
    `${best.config.heatRecoveryEfficiencyPct.toFixed(1)}%`,
    'Higher rack/CDU thermal capture cuts unrecovered waste heat.'
  );
  pushDelta(
    'HEX Effectiveness',
    `${baselineConfig.heatExchangerEffectivenessPct.toFixed(1)}%`,
    `${best.config.heatExchangerEffectivenessPct.toFixed(1)}%`,
    'Improved plate exchanger lowers transfer losses.'
  );
  pushDelta(
    'Water Circulation Rate',
    `${baselineConfig.waterCirculationRatePct.toFixed(1)}%`,
    `${best.config.waterCirculationRatePct.toFixed(1)}%`,
    'More return water routed through closed-loop treatment.'
  );
  pushDelta(
    'Recycling / Treatment Eff.',
    `${baselineConfig.recyclingEfficiencyPct.toFixed(0)}% / ${baselineConfig.treatmentEfficiencyPct.toFixed(0)}%`,
    `${best.config.recyclingEfficiencyPct.toFixed(0)}% / ${best.config.treatmentEfficiencyPct.toFixed(0)}%`,
    'Higher reclamation directly displaces raw freshwater top-up.'
  );
  pushDelta(
    'Evaporation / Leakage Loss',
    `${baselineConfig.evaporationLossPct.toFixed(1)}% / ${baselineConfig.leakageLossPct.toFixed(1)}%`,
    `${best.config.evaporationLossPct.toFixed(1)}% / ${best.config.leakageLossPct.toFixed(1)}%`,
    'Closed-loop containment reduces daily make-up water demand.'
  );
  pushDelta(
    'On-Site Solar Power',
    `${baselineConfig.solarContributionKW.toFixed(0)} kW`,
    `${best.config.solarContributionKW.toFixed(0)} kW`,
    'Offsets peak daytime grid electricity and Scope 2 emissions.'
  );
  pushDelta(
    'Renewable Grid PPA Share',
    `${baselineConfig.renewableFractionPct.toFixed(0)}%`,
    `${best.config.renewableFractionPct.toFixed(0)}%`,
    'Lowers residual grid carbon intensity without double counting.'
  );

  const eSav = baselineSnapshot.energy.totalKWhDay - best.snap.energy.totalKWhDay;
  const wSav = baselineSnapshot.water.netFreshwaterConsumptionLPerDay - best.snap.water.netFreshwaterConsumptionLPerDay;
  const cSav = baselineSnapshot.carbon.netOperationalEmissionsKgDay - best.snap.carbon.netOperationalEmissionsKgDay;
  const costSav = baselineSnapshot.energy.totalOpExDayUSD - best.snap.energy.totalOpExDayUSD;

  const summary =
    status === 'infeasible'
      ? `No strictly feasible configuration satisfies all constraints. Limiting constraint(s): ${limitingConstraints.join('; ')}. Adjust plant capacity, freshwater supply, or temperature limits.`
      : status === 'optimal'
        ? `Deterministic constrained optimization converged in ${totalIterations} evaluations. Recommended shift to ${COOLING_TECH_SPECS[best.config.coolingTech].label} achieves ${((eSav / Math.max(1, baselineSnapshot.energy.totalKWhDay)) * 100).toFixed(1)}% electricity change, ${((wSav / Math.max(1, baselineSnapshot.water.netFreshwaterConsumptionLPerDay)) * 100).toFixed(1)}% freshwater reduction, and ${((cSav / Math.max(1, baselineSnapshot.carbon.netOperationalEmissionsKgDay)) * 100).toFixed(1)}% net carbon reduction while satisfying all 6 hard constraints.`
        : 'Current baseline is already at or near the local constrained optimum for the chosen priority weights.';

  return {
    status,
    method: 'Discrete Cooling Sweep + Bounded Adaptive Coordinate Descent (Multi-Objective Penalty Barrier)',
    iterations: totalIterations,
    executionMs: Number((performance.now() - t0).toFixed(1)),
    summary,
    limitingConstraints,
    weights,
    baselineConfig,
    optimizedConfig: best.config,
    baselineSnapshot,
    optimizedSnapshot: best.snap,
    deltas,
    constraints,
    savings: {
      electricityKWhDay: Number(eSav.toFixed(1)),
      electricityPct: Number(((eSav / Math.max(1, baselineSnapshot.energy.totalKWhDay)) * 100).toFixed(1)),
      freshwaterLDay: Number(wSav.toFixed(0)),
      freshwaterPct: Number(((wSav / Math.max(1, baselineSnapshot.water.netFreshwaterConsumptionLPerDay)) * 100).toFixed(1)),
      carbonKgDay: Number(cSav.toFixed(1)),
      carbonPct: Number(((cSav / Math.max(1, baselineSnapshot.carbon.netOperationalEmissionsKgDay)) * 100).toFixed(1)),
      opExUSD: Number(costSav.toFixed(2)),
      opExPct: Number(((costSav / Math.max(1, baselineSnapshot.energy.totalOpExDayUSD)) * 100).toFixed(1)),
      heatRecoveryPctDelta: Number(
        (best.snap.heatRecovery.usefulReusePct - baselineSnapshot.heatRecovery.usefulReusePct).toFixed(1)
      ),
      waterReusePctDelta: Number(
        (best.snap.water.waterReusePct - baselineSnapshot.water.waterReusePct).toFixed(1)
      ),
    },
    paretoPoints: rawPareto,
  };
}
