export type CoolingTechnology = 'air' | 'direct_liquid' | 'immersion' | 'hybrid';

export type ReportingPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type DataSourceMode = 'demo' | 'user' | 'sensor';

export type NavSectionId =
  | 'landing'
  | 'overview'
  | 'thermal'
  | 'heat_recovery'
  | 'cooling'
  | 'water'
  | 'energy'
  | 'carbon'
  | 'optimization'
  | 'scenarios'
  | 'digital_twin'
  | 'benchmarking'
  | 'audit'
  | 'monitoring'
  | 'alerts'
  | 'reports'
  | 'history'
  | 'settings';

export type UnitPower = 'kW' | 'MW';
export type UnitTemp = 'C' | 'F';
export type UnitVolume = 'L' | 'm3';

export interface UnitSettings {
  power: UnitPower;
  temp: UnitTemp;
  volume: UnitVolume;
  currency: string;
}

export interface HeatReuseAllocations {
  buildingHeating: number;
  waterPreheating: number;
  industrialHeating: number;
  domesticHotWater: number;
  nearbyFacility: number;
  thermalStorage: number;
}

export interface OptimizationWeights {
  electricity: number;
  water: number;
  carbon: number;
  cost: number;
  unrecoveredHeat: number;
}

export interface AlertThresholds {
  maxServerTempC: number;
  minCoolingMarginPct: number;
  maxPUE: number;
  maxWaterLossPct: number;
  minWaterReusePct: number;
  minHeatRecoveryPct: number;
  maxDailyFreshwaterL: number;
}

export interface InfrastructureConfig {
  facilityName: string;
  dataSource: DataSourceMode;

  // Thermal / IT Inputs
  serverCount: number;
  gpuCount: number;
  separateGpuModel: boolean;
  avgServerPowerW: number; // Base server power (excluding separately modeled GPUs when separateGpuModel=true)
  idleServerPowerFraction: number; // e.g. 0.32
  avgGpuPowerW: number;
  cpuUtilizationPct: number; // 0..100
  gpuUtilizationPct: number; // 0..100
  ambientTempC: number;
  inletTempC: number;
  outletTempC: number;
  maxOperatingTempC: number;
  rackCount: number;

  // Waste Heat Recovery
  heatRecoveryEfficiencyPct: number; // Capture efficiency (0..100)
  heatExchangerEffectivenessPct: number; // HEX effectiveness (0..100)
  recoveryCapacityKW: number;
  thermalStorageCapacityKWh: number;
  heatReuseDemandKW: number; // Actual connected external thermal demand
  displacedHeatingFuelFactorKgPerKWh: number; // e.g., natural gas boiler displacement 0.202 kg CO2e/kWh_th
  displacedHeatingCostPerKWh: number; // $/kWh_th avoided heating cost
  heatReuseAllocations: HeatReuseAllocations;

  // Cooling
  coolingTech: CoolingTechnology;
  coolingEfficiencyOverride: number | null; // Optional manual COP override
  coolingSystemCapacityKW: number;
  pumpPowerFractionPct: number; // % of IT load
  waterConsumptionRateLPerKWh: number; // Evaporative / cooling water demand rate

  // Circular Water Management
  initialFreshwaterSupplyLPerDay: number;
  waterCirculationRatePct: number; // % of cooling demand circulated through treatment loop
  recyclingEfficiencyPct: number; // % of treated water reusable
  treatmentEfficiencyPct: number; // % surviving filtration/treatment (100 - treatment loss)
  evaporationLossPct: number; // % of cooling water lost via evaporation
  leakageLossPct: number; // % of cooling water lost via leakage/blowdown
  waterTreatmentCapacityLPerDay: number;
  reuseCapacityLPerDay: number;

  // Energy & Economics
  operatingHoursPerDay: number; // typically 24
  solarContributionKW: number; // Installed/average renewable power delivered (kW)
  renewableFractionPct: number; // Additional PPA/wind/renewable % of remaining demand
  auxiliaryPowerFractionPct: number; // UPS/lighting/PDU overhead % of IT load
  electricityTariffPerKWh: number; // $/kWh
  waterTariffPerCubicMeter: number; // $/m³
  gridCarbonIntensityKgPerKWh: number; // kg CO2e/kWh

  // Emissions boundary setting (prevents double counting)
  creditAvoidedHeatInNetCarbon: boolean;
}

export interface RackMetric {
  rackId: string;
  row: number;
  col: number;
  servers: number;
  gpus: number;
  powerKW: number;
  heatLoadKW: number;
  inletTempC: number;
  outletTempC: number;
  hotspotTempC: number;
  utilizationPct: number;
  status: 'normal' | 'warning' | 'critical';
}

export interface ThermalResult {
  serverPowerKW: number;
  gpuPowerKW: number;
  totalITPowerKW: number;
  totalElectricalInputKW: number; // IT + estimated cooling/aux note kept separate downstream
  heatGeneratedKW: number; // ~98.5% of IT electrical power converted to heat
  heatGeneratedKWhDay: number;
  requiredCoolingCapacityKW: number; // Includes safety margin
  tempDeltaC: number;
  massFlowAirKgPerSec: number;
  massFlowWaterKgPerSec: number;
  estimatedPeakJunctionTempC: number;
  thermalEfficiencyPct: number;
  coolingMarginKW: number;
  coolingMarginPct: number;
  hotspotCount: number;
  racks: RackMetric[];
  warnings: string[];
}

export interface HeatReuseApplicationResult {
  name: string;
  sharePct: number;
  allocatedKW: number;
  annualKWh: number;
  valueUSD: number;
}

export interface HeatRecoveryResult {
  totalWasteHeatKW: number;
  temperatureGradeFactor: number; // Realistic grade adjustment from outletTempC vs ambient/sink
  recoverableHeatKW: number;
  captureLossKW: number;
  hexLossKW: number;
  capacityLimitedHeatKW: number;
  recoveredThermalPowerKW: number;
  reusableThermalPowerKW: number; // Capped by actual connected demand & storage buffering
  storageBufferedKWhDay: number;
  unrecoveredHeatKW: number;
  totalLossesKW: number;
  recoveredKWhDay: number;
  reusedKWhDay: number;
  unrecoveredKWhDay: number;
  heatRecoveryPct: number; // Recovered / Total waste heat
  usefulReusePct: number; // Actually reused / Total waste heat
  annualFinancialBenefitUSD: number;
  avoidedThermalCarbonKgDay: number;
  applications: HeatReuseApplicationResult[];
}

export interface CoolingTechEvaluation {
  tech: CoolingTechnology;
  label: string;
  description: string;
  cop: number;
  coolingElectricityKW: number;
  pumpElectricityKW: number;
  totalCoolingPowerKW: number;
  coolingElectricityKWhDay: number;
  coolingCapacityKW: number;
  capacitySufficient: boolean;
  waterDemandLPerDay: number;
  outletTempC: number;
  tempCompliant: boolean;
  operatingCostPerDayUSD: number;
  estimatedPUE: number;
  infrastructureNote: string;
  capexIndex: number; // 1 = low, 4 = high
  compositeScore: number; // Priority-weighted score (0..100, lower cost/energy/water better)
}

export interface CoolingResult {
  selected: CoolingTechEvaluation;
  comparisons: CoolingTechEvaluation[];
  recommendedTech: CoolingTechnology;
  savingsVsAirKW: number;
  savingsVsAirPct: number;
  savingsVsCurrentCostDayUSD: number;
  allCompliant: boolean;
}

export interface WaterResult {
  totalCoolingDemandLPerDay: number;
  evaporationLossLPerDay: number;
  leakageLossLPerDay: number;
  collectedReturnLPerDay: number;
  treatedInputLPerDay: number;
  treatmentLossLPerDay: number;
  recycledAvailableLPerDay: number;
  reusedWaterLPerDay: number; // Strictly <= min(recycledAvailable, reuseCapacity, demand - losses)
  freshwaterTopUpLPerDay: number; // Net freshwater intake (mass-balance verified!)
  netFreshwaterConsumptionLPerDay: number;
  freshwaterShortageLPerDay: number;
  waterShortageActive: boolean;
  waterReusePct: number; // reused / totalCoolingDemand * 100
  waterEfficiencyScore: number; // 0..100 deterministic formula
  annualWUE: number; // L / kWh IT
  massBalanceResidualL: number; // Must be ~0
  totalLossesLPerDay: number;
  freshwaterCostPerDayUSD: number;
}

export interface EnergyHourlyPoint {
  hour: string;
  hourIndex: number;
  itKW: number;
  coolingKW: number;
  pumpKW: number;
  auxKW: number;
  totalKW: number;
  solarKW: number;
  gridKW: number;
  heatRecoveredKW: number;
  heatGeneratedKW: number;
}

export interface EnergyResult {
  itPowerKW: number;
  coolingPowerKW: number;
  pumpPowerKW: number;
  auxiliaryPowerKW: number;
  totalFacilityPowerKW: number;
  solarDeliveredKW: number;
  renewableGridKW: number;
  totalRenewableKW: number;
  nonRenewableGridKW: number;
  renewableContributionPct: number;
  itKWhDay: number;
  coolingKWhDay: number;
  pumpKWhDay: number;
  auxKWhDay: number;
  totalKWhDay: number;
  gridKWhDay: number;
  renewableKWhDay: number;
  electricityCostDayUSD: number;
  waterCostDayUSD: number;
  totalOpExDayUSD: number;
  energyPerOperatingHourKWh: number;
  peakDemandKW: number;
  pue: number;
  hourlyProfile: EnergyHourlyPoint[];
}

export interface CarbonResult {
  gridEmissionsKgDay: number;
  waterTreatmentEmbeddedKgDay: number; // Small deterministic embodied factor 0.00034 kg CO2e/L treated
  grossOperationalEmissionsKgDay: number;
  avoidedHeatingCreditKgDay: number;
  avoidedGridSolarKgDay: number; // Informational only — never double-subtracted from net
  netOperationalEmissionsKgDay: number;
  carbonIntensityKgPerITKWh: number;
  waterConservedByReuseLDay: number;
  heatReusedKWhDay: number;
  sustainabilityScore: number; // 0..100 composite deterministic index
  environmentalScore: number; // 0..100
  resourceEfficiencyScore: number; // 0..100
  doubleCountNote: string;
}

export interface SystemSnapshot {
  config: InfrastructureConfig;
  thermal: ThermalResult;
  heatRecovery: HeatRecoveryResult;
  cooling: CoolingResult;
  water: WaterResult;
  energy: EnergyResult;
  carbon: CarbonResult;
  alerts: AlertItem[];
}

export interface ConstraintCheck {
  id: string;
  name: string;
  value: string;
  limit: string;
  passed: boolean;
  margin: string;
}

export interface OptimizationVariableDelta {
  variable: string;
  baselineValue: string;
  optimizedValue: string;
  changeNote: string;
}

export interface ParetoPoint {
  id: string;
  label: string;
  coolingTech: CoolingTechnology;
  totalKWhDay: number;
  freshwaterLDay: number;
  netCarbonKgDay: number;
  opExDayUSD: number;
  heatReusedPct: number;
  waterReusePct: number;
  isFeasible: boolean;
  isParetoOptimal: boolean;
  isSelected: boolean;
}

export interface OptimizationResult {
  status: 'optimal' | 'feasible' | 'infeasible';
  method: string;
  iterations: number;
  executionMs: number;
  summary: string;
  limitingConstraints: string[];
  weights: OptimizationWeights;
  baselineConfig: InfrastructureConfig;
  optimizedConfig: InfrastructureConfig;
  baselineSnapshot: SystemSnapshot;
  optimizedSnapshot: SystemSnapshot;
  deltas: OptimizationVariableDelta[];
  constraints: ConstraintCheck[];
  savings: {
    electricityKWhDay: number;
    electricityPct: number;
    freshwaterLDay: number;
    freshwaterPct: number;
    carbonKgDay: number;
    carbonPct: number;
    opExUSD: number;
    opExPct: number;
    heatRecoveryPctDelta: number;
    waterReusePctDelta: number;
  };
  paretoPoints: ParetoPoint[];
}

export interface ScenarioPreset {
  id: string;
  name: string;
  category: string;
  description: string;
  overrides: Partial<InfrastructureConfig>;
}

export interface AlertItem {
  id: string;
  title: string;
  severity: 'critical' | 'warning' | 'info';
  category: 'thermal' | 'cooling' | 'water' | 'energy' | 'heat_recovery' | 'constraint';
  measurement: string;
  threshold: string;
  timestamp: string;
  action: string;
}

export interface SavedSimulation {
  id: string;
  name: string;
  createdAt: string;
  scenarioLabel: string;
  config: InfrastructureConfig;
  baselineKWhDay: number;
  optimizedKWhDay: number | null;
  baselineCarbonKgDay: number;
  optimizedCarbonKgDay: number | null;
  baselineWaterLDay: number;
  optimizedWaterLDay: number | null;
  pue: number;
  wue: number;
  sustainabilityScore: number;
  optimizationStatus: 'optimal' | 'feasible' | 'infeasible' | 'baseline_only';
  notes: string;
}

export interface SensorReading {
  timestamp: string;
  source: 'simulated' | 'esp32_manual';
  serverTempC: number;
  ambientTempC: number;
  humidityPct: number;
  waterFlowLMin: number;
  coolingSupplyTempC: number;
}

export interface AuditFinding {
  domain: string;
  score: number;
  status: 'strong' | 'moderate' | 'attention';
  wastageQuantified: string;
  opportunity: string;
  recommendedAction: string;
}
