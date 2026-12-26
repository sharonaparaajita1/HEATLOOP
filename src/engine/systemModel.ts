import { DEFAULT_THRESHOLDS, DEFAULT_WEIGHTS } from '../data/demoData';
import type {
  AlertThresholds,
  AuditFinding,
  InfrastructureConfig,
  OptimizationWeights,
  ReportingPeriod,
  SystemSnapshot,
  UnitSettings,
} from '../types/heatloop';
import { evaluateAlerts } from './alertsEngine';
import { calculateCarbon } from './carbonModel';
import { calculateCooling } from './coolingModel';
import { calculateEnergy } from './energyModel';
import { calculateHeatRecovery } from './heatRecoveryModel';
import { calculateThermal } from './thermalModel';
import { calculateWater } from './waterModel';

export function evaluateSystem(
  config: InfrastructureConfig,
  weights: OptimizationWeights = DEFAULT_WEIGHTS,
  thresholds: AlertThresholds = DEFAULT_THRESHOLDS
): SystemSnapshot {
  const thermal = calculateThermal(config);
  const heatRecovery = calculateHeatRecovery(config, thermal);
  const cooling = calculateCooling(config, thermal, weights);
  const water = calculateWater(config, cooling);
  const energy = calculateEnergy(config, thermal, cooling, water, heatRecovery);
  const carbon = calculateCarbon(config, thermal, heatRecovery, water, energy);
  const alerts = evaluateAlerts(
    config,
    thermal,
    heatRecovery,
    cooling,
    water,
    energy,
    carbon,
    thresholds
  );

  return {
    config,
    thermal,
    heatRecovery,
    cooling,
    water,
    energy,
    carbon,
    alerts,
  };
}

export function getPeriodMultiplier(period: ReportingPeriod): number {
  switch (period) {
    case 'daily':
      return 1;
    case 'weekly':
      return 7;
    case 'monthly':
      return 30;
    case 'yearly':
      return 365;
  }
}

export function getPeriodLabel(period: ReportingPeriod): string {
  switch (period) {
    case 'daily':
      return 'Daily';
    case 'weekly':
      return 'Weekly (7d)';
    case 'monthly':
      return 'Monthly (30d)';
    case 'yearly':
      return 'Annual (365d)';
  }
}

export function formatPower(kW: number, units: UnitSettings): { value: string; unit: string } {
  if (units.power === 'MW') {
    return { value: (kW / 1000).toFixed(3), unit: 'MW' };
  }
  return { value: kW.toFixed(1), unit: 'kW' };
}

export function formatTemp(c: number, units: UnitSettings): { value: string; unit: string } {
  if (units.temp === 'F') {
    return { value: ((c * 9) / 5 + 32).toFixed(1), unit: '°F' };
  }
  return { value: c.toFixed(1), unit: '°C' };
}

export function formatVolume(liters: number, units: UnitSettings): { value: string; unit: string } {
  if (units.volume === 'm3') {
    return { value: (liters / 1000).toFixed(2), unit: 'm³' };
  }
  return { value: Math.round(liters).toLocaleString(), unit: 'L' };
}

export function generateAuditFindings(snapshot: SystemSnapshot): AuditFinding[] {
  const { thermal, heatRecovery, cooling, water, energy, carbon, config } = snapshot;

  const coolingScore = Math.max(0, Math.min(100, (2.1 - energy.pue) / 0.9 * 100));
  const thermalScore = thermal.thermalEfficiencyPct;
  const heatScore = Math.max(0, Math.min(100, (heatRecovery.usefulReusePct / 65) * 100));
  const waterScore = water.waterEfficiencyScore;
  const energyScore = Math.max(0, Math.min(100, 100 - Math.max(0, energy.pue - 1.1) * 90 + energy.renewableContributionPct * 0.25));
  const carbonScore = Math.max(0, Math.min(100, 100 - carbon.carbonIntensityKgPerITKWh * 110));

  const statusOf = (s: number): 'strong' | 'moderate' | 'attention' =>
    s >= 72 ? 'strong' : s >= 48 ? 'moderate' : 'attention';

  return [
    {
      domain: 'Energy Efficiency & PUE',
      score: Math.round(energyScore),
      status: statusOf(energyScore),
      wastageQuantified: `${(energy.coolingKWhDay + energy.pumpKWhDay + energy.auxKWhDay).toFixed(0)} kWh/day overhead (PUE ${energy.pue.toFixed(2)})`,
      opportunity: `Expanding solar beyond ${config.solarContributionKW} kW and targeting PUE ≤ 1.25 cuts annual grid spend.`,
      recommendedAction: 'Audit UPS standby losses, tighten power factor, and increase solar/PPA renewable share.',
    },
    {
      domain: 'Thermal Intelligence & Airflow',
      score: Math.round(thermalScore),
      status: statusOf(thermalScore),
      wastageQuantified: `${thermal.hotspotCount} rack hotspot zone(s); ΔT = ${thermal.tempDeltaC.toFixed(1)} °C`,
      opportunity: `Peak rack temperature is ${thermal.estimatedPeakJunctionTempC.toFixed(1)} °C vs ${config.maxOperatingTempC.toFixed(1)} °C limit.`,
      recommendedAction: 'Rebalance high-TDP GPU racks away from warm center bays and raise supply ΔT carefully.',
    },
    {
      domain: 'Adaptive Cooling Plant',
      score: Math.round(coolingScore),
      status: statusOf(coolingScore),
      wastageQuantified: `${cooling.selected.totalCoolingPowerKW.toFixed(1)} kW cooling + pump draw (COP ${cooling.selected.cop.toFixed(2)})`,
      opportunity:
        cooling.recommendedTech !== config.coolingTech
          ? `Switching to ${cooling.comparisons.find((c) => c.tech === cooling.recommendedTech)?.label} saves ${cooling.savingsVsCurrentCostDayUSD.toFixed(2)} $/day.`
          : 'Current cooling technology aligns best with your optimization weights.',
      recommendedAction: 'Evaluate retrofit ROI for cold-plate direct liquid or single-phase immersion tanks.',
    },
    {
      domain: 'Waste Heat Recovery',
      score: Math.round(heatScore),
      status: statusOf(heatScore),
      wastageQuantified: `${heatRecovery.unrecoveredKWhDay.toFixed(0)} kWh_th/day unrecovered (${(100 - heatRecovery.usefulReusePct).toFixed(1)}% unused)`,
      opportunity: `Available potential could offset up to $${Math.round(heatRecovery.annualFinancialBenefitUSD * 1.4).toLocaleString()}/yr in external heating.`,
      recommendedAction: 'Raise return fluid grade, increase HEX effectiveness, and connect nearby thermal off-takers.',
    },
    {
      domain: 'Circular Water Management',
      score: Math.round(waterScore),
      status: statusOf(waterScore),
      wastageQuantified: `${Math.round(water.totalLossesLPerDay).toLocaleString()} L/day lost (evap + leak + treatment)`,
      opportunity: `${water.waterReusePct.toFixed(1)}% reuse ratio achieved; WUE stands at ${water.annualWUE.toFixed(2)} L/kWh.`,
      recommendedAction: 'Tighten pipework leaks, increase loop circulation, and verify treatment plant headroom.',
    },
    {
      domain: 'Carbon Footprint & Emissions',
      score: Math.round(carbonScore),
      status: statusOf(carbonScore),
      wastageQuantified: `${carbon.netOperationalEmissionsKgDay.toFixed(1)} kg CO2e/day net (${carbon.carbonIntensityKgPerITKWh.toFixed(3)} kg/kWh IT)`,
      opportunity: `Displacing fossil boilers via reused heat currently avoids ${carbon.avoidedHeatingCreditKgDay.toFixed(1)} kg CO2e/day.`,
      recommendedAction: 'Combine direct liquid cooling with high-efficiency renewables to push below 0.15 kg CO2e/kWh IT.',
    },
  ];
}
