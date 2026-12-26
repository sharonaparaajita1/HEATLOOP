import type { InfrastructureConfig, RackMetric, ThermalResult } from '../types/heatloop';

const HEAT_CONVERSION_FACTOR = 0.985; // ~98.5% of IT electrical energy dissipates as sensible heat
const CP_AIR_KJ_KG_K = 1.005;
const CP_WATER_KJ_KG_K = 4.186;
const COOLING_SAFETY_MARGIN = 1.15; // 15% ASHRAE/engineering design margin

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function calculateThermal(config: InfrastructureConfig): ThermalResult {
  const servers = Math.max(1, Math.round(config.serverCount || 1));
  const gpus = config.separateGpuModel ? Math.max(0, Math.round(config.gpuCount || 0)) : 0;
  const racksCount = Math.max(1, Math.round(config.rackCount || 1));

  const cpuUtil = clamp(config.cpuUtilizationPct, 0, 100) / 100;
  const gpuUtil = clamp(config.gpuUtilizationPct, 0, 100) / 100;
  const idleFrac = clamp(config.idleServerPowerFraction, 0.05, 0.8);

  const avgServerW = Math.max(0, config.avgServerPowerW);
  const avgGpuW = config.separateGpuModel ? Math.max(0, config.avgGpuPowerW) : 0;

  // Dynamic IT power model: P = N * P_rated * (f_idle + (1 - f_idle) * util)
  // Avoids double-counting GPUs when separateGpuModel is false.
  const serverPowerKW = (servers * avgServerW * (idleFrac + (1 - idleFrac) * cpuUtil)) / 1000;
  const gpuPowerKW = config.separateGpuModel
    ? (gpus * avgGpuW * (0.18 + 0.82 * gpuUtil)) / 1000
    : 0;

  const totalITPowerKW = Math.max(0.1, serverPowerKW + gpuPowerKW);
  const heatGeneratedKW = totalITPowerKW * HEAT_CONVERSION_FACTOR;
  const heatGeneratedKWhDay = heatGeneratedKW * clamp(config.operatingHoursPerDay, 1, 24);

  const requiredCoolingCapacityKW = heatGeneratedKW * COOLING_SAFETY_MARGIN;
  const tempDeltaC = Math.max(2, config.outletTempC - config.inletTempC);

  // Q = m * Cp * ΔT => m = Q / (Cp * ΔT)
  const massFlowAirKgPerSec = heatGeneratedKW / (CP_AIR_KJ_KG_K * tempDeltaC);
  const massFlowWaterKgPerSec = heatGeneratedKW / (CP_WATER_KJ_KG_K * tempDeltaC);

  // Deterministic rack-wise thermal distribution using spatial row/col position factors
  // (middle racks slightly warmer due to shared hot-aisle recirculation; deterministic, no randomness)
  const baseServersPerRack = servers / racksCount;
  const baseGpusPerRack = gpus / racksCount;
  const cols = Math.min(8, Math.max(2, Math.ceil(Math.sqrt(racksCount * 1.5))));
  const rows = Math.ceil(racksCount / cols);

  const racks: RackMetric[] = [];
  let maxRackInletTempC = config.inletTempC;
  let hotspotCount = 0;
  const warnings: string[] = [];

  for (let i = 0; i < racksCount; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const centerDistRow = rows > 1 ? Math.abs(row - (rows - 1) / 2) / ((rows - 1) / 2) : 0;
    const centerDistCol = cols > 1 ? Math.abs(col - (cols - 1) / 2) / ((cols - 1) / 2) : 0;
    // Center racks run ~6% hotter than edge racks; wave adds realistic batch asymmetry
    const positionFactor = 0.94 + (1 - centerDistCol) * 0.08 + (1 - centerDistRow) * 0.04;
    const asymmetryFactor = 1 + 0.04 * Math.sin(i * 1.35 + 0.5);
    const loadMultiplier = positionFactor * asymmetryFactor;

    const rackPowerKW = (totalITPowerKW / racksCount) * loadMultiplier;
    const rackHeatKW = rackPowerKW * HEAT_CONVERSION_FACTOR;

    // Ambient coupling adds slight inlet drift when ambient exceeds 28 C
    const ambientDriftC = Math.max(0, config.ambientTempC - 28) * 0.18;
    const rackInletC = config.inletTempC + ambientDriftC + (loadMultiplier - 0.96) * 14;
    const rackOutletC = rackInletC + tempDeltaC * (0.9 + 0.14 * loadMultiplier);
    const hotspotTempC = rackInletC + Math.max(0, loadMultiplier - 0.92) * 28;

    const utilBase = config.separateGpuModel ? (cpuUtil * 0.4 + gpuUtil * 0.6) * 100 : cpuUtil * 100;
    const rackUtil = clamp(utilBase * loadMultiplier, 5, 100);

    let status: 'normal' | 'warning' | 'critical' = 'normal';
    if (hotspotTempC >= config.maxOperatingTempC || rackInletC >= config.maxOperatingTempC) {
      status = 'critical';
      hotspotCount += 1;
    } else if (hotspotTempC >= config.maxOperatingTempC - 3.5 || rackInletC >= config.maxOperatingTempC - 2.5) {
      status = 'warning';
      hotspotCount += 1;
    }

    if (rackInletC > maxRackInletTempC) maxRackInletTempC = rackInletC;

    racks.push({
      rackId: `R${String(i + 1).padStart(2, '0')}`,
      row,
      col,
      servers: Math.round(baseServersPerRack),
      gpus: Math.round(baseGpusPerRack),
      powerKW: Number(rackPowerKW.toFixed(2)),
      heatLoadKW: Number(rackHeatKW.toFixed(2)),
      inletTempC: Number(rackInletC.toFixed(1)),
      outletTempC: Number(rackOutletC.toFixed(1)),
      hotspotTempC: Number(hotspotTempC.toFixed(1)),
      utilizationPct: Number(rackUtil.toFixed(1)),
      status,
    });
  }

  // Normalize rack power sum precisely back to totalITPowerKW to avoid drift
  const rawRackSum = racks.reduce((s, r) => s + r.powerKW, 0);
  if (rawRackSum > 0) {
    const scale = totalITPowerKW / rawRackSum;
    for (const r of racks) {
      r.powerKW = Number((r.powerKW * scale).toFixed(2));
      r.heatLoadKW = Number((r.powerKW * HEAT_CONVERSION_FACTOR).toFixed(2));
    }
  }

  const estimatedPeakJunctionTempC = Math.max(
    ...racks.map((r) => r.hotspotTempC),
    config.inletTempC
  );

  const coolingMarginKW = config.coolingSystemCapacityKW - requiredCoolingCapacityKW;
  const coolingMarginPct =
    config.coolingSystemCapacityKW > 0
      ? (coolingMarginKW / config.coolingSystemCapacityKW) * 100
      : -100;

  // Thermal transport effectiveness ratio (higher ΔT within safe inlet lowers fan/pump burden)
  const thermalEfficiencyPct = clamp(
    (HEAT_CONVERSION_FACTOR * 100) * clamp(tempDeltaC / 18, 0.55, 1.0) * clamp(1 - Math.max(0, maxRackInletTempC - 27) * 0.02, 0.72, 1),
    40,
    98.5
  );

  if (coolingMarginKW < 0) {
    warnings.push(
      `Cooling capacity deficit of ${Math.abs(coolingMarginKW).toFixed(1)} kW against required ${requiredCoolingCapacityKW.toFixed(1)} kW (includes 15% safety margin).`
    );
  }
  if (estimatedPeakJunctionTempC >= config.maxOperatingTempC) {
    warnings.push(
      `Peak rack hotspot (${estimatedPeakJunctionTempC.toFixed(1)} °C) meets or exceeds maximum operating threshold (${config.maxOperatingTempC.toFixed(1)} °C).`
    );
  }
  if (config.outletTempC <= config.inletTempC + 2) {
    warnings.push('Temperature differential (ΔT) is very low (<2 °C), inflating required airflow/coolant pumping rates.');
  }

  return {
    serverPowerKW,
    gpuPowerKW,
    totalITPowerKW,
    totalElectricalInputKW: totalITPowerKW,
    heatGeneratedKW,
    heatGeneratedKWhDay,
    requiredCoolingCapacityKW,
    tempDeltaC,
    massFlowAirKgPerSec,
    massFlowWaterKgPerSec,
    estimatedPeakJunctionTempC,
    thermalEfficiencyPct,
    coolingMarginKW,
    coolingMarginPct,
    hotspotCount,
    racks,
    warnings,
  };
}
