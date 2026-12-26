import { COOLING_TECH_SPECS } from '../data/demoData';
import type {
  HeatRecoveryResult,
  HeatReuseApplicationResult,
  InfrastructureConfig,
  ThermalResult,
} from '../types/heatloop';

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

export function calculateHeatRecovery(
  config: InfrastructureConfig,
  thermal: ThermalResult
): HeatRecoveryResult {
  const totalWasteHeatKW = Math.max(0, thermal.heatGeneratedKW);
  const spec = COOLING_TECH_SPECS[config.coolingTech];
  const hours = clamp(config.operatingHoursPerDay, 1, 24);

  // Temperature grade factor: low-grade exhaust (<35 °C) has lower exergy / capture usability
  // while liquid/immersion return fluid (45–55 °C) reaches ~0.92–1.0 grade usability.
  const effectiveReturnTempC = config.outletTempC + Math.max(0, spec.outletTempBonusC * 0.5);
  const rawGradeFactor = clamp((effectiveReturnTempC - 22) / 28, 0.35, 1.0);
  const temperatureGradeFactor = clamp(rawGradeFactor * spec.heatCaptureSuitability, 0.3, 1.0);

  const captureEff = clamp(config.heatRecoveryEfficiencyPct, 0, 100) / 100;
  const hexEff = clamp(config.heatExchangerEffectivenessPct, 0, 100) / 100;

  // Stage 1: Recoverable heat considering temperature grade
  const recoverableHeatKW = totalWasteHeatKW * temperatureGradeFactor;

  // Stage 2: Heat captured at rack/CDU interface
  const capturedHeatKW = recoverableHeatKW * captureEff;
  const captureLossKW = Math.max(0, recoverableHeatKW - capturedHeatKW);

  // Stage 3: Heat exchanger transfer
  const afterHexKW = capturedHeatKW * hexEff;
  const hexLossKW = Math.max(0, capturedHeatKW - afterHexKW);

  // Stage 4: Physical equipment recovery capacity limit
  const recoveredThermalPowerKW = Math.min(afterHexKW, Math.max(0, config.recoveryCapacityKW));
  const capacityLimitedHeatKW = Math.max(0, afterHexKW - recoveredThermalPowerKW);

  // Stage 5: Actual usefulness bounded by connected external demand + thermal storage buffering
  const maxDailyStorageBufferKW =
    Math.max(0, config.thermalStorageCapacityKWh) * 0.65 / hours; // ~65% cyclic daily utilization
  const effectiveDemandKW = Math.max(0, config.heatReuseDemandKW) + maxDailyStorageBufferKW * 0.25;
  const reusableThermalPowerKW = Math.min(recoveredThermalPowerKW, effectiveDemandKW);

  const unrecoveredHeatKW = Math.max(0, totalWasteHeatKW - recoveredThermalPowerKW);
  const totalLossesKW = captureLossKW + hexLossKW + capacityLimitedHeatKW + Math.max(0, recoveredThermalPowerKW - reusableThermalPowerKW);

  const recoveredKWhDay = recoveredThermalPowerKW * hours;
  const reusedKWhDay = reusableThermalPowerKW * hours;
  const unrecoveredKWhDay = unrecoveredHeatKW * hours;
  const storageBufferedKWhDay = Math.min(
    reusedKWhDay * (clamp(config.heatReuseAllocations.thermalStorage, 0, 100) / 100),
    Math.max(0, config.thermalStorageCapacityKWh)
  );

  const heatRecoveryPct = totalWasteHeatKW > 0 ? (recoveredThermalPowerKW / totalWasteHeatKW) * 100 : 0;
  const usefulReusePct = totalWasteHeatKW > 0 ? (reusableThermalPowerKW / totalWasteHeatKW) * 100 : 0;

  // Normalize application allocations so shares always sum to 100%
  const alloc = config.heatReuseAllocations;
  const entries: Array<{ name: string; raw: number }> = [
    { name: 'Building Heating', raw: Math.max(0, alloc.buildingHeating) },
    { name: 'Water Preheating', raw: Math.max(0, alloc.waterPreheating) },
    { name: 'Industrial Heating', raw: Math.max(0, alloc.industrialHeating) },
    { name: 'Domestic Hot Water', raw: Math.max(0, alloc.domesticHotWater) },
    { name: 'Nearby Facility Heating', raw: Math.max(0, alloc.nearbyFacility) },
    { name: 'Thermal Energy Storage', raw: Math.max(0, alloc.thermalStorage) },
  ];
  const rawSum = entries.reduce((s, e) => s + e.raw, 0) || 1;
  const annualMultiplier = 365;

  const applications: HeatReuseApplicationResult[] = entries.map((e) => {
    const sharePct = (e.raw / rawSum) * 100;
    const allocatedKW = reusableThermalPowerKW * (e.raw / rawSum);
    const annualKWh = allocatedKW * hours * annualMultiplier;
    const valueUSD = annualKWh * Math.max(0, config.displacedHeatingCostPerKWh);
    return {
      name: e.name,
      sharePct: Number(sharePct.toFixed(1)),
      allocatedKW: Number(allocatedKW.toFixed(2)),
      annualKWh: Number(annualKWh.toFixed(0)),
      valueUSD: Number(valueUSD.toFixed(0)),
    };
  });

  const annualFinancialBenefitUSD =
    reusedKWhDay * annualMultiplier * Math.max(0, config.displacedHeatingCostPerKWh);
  const avoidedThermalCarbonKgDay =
    reusedKWhDay * Math.max(0, config.displacedHeatingFuelFactorKgPerKWh);

  return {
    totalWasteHeatKW,
    temperatureGradeFactor,
    recoverableHeatKW,
    captureLossKW,
    hexLossKW,
    capacityLimitedHeatKW,
    recoveredThermalPowerKW,
    reusableThermalPowerKW,
    storageBufferedKWhDay,
    unrecoveredHeatKW,
    totalLossesKW,
    recoveredKWhDay,
    reusedKWhDay,
    unrecoveredKWhDay,
    heatRecoveryPct,
    usefulReusePct,
    annualFinancialBenefitUSD,
    avoidedThermalCarbonKgDay,
    applications,
  };
}
