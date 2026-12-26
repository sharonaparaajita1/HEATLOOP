import type {
  AlertThresholds,
  CoolingTechnology,
  InfrastructureConfig,
  OptimizationWeights,
  ScenarioPreset,
  UnitSettings,
} from '../types/heatloop';

export const DEFAULT_CONFIG: InfrastructureConfig = {
  facilityName: 'HEATLOOP Reference Facility (Demo)',
  dataSource: 'demo',

  // Thermal / IT
  serverCount: 160,
  gpuCount: 320,
  separateGpuModel: true,
  avgServerPowerW: 520,
  idleServerPowerFraction: 0.3,
  avgGpuPowerW: 420,
  cpuUtilizationPct: 68,
  gpuUtilizationPct: 76,
  ambientTempC: 26,
  inletTempC: 22,
  outletTempC: 41,
  maxOperatingTempC: 35,
  rackCount: 16,

  // Waste Heat Recovery
  heatRecoveryEfficiencyPct: 62,
  heatExchangerEffectivenessPct: 78,
  recoveryCapacityKW: 160,
  thermalStorageCapacityKWh: 450,
  heatReuseDemandKW: 115,
  displacedHeatingFuelFactorKgPerKWh: 0.202,
  displacedHeatingCostPerKWh: 0.085,
  heatReuseAllocations: {
    buildingHeating: 30,
    waterPreheating: 20,
    industrialHeating: 15,
    domesticHotWater: 15,
    nearbyFacility: 12,
    thermalStorage: 8,
  },

  // Cooling
  coolingTech: 'hybrid',
  coolingEfficiencyOverride: null,
  coolingSystemCapacityKW: 320,
  pumpPowerFractionPct: 6.5,
  waterConsumptionRateLPerKWh: 0.62,

  // Circular Water Management
  initialFreshwaterSupplyLPerDay: 2400,
  waterCirculationRatePct: 86,
  recyclingEfficiencyPct: 82,
  treatmentEfficiencyPct: 91,
  evaporationLossPct: 16,
  leakageLossPct: 3.5,
  waterTreatmentCapacityLPerDay: 4200,
  reuseCapacityLPerDay: 3400,

  // Energy & Economics
  operatingHoursPerDay: 24,
  solarContributionKW: 45,
  renewableFractionPct: 24,
  auxiliaryPowerFractionPct: 7.5,
  electricityTariffPerKWh: 0.125,
  waterTariffPerCubicMeter: 2.8,
  gridCarbonIntensityKgPerKWh: 0.385,
  creditAvoidedHeatInNetCarbon: false,
};

export const DEFAULT_WEIGHTS: OptimizationWeights = {
  electricity: 0.25,
  water: 0.2,
  carbon: 0.25,
  cost: 0.15,
  unrecoveredHeat: 0.15,
};

export const DEFAULT_THRESHOLDS: AlertThresholds = {
  maxServerTempC: 32,
  minCoolingMarginPct: 12,
  maxPUE: 1.55,
  maxWaterLossPct: 22,
  minWaterReusePct: 50,
  minHeatRecoveryPct: 30,
  maxDailyFreshwaterL: 2500,
};

export const DEFAULT_UNITS: UnitSettings = {
  power: 'kW',
  temp: 'C',
  volume: 'L',
  currency: '$',
};

export interface CoolingTechSpec {
  tech: CoolingTechnology;
  label: string;
  shortLabel: string;
  description: string;
  baseCOP: number;
  basePumpFractionPct: number;
  baseWaterRateLPerKWh: number;
  ambientPenaltyPerC: number;
  outletTempBonusC: number;
  capexIndex: number;
  infrastructureNote: string;
  heatCaptureSuitability: number; // multiplier on recoverable grade
}

export const COOLING_TECH_SPECS: Record<CoolingTechnology, CoolingTechSpec> = {
  air: {
    tech: 'air',
    label: 'Conventional Air Cooling',
    shortLabel: 'Air',
    description: 'CRAC/CRAH computer room air handlers with hot-aisle containment.',
    baseCOP: 3.1,
    basePumpFractionPct: 3.2,
    baseWaterRateLPerKWh: 1.05,
    ambientPenaltyPerC: 0.045,
    outletTempBonusC: -4,
    capexIndex: 1,
    infrastructureNote: 'Lowest retrofit cost; suited for moderate rack densities (<12 kW/rack). High fan power and evaporative tower draw.',
    heatCaptureSuitability: 0.68,
  },
  hybrid: {
    tech: 'hybrid',
    label: 'Hybrid Air + Liquid Cooling',
    shortLabel: 'Hybrid',
    description: 'Rear-door heat exchangers or partial cold-plate loops combined with ambient air handling.',
    baseCOP: 4.5,
    basePumpFractionPct: 5.8,
    baseWaterRateLPerKWh: 0.62,
    ambientPenaltyPerC: 0.028,
    outletTempBonusC: 2,
    capexIndex: 2,
    infrastructureNote: 'Balanced retrofit path for mixed CPU/GPU halls (12–30 kW/rack). Enables mid-grade waste heat capture.',
    heatCaptureSuitability: 0.9,
  },
  direct_liquid: {
    tech: 'direct_liquid',
    label: 'Direct-to-Chip Liquid Cooling',
    shortLabel: 'Direct Liquid',
    description: 'Closed-loop cold plates mounted directly on high-TDP GPUs and CPUs via coolant distribution units.',
    baseCOP: 5.8,
    basePumpFractionPct: 7.4,
    baseWaterRateLPerKWh: 0.34,
    ambientPenaltyPerC: 0.018,
    outletTempBonusC: 9,
    capexIndex: 3,
    infrastructureNote: 'High heat capture grade (45–55 °C return fluid). Requires manifold plumbing, leak detection, and CDU skids.',
    heatCaptureSuitability: 1.08,
  },
  immersion: {
    tech: 'immersion',
    label: 'Single-Phase Immersion Cooling',
    shortLabel: 'Immersion',
    description: 'Server blades submerged in dielectric fluid tanks coupled to closed-loop plate heat exchangers.',
    baseCOP: 7.2,
    basePumpFractionPct: 8.6,
    baseWaterRateLPerKWh: 0.16,
    ambientPenaltyPerC: 0.012,
    outletTempBonusC: 12,
    capexIndex: 4,
    infrastructureNote: 'Lowest fan & water intensity and highest-grade heat recovery; requires tank racks, fluid servicing, and specialized floor loading.',
    heatCaptureSuitability: 1.15,
  },
};

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'normal',
    name: 'Normal Operation',
    category: 'Baseline',
    description: 'Standard mixed AI training and inference load under mild ambient conditions.',
    overrides: {},
  },
  {
    id: 'high_compute',
    name: 'High Computing Demand',
    category: 'Load Stress',
    description: 'Peak cluster training surge (+40 servers, 94% GPU utilization, 90% CPU utilization).',
    overrides: {
      serverCount: 200,
      gpuCount: 400,
      cpuUtilizationPct: 90,
      gpuUtilizationPct: 94,
    },
  },
  {
    id: 'high_ambient',
    name: 'High Ambient Temperature',
    category: 'Climate Stress',
    description: 'Summer heatwave scenario at 40 °C outside ambient and elevated inlet air.',
    overrides: {
      ambientTempC: 40,
      inletTempC: 27,
      outletTempC: 47,
      waterConsumptionRateLPerKWh: 0.85,
    },
  },
  {
    id: 'water_shortage',
    name: 'Water Shortage Event',
    category: 'Resource Risk',
    description: 'Municipal freshwater allocation cut by 55% requiring high circular reuse.',
    overrides: {
      initialFreshwaterSupplyLPerDay: 900,
      evaporationLossPct: 21,
      leakageLossPct: 4.5,
    },
  },
  {
    id: 'renewable_expansion',
    name: 'Renewable Energy Expansion',
    category: 'Decarbonization',
    description: 'Expanded 140 kW rooftop solar canopy paired with 55% green grid PPA.',
    overrides: {
      solarContributionKW: 140,
      renewableFractionPct: 55,
      gridCarbonIntensityKgPerKWh: 0.24,
    },
  },
  {
    id: 'improved_heat_recovery',
    name: 'Improved Heat Recovery',
    category: 'Thermal Circularity',
    description: 'Upgraded plate heat exchangers connected to a 190 kW district heating loop.',
    overrides: {
      heatRecoveryEfficiencyPct: 84,
      heatExchangerEffectivenessPct: 89,
      recoveryCapacityKW: 260,
      heatReuseDemandKW: 190,
      thermalStorageCapacityKWh: 900,
    },
  },
  {
    id: 'cooling_replacement',
    name: 'Cooling Tech Replacement',
    category: 'Retrofit',
    description: 'Full transition from hybrid/air handling to direct-to-chip liquid cooling.',
    overrides: {
      coolingTech: 'direct_liquid',
      coolingSystemCapacityKW: 380,
      outletTempC: 49,
      waterConsumptionRateLPerKWh: 0.34,
      heatRecoveryEfficiencyPct: 76,
    },
  },
  {
    id: 'max_circularity',
    name: 'Maximum Circular Recovery',
    category: 'Target State',
    description: 'Immersion cooling, 94% water loop circulation, high heat reuse, and strong renewables.',
    overrides: {
      coolingTech: 'immersion',
      coolingSystemCapacityKW: 420,
      outletTempC: 52,
      heatRecoveryEfficiencyPct: 88,
      heatExchangerEffectivenessPct: 91,
      recoveryCapacityKW: 280,
      heatReuseDemandKW: 205,
      waterCirculationRatePct: 95,
      recyclingEfficiencyPct: 92,
      treatmentEfficiencyPct: 96,
      evaporationLossPct: 6,
      leakageLossPct: 1.5,
      solarContributionKW: 120,
      renewableFractionPct: 50,
    },
  },
];

export interface IndustryBenchmark {
  metric: string;
  unit: string;
  referenceValue: string;
  source: string;
  classification: 'External Standard' | 'Industry Survey' | 'HEATLOOP Model';
  applicability: string;
}

export const INDUSTRY_BENCHMARKS: IndustryBenchmark[] = [
  {
    metric: 'PUE (Global Average)',
    unit: 'ratio',
    referenceValue: '1.56',
    source: 'Uptime Institute Global Data Center Survey (2024)',
    classification: 'Industry Survey',
    applicability: 'Multi-tenant & enterprise facilities worldwide; lower is better (1.00 theoretical floor).',
  },
  {
    metric: 'PUE (Best Practice Target)',
    unit: 'ratio',
    referenceValue: '≤ 1.25',
    source: 'EU Code of Conduct for Data Centre Energy Efficiency',
    classification: 'External Standard',
    applicability: 'Modern hyperscale or liquid-cooled facilities operating in temperate climates.',
  },
  {
    metric: 'WUE (Average Evaporative Site)',
    unit: 'L/kWh',
    referenceValue: '1.80',
    source: 'The Green Grid / Industry Literature Baseline',
    classification: 'Industry Survey',
    applicability: 'Site-level evaporative cooling water per kWh IT energy; excludes upstream grid water.',
  },
  {
    metric: 'WUE (Circular / Liquid Target)',
    unit: 'L/kWh',
    referenceValue: '≤ 0.45',
    source: 'EU Climate Neutral Data Centre Pact Reference',
    classification: 'External Standard',
    applicability: 'Closed-loop direct liquid or immersion facilities with water reclamation.',
  },
  {
    metric: 'Recommended Server Inlet Temp',
    unit: '°C',
    referenceValue: '18 – 27 °C',
    source: 'ASHRAE TC 9.9 Thermal Guidelines (Class A1–A4 Recommended)',
    classification: 'External Standard',
    applicability: 'Continuous air inlet envelope; higher temperatures permitted for liquid-cooled cold plates.',
  },
  {
    metric: 'Heat Reuse Share',
    unit: '%',
    referenceValue: '≥ 25%',
    source: 'HEATLOOP Circularity Engineering Threshold',
    classification: 'HEATLOOP Model',
    applicability: 'Fraction of total IT waste heat actually utilized by connected thermal off-takers.',
  },
  {
    metric: 'Water Reuse Ratio',
    unit: '%',
    referenceValue: '≥ 60%',
    source: 'HEATLOOP Circularity Engineering Threshold',
    classification: 'HEATLOOP Model',
    applicability: 'Reclaimed treated return water replacing raw freshwater top-up.',
  },
];
