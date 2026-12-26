import type {
  AlertItem,
  AlertThresholds,
  CarbonResult,
  CoolingResult,
  EnergyResult,
  HeatRecoveryResult,
  InfrastructureConfig,
  ThermalResult,
  WaterResult,
} from '../types/heatloop';

export function evaluateAlerts(
  config: InfrastructureConfig,
  thermal: ThermalResult,
  heatRecovery: HeatRecoveryResult,
  cooling: CoolingResult,
  water: WaterResult,
  energy: EnergyResult,
  _carbon: CarbonResult,
  thresholds: AlertThresholds
): AlertItem[] {
  const alerts: AlertItem[] = [];
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // 1. Excessive server temperature
  if (thermal.estimatedPeakJunctionTempC >= config.maxOperatingTempC) {
    alerts.push({
      id: 'temp-critical',
      title: 'Maximum Operating Temperature Exceeded',
      severity: 'critical',
      category: 'thermal',
      measurement: `${thermal.estimatedPeakJunctionTempC.toFixed(1)} °C`,
      threshold: `${config.maxOperatingTempC.toFixed(1)} °C`,
      timestamp: now,
      action: 'Lower inlet supply temperature, rebalance high-load center racks, or upgrade to direct liquid cooling.',
    });
  } else if (thermal.estimatedPeakJunctionTempC >= thresholds.maxServerTempC) {
    alerts.push({
      id: 'temp-warning',
      title: 'Elevated Rack Hotspot Temperature',
      severity: 'warning',
      category: 'thermal',
      measurement: `${thermal.estimatedPeakJunctionTempC.toFixed(1)} °C`,
      threshold: `${thresholds.maxServerTempC.toFixed(1)} °C`,
      timestamp: now,
      action: 'Inspect hot-aisle containment and airflow distribution on flagged middle racks.',
    });
  }

  // 2. Cooling capacity shortage
  if (thermal.coolingMarginKW < 0) {
    alerts.push({
      id: 'cool-deficit',
      title: 'Cooling Capacity Shortage',
      severity: 'critical',
      category: 'cooling',
      measurement: `${config.coolingSystemCapacityKW.toFixed(0)} kW installed`,
      threshold: `≥ ${thermal.requiredCoolingCapacityKW.toFixed(0)} kW required`,
      timestamp: now,
      action: 'Increase cooling plant capacity or cap IT utilization until thermal margin returns positive.',
    });
  } else if (thermal.coolingMarginPct < thresholds.minCoolingMarginPct) {
    alerts.push({
      id: 'cool-margin',
      title: 'Low Cooling Capacity Reserve Margin',
      severity: 'warning',
      category: 'cooling',
      measurement: `${thermal.coolingMarginPct.toFixed(1)}% reserve`,
      threshold: `≥ ${thresholds.minCoolingMarginPct.toFixed(1)}%`,
      timestamp: now,
      action: 'Plan additional CDU/chiller capacity before peak summer ambient temperatures.',
    });
  }

  // 3. Water shortage
  if (water.waterShortageActive) {
    alerts.push({
      id: 'water-shortage',
      title: 'Freshwater Allocation Shortage',
      severity: 'critical',
      category: 'water',
      measurement: `${Math.round(water.netFreshwaterConsumptionLPerDay).toLocaleString()} L/day needed`,
      threshold: `${Math.round(config.initialFreshwaterSupplyLPerDay).toLocaleString()} L/day available`,
      timestamp: now,
      action: 'Raise water circulation/recycling efficiency or transition to lower-water immersion/direct liquid cooling.',
    });
  } else if (water.netFreshwaterConsumptionLPerDay > thresholds.maxDailyFreshwaterL) {
    alerts.push({
      id: 'water-high',
      title: 'High Daily Freshwater Intake',
      severity: 'warning',
      category: 'water',
      measurement: `${Math.round(water.netFreshwaterConsumptionLPerDay).toLocaleString()} L/day`,
      threshold: `≤ ${Math.round(thresholds.maxDailyFreshwaterL).toLocaleString()} L/day`,
      timestamp: now,
      action: 'Reduce evaporative blowdown losses and expand closed-loop treatment capacity.',
    });
  }

  // 4. Water loss ratio
  const lossPct =
    water.totalCoolingDemandLPerDay > 0
      ? (water.totalLossesLPerDay / water.totalCoolingDemandLPerDay) * 100
      : 0;
  if (lossPct > thresholds.maxWaterLossPct) {
    alerts.push({
      id: 'water-loss',
      title: 'Excessive System Water Losses',
      severity: 'warning',
      category: 'water',
      measurement: `${lossPct.toFixed(1)}% total loss`,
      threshold: `≤ ${thresholds.maxWaterLossPct.toFixed(1)}%`,
      timestamp: now,
      action: 'Audit pipework for leakage and add drift eliminators or dry-cooler trim to cut evaporation.',
    });
  }

  // 5. Low water reuse
  if (water.waterReusePct < thresholds.minWaterReusePct) {
    alerts.push({
      id: 'water-reuse',
      title: 'Low Circular Water Reuse Ratio',
      severity: 'warning',
      category: 'water',
      measurement: `${water.waterReusePct.toFixed(1)}% reused`,
      threshold: `≥ ${thresholds.minWaterReusePct.toFixed(1)}%`,
      timestamp: now,
      action: 'Increase water circulation rate and verify treatment plant capacity is not bottlenecked.',
    });
  }

  // 6. High electricity / PUE
  if (energy.pue > thresholds.maxPUE) {
    alerts.push({
      id: 'energy-pue',
      title: 'High Power Usage Effectiveness (PUE)',
      severity: 'warning',
      category: 'energy',
      measurement: `${energy.pue.toFixed(2)}`,
      threshold: `≤ ${thresholds.maxPUE.toFixed(2)}`,
      timestamp: now,
      action: 'Compare higher-COP cooling options (direct liquid or immersion) and trim auxiliary UPS/lighting loads.',
    });
  }

  // 7. Heat recovery inefficiency
  if (heatRecovery.usefulReusePct < thresholds.minHeatRecoveryPct) {
    alerts.push({
      id: 'heat-low',
      title: 'Low Useful Waste Heat Reuse',
      severity: 'info',
      category: 'heat_recovery',
      measurement: `${heatRecovery.usefulReusePct.toFixed(1)}% reused`,
      threshold: `≥ ${thresholds.minHeatRecoveryPct.toFixed(1)}%`,
      timestamp: now,
      action: 'Connect additional external thermal demand (district/building heating) or improve HEX effectiveness.',
    });
  }

  // 8. Cooling tech compliance check
  if (!cooling.allCompliant) {
    alerts.push({
      id: 'constraint-cooling',
      title: 'Active Configuration Constraint Violation',
      severity: 'critical',
      category: 'constraint',
      measurement: cooling.selected.label,
      threshold: 'Safe temp & capacity',
      timestamp: now,
      action: 'Run Whole-System Optimization to resolve thermal and capacity constraints deterministically.',
    });
  }

  return alerts;
}
