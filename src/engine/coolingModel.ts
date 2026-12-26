import { COOLING_TECH_SPECS, DEFAULT_WEIGHTS } from '../data/demoData';
import type {
  CoolingResult,
  CoolingTechEvaluation,
  CoolingTechnology,
  InfrastructureConfig,
  OptimizationWeights,
  ThermalResult,
} from '../types/heatloop';

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

const ALL_TECHS: CoolingTechnology[] = ['air', 'hybrid', 'direct_liquid', 'immersion'];

export function evaluateCoolingTech(
  tech: CoolingTechnology,
  config: InfrastructureConfig,
  thermal: ThermalResult
): CoolingTechEvaluation {
  const spec = COOLING_TECH_SPECS[tech];
  const hours = clamp(config.operatingHoursPerDay, 1, 24);

  // Ambient temperature derating above 22 °C
  const ambientDelta = Math.max(0, config.ambientTempC - 22);
  const derivedCOP = clamp(spec.baseCOP * (1 - ambientDelta * spec.ambientPenaltyPerC * 0.35), 1.4, 9.5);
  const cop =
    tech === config.coolingTech && config.coolingEfficiencyOverride !== null
      ? clamp(config.coolingEfficiencyOverride, 1.4, 12)
      : derivedCOP;

  const heatKW = thermal.heatGeneratedKW;
  const coolingElectricityKW = heatKW / cop;

  const pumpFrac =
    tech === config.coolingTech
      ? clamp(config.pumpPowerFractionPct, 0.5, 25) / 100
      : spec.basePumpFractionPct / 100;
  const pumpElectricityKW = thermal.totalITPowerKW * pumpFrac;

  const totalCoolingPowerKW = coolingElectricityKW + pumpElectricityKW;
  const coolingElectricityKWhDay = totalCoolingPowerKW * hours;

  // Water demand scales with heat rejected and ambient evaporative penalty
  const waterRate =
    tech === config.coolingTech
      ? Math.max(0.05, config.waterConsumptionRateLPerKWh)
      : spec.baseWaterRateLPerKWh;
  const ambientWaterMult = 1 + Math.max(0, config.ambientTempC - 26) * 0.022;
  const waterDemandLPerDay = heatKW * hours * waterRate * ambientWaterMult * 0.65;

  const capacitySufficient = config.coolingSystemCapacityKW >= thermal.requiredCoolingCapacityKW;

  // Estimate resulting rack outlet compliance
  const effectiveOutletTempC =
    tech === config.coolingTech
      ? config.outletTempC
      : clamp(config.inletTempC + thermal.tempDeltaC + (tech === 'air' ? 3 : tech === 'hybrid' ? 0 : -2), 26, 65);
  const estimatedPeakTempC =
    thermal.estimatedPeakJunctionTempC +
    (tech === 'air' ? 2.5 : tech === 'hybrid' ? 0 : tech === 'direct_liquid' ? -2.8 : -4.2);
  const tempCompliant = estimatedPeakTempC <= config.maxOperatingTempC;

  const auxKW = thermal.totalITPowerKW * (clamp(config.auxiliaryPowerFractionPct, 0, 30) / 100);
  const estimatedPUE = (thermal.totalITPowerKW + totalCoolingPowerKW + auxKW) / thermal.totalITPowerKW;

  const operatingCostPerDayUSD =
    coolingElectricityKWhDay * Math.max(0, config.electricityTariffPerKWh) +
    (waterDemandLPerDay / 1000) * Math.max(0, config.waterTariffPerCubicMeter);

  return {
    tech,
    label: spec.label,
    description: spec.description,
    cop: Number(cop.toFixed(2)),
    coolingElectricityKW: Number(coolingElectricityKW.toFixed(2)),
    pumpElectricityKW: Number(pumpElectricityKW.toFixed(2)),
    totalCoolingPowerKW: Number(totalCoolingPowerKW.toFixed(2)),
    coolingElectricityKWhDay: Number(coolingElectricityKWhDay.toFixed(1)),
    coolingCapacityKW: config.coolingSystemCapacityKW,
    capacitySufficient,
    waterDemandLPerDay: Number(waterDemandLPerDay.toFixed(0)),
    outletTempC: Number(effectiveOutletTempC.toFixed(1)),
    tempCompliant,
    operatingCostPerDayUSD: Number(operatingCostPerDayUSD.toFixed(2)),
    estimatedPUE: Number(estimatedPUE.toFixed(3)),
    infrastructureNote: spec.infrastructureNote,
    capexIndex: spec.capexIndex,
    compositeScore: 0,
  };
}

export function calculateCooling(
  config: InfrastructureConfig,
  thermal: ThermalResult,
  weights: OptimizationWeights = DEFAULT_WEIGHTS
): CoolingResult {
  const evaluations = ALL_TECHS.map((t) => evaluateCoolingTech(t, config, thermal));

  // Normalize metrics for priority-weighted composite scoring (never hardcode one winner)
  const maxPower = Math.max(...evaluations.map((e) => e.totalCoolingPowerKW), 1);
  const maxWater = Math.max(...evaluations.map((e) => e.waterDemandLPerDay), 1);
  const maxCost = Math.max(...evaluations.map((e) => e.operatingCostPerDayUSD), 1);
  const wSum =
    weights.electricity + weights.water + weights.carbon + weights.cost + weights.unrecoveredHeat || 1;

  for (const e of evaluations) {
    const spec = COOLING_TECH_SPECS[e.tech];
    const pScore = 1 - e.totalCoolingPowerKW / maxPower;
    const wScore = 1 - e.waterDemandLPerDay / maxWater;
    const cScore = 1 - e.operatingCostPerDayUSD / maxCost;
    const heatBonus = clamp(spec.heatCaptureSuitability / 1.15, 0, 1);
    const capexPenalty = (e.capexIndex - 1) * 0.08 * (weights.cost / wSum);
    const compliancePenalty = (e.tempCompliant ? 0 : 0.35) + (e.capacitySufficient ? 0 : 0.25);

    const raw =
      ((weights.electricity + weights.carbon) / wSum) * pScore +
      (weights.water / wSum) * wScore +
      (weights.cost / wSum) * cScore +
      (weights.unrecoveredHeat / wSum) * heatBonus -
      capexPenalty -
      compliancePenalty;

    e.compositeScore = Number(clamp(raw * 100 + 35, 0, 100).toFixed(1));
  }

  const selected = evaluations.find((e) => e.tech === config.coolingTech) ?? evaluations[0];
  const airEval = evaluations.find((e) => e.tech === 'air') ?? evaluations[0];
  const recommended = [...evaluations].sort((a, b) => b.compositeScore - a.compositeScore)[0];

  const savingsVsAirKW = airEval.totalCoolingPowerKW - selected.totalCoolingPowerKW;
  const savingsVsAirPct =
    airEval.totalCoolingPowerKW > 0 ? (savingsVsAirKW / airEval.totalCoolingPowerKW) * 100 : 0;
  const savingsVsCurrentCostDayUSD = selected.operatingCostPerDayUSD - recommended.operatingCostPerDayUSD;

  return {
    selected,
    comparisons: evaluations,
    recommendedTech: recommended.tech,
    savingsVsAirKW: Number(savingsVsAirKW.toFixed(2)),
    savingsVsAirPct: Number(savingsVsAirPct.toFixed(1)),
    savingsVsCurrentCostDayUSD: Number(savingsVsCurrentCostDayUSD.toFixed(2)),
    allCompliant: selected.capacitySufficient && selected.tempCompliant,
  };
}
