import type {
  CarbonResult,
  EnergyResult,
  HeatRecoveryResult,
  InfrastructureConfig,
  ThermalResult,
  WaterResult,
} from '../types/heatloop';

const WATER_TREATMENT_EMBODIED_KG_PER_L = 0.00034; // Deterministic pumping & filtration factor

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

export function calculateCarbon(
  config: InfrastructureConfig,
  thermal: ThermalResult,
  heatRecovery: HeatRecoveryResult,
  water: WaterResult,
  energy: EnergyResult
): CarbonResult {
  const ef = Math.max(0, config.gridCarbonIntensityKgPerKWh);
  const gridEmissionsKgDay = energy.gridKWhDay * ef;
  const waterTreatmentEmbeddedKgDay =
    water.treatedInputLPerDay * WATER_TREATMENT_EMBODIED_KG_PER_L;

  const grossOperationalEmissionsKgDay = gridEmissionsKgDay + waterTreatmentEmbeddedKgDay;

  // Avoided heating emissions credit ONLY reflects displaced external thermal fuel
  // (e.g. gas boiler), never double-counted with reduced electricity purchases.
  const avoidedHeatingCreditKgDay = heatRecovery.avoidedThermalCarbonKgDay;
  // Informational only — solar already reduced gridKWhDay so we do NOT subtract again.
  const avoidedGridSolarKgDay = energy.renewableKWhDay * ef;

  const netOperationalEmissionsKgDay = config.creditAvoidedHeatInNetCarbon
    ? Math.max(0, grossOperationalEmissionsKgDay - avoidedHeatingCreditKgDay)
    : grossOperationalEmissionsKgDay;

  const carbonIntensityKgPerITKWh =
    energy.itKWhDay > 0 ? netOperationalEmissionsKgDay / energy.itKWhDay : 0;

  // Transparent deterministic sub-scores (0..100)
  const pueScore = clamp((2.0 - energy.pue) / (2.0 - 1.05) * 100, 0, 100);
  const heatScore = clamp((heatRecovery.usefulReusePct / 65) * 100, 0, 100);
  const waterScore = clamp(water.waterEfficiencyScore, 0, 100);
  const renewScore = clamp(energy.renewableContributionPct, 0, 100);
  const tempComplianceScore =
    thermal.coolingMarginKW >= 0 && thermal.estimatedPeakJunctionTempC <= config.maxOperatingTempC
      ? 100
      : 55;

  const resourceEfficiencyScore = clamp(
    pueScore * 0.32 + heatScore * 0.28 + waterScore * 0.28 + tempComplianceScore * 0.12,
    0,
    100
  );
  const environmentalScore = clamp(
    renewScore * 0.4 +
      clamp((1 - carbonIntensityKgPerITKWh / 0.75) * 100, 0, 100) * 0.35 +
      waterScore * 0.25,
    0,
    100
  );
  const sustainabilityScore = clamp(
    resourceEfficiencyScore * 0.55 + environmentalScore * 0.45,
    0,
    100
  );

  const doubleCountNote = config.creditAvoidedHeatInNetCarbon
    ? 'Scope 2 reflects non-renewable grid draw only (solar is already subtracted upstream). Displaced external boiler credit from reused heat is separated as a net offset.'
    : 'Conservative boundary active: net emissions exclude external boiler heat-recovery offsets to keep Scope 2 strictly separated.';

  return {
    gridEmissionsKgDay,
    waterTreatmentEmbeddedKgDay,
    grossOperationalEmissionsKgDay,
    avoidedHeatingCreditKgDay,
    avoidedGridSolarKgDay,
    netOperationalEmissionsKgDay,
    carbonIntensityKgPerITKWh,
    waterConservedByReuseLDay: water.reusedWaterLPerDay,
    heatReusedKWhDay: heatRecovery.reusedKWhDay,
    sustainabilityScore: Number(sustainabilityScore.toFixed(1)),
    environmentalScore: Number(environmentalScore.toFixed(1)),
    resourceEfficiencyScore: Number(resourceEfficiencyScore.toFixed(1)),
    doubleCountNote,
  };
}
