import type { CoolingResult, InfrastructureConfig, WaterResult } from '../types/heatloop';

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

export function calculateWater(
  config: InfrastructureConfig,
  cooling: CoolingResult
): WaterResult {
  const totalCoolingDemandLPerDay = Math.max(10, cooling.selected.waterDemandLPerDay);

  const evapPct = clamp(config.evaporationLossPct, 0, 60);
  const leakPct = clamp(config.leakageLossPct, 0, 35);
  // Prevent sum of direct losses exceeding 95%
  const lossScale = evapPct + leakPct > 95 ? 95 / (evapPct + leakPct) : 1;
  const effectiveEvapPct = evapPct * lossScale;
  const effectiveLeakPct = leakPct * lossScale;

  const evaporationLossLPerDay = totalCoolingDemandLPerDay * (effectiveEvapPct / 100);
  const leakageLossLPerDay = totalCoolingDemandLPerDay * (effectiveLeakPct / 100);

  // Water collected back from cooling loop
  const collectedReturnLPerDay = Math.max(
    0,
    totalCoolingDemandLPerDay - evaporationLossLPerDay - leakageLossLPerDay
  );

  // Portion sent into treatment loop (strictly <= collectedReturn and <= treatment capacity)
  const circulationRate = clamp(config.waterCirculationRatePct, 0, 100) / 100;
  const treatedInputLPerDay = Math.min(
    collectedReturnLPerDay * circulationRate,
    Math.max(0, config.waterTreatmentCapacityLPerDay)
  );

  const treatmentEff = clamp(config.treatmentEfficiencyPct, 0, 100) / 100;
  const treatmentLossLPerDay = treatedInputLPerDay * (1 - treatmentEff);
  const treatedOutputLPerDay = Math.max(0, treatedInputLPerDay - treatmentLossLPerDay);

  const recyclingEff = clamp(config.recyclingEfficiencyPct, 0, 100) / 100;
  const recycledAvailableLPerDay = treatedOutputLPerDay * recyclingEff;

  // STRICT MASS BALANCE: reused water can never exceed recycled available, reuse capacity, or total return
  const reusedWaterLPerDay = Math.min(
    recycledAvailableLPerDay,
    Math.max(0, config.reuseCapacityLPerDay),
    collectedReturnLPerDay
  );

  // Net raw freshwater top-up required to satisfy total cooling demand
  const freshwaterTopUpLPerDay = Math.max(0, totalCoolingDemandLPerDay - reusedWaterLPerDay);
  const netFreshwaterConsumptionLPerDay = freshwaterTopUpLPerDay;

  const supplyCap = Math.max(0, config.initialFreshwaterSupplyLPerDay);
  const freshwaterShortageLPerDay = Math.max(0, freshwaterTopUpLPerDay - supplyCap);
  const waterShortageActive = freshwaterShortageLPerDay > 0.5;

  // Exact balance check: reused + freshwaterTopUp === totalCoolingDemand
  const massBalanceResidualL = Math.abs(
    totalCoolingDemandLPerDay - (reusedWaterLPerDay + freshwaterTopUpLPerDay)
  );

  const waterReusePct =
    totalCoolingDemandLPerDay > 0 ? (reusedWaterLPerDay / totalCoolingDemandLPerDay) * 100 : 0;

  const totalLossesLPerDay = evaporationLossLPerDay + leakageLossLPerDay + treatmentLossLPerDay;
  const lossRatioPct =
    totalCoolingDemandLPerDay > 0 ? (totalLossesLPerDay / totalCoolingDemandLPerDay) * 100 : 0;

  // Deterministic Water Efficiency Score (0..100)
  const waterEfficiencyScore = clamp(
    waterReusePct * 0.65 + (100 - clamp(lossRatioPct, 0, 100)) * 0.35 - (waterShortageActive ? 15 : 0),
    0,
    100
  );

  const hours = clamp(config.operatingHoursPerDay, 1, 24);
  const annualITKWh =
    Math.max(0.1, cooling.selected.estimatedPUE > 0 ? totalCoolingDemandLPerDay : 0) > 0
      ? Math.max(1, (cooling.selected.coolingElectricityKWhDay + cooling.selected.pumpElectricityKW * hours) / Math.max(0.05, cooling.selected.estimatedPUE - 1) * 365)
      : 1;
  // WUE computed cleanly from energy module as well; use a safe local fallback here
  const annualWUE = (netFreshwaterConsumptionLPerDay * 365) / annualITKWh;

  const freshwaterCostPerDayUSD =
    (netFreshwaterConsumptionLPerDay / 1000) * Math.max(0, config.waterTariffPerCubicMeter);

  return {
    totalCoolingDemandLPerDay,
    evaporationLossLPerDay,
    leakageLossLPerDay,
    collectedReturnLPerDay,
    treatedInputLPerDay,
    treatmentLossLPerDay,
    recycledAvailableLPerDay,
    reusedWaterLPerDay,
    freshwaterTopUpLPerDay,
    netFreshwaterConsumptionLPerDay,
    freshwaterShortageLPerDay,
    waterShortageActive,
    waterReusePct,
    waterEfficiencyScore,
    annualWUE,
    massBalanceResidualL,
    totalLossesLPerDay,
    freshwaterCostPerDayUSD,
  };
}
