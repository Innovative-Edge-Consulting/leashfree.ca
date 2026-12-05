// OVMA 2026–27 Ontario benchmark inputs. Optional tiers are planning assumptions.
export const ovmaCanineCostSource = "https://www.ovma.org/getmedia/0be8d20a-759e-47b9-9b16-1607903774fe/OVMA-CostofCare-Canine.pdf";

const calculatorData = {
  adultDogBaseCosts: {
    vetRoutine: 2202,
    food: 1452,
    insurance: 1172,
    essentials: 142,
    licence: 25
  },
  puppyFirstYearBaseCosts: {
    veterinaryCare: 2262,
    nutrition: 866,
    obedienceClasses: 565,
    licence: 25,
    insurance: 977
  },
  sizeFoodMultipliers: {
    small: 0.72,
    medium: 1,
    large: 1.25,
    giant: 1.55
  },
  sizeInsuranceMultipliers: {
    small: 0.9,
    medium: 1,
    large: 1.12,
    giant: 1.25
  },
  sizeCareMultipliers: {
    small: 0.85,
    medium: 1,
    large: 1.12,
    giant: 1.25
  },
  lifeStageVetMultipliers: {
    adult: 1,
    senior: 1.35
  },
  lifeStageInsuranceMultipliers: {
    adult: 1,
    senior: 1.45
  },
  foodTierMultipliers: {
    budget: 0.72,
    standard: 1,
    premium: 1.35,
    fresh: 1.85,
    prescription: 1.65
  },
  insuranceOptionMultipliers: {
    none: 0,
    basic: 0.55,
    standard: 1,
    premium: 1.35,
    unsure: 1
  },
  groomingAnnual: {
    low: 120,
    moderate: 520,
    high: 980,
    unsure: 360
  },
  trainingAnnual: {
    none: 0,
    occasional: 300,
    regular: 900,
    behaviour: 1800
  },
  careServicesAnnual: {
    none: 0,
    occasional: 600,
    regular: 2400,
    frequent: 5200
  },
  startupCosts: {
    none: 0,
    basic: 350,
    fuller: 700
  }
};

const multiplier = (group, key) => calculatorData[group][key] ?? 1;
const total = (rows) => Object.values(rows).reduce((sum, value) => sum + value, 0);

export function calculateDogCosts({
  lifeStage = "adult",
  size = "medium",
  foodTier = "standard",
  insurance = "standard",
  grooming = "moderate",
  training = "none",
  careServices = "none",
  startup = "none",
  emergencyFund = 0
} = {}) {
  const isPuppy = lifeStage === "puppy";
  const ongoingStage = isPuppy ? "adult" : lifeStage;
  const base = calculatorData.adultDogBaseCosts;
  const puppy = calculatorData.puppyFirstYearBaseCosts;
  const foodFactor = multiplier("sizeFoodMultipliers", size) * multiplier("foodTierMultipliers", foodTier);
  const insuranceFactor = (calculatorData.insuranceOptionMultipliers[insurance] ?? 0) * multiplier("sizeInsuranceMultipliers", size);
  const startupCost = calculatorData.startupCosts[startup] ?? 0;
  const costs = {
    "Food": base.food * foodFactor,
    "Routine veterinary care": base.vetRoutine * multiplier("lifeStageVetMultipliers", ongoingStage),
    "Pet insurance": base.insurance * insuranceFactor * multiplier("lifeStageInsuranceMultipliers", ongoingStage),
    "Essentials and toys": base.essentials,
    "Licence planning amount": base.licence,
    "Grooming": calculatorData.groomingAnnual[grooming] ?? calculatorData.groomingAnnual.unsure,
    "Training": calculatorData.trainingAnnual[training] ?? 0,
    "Walking, daycare, or boarding": (calculatorData.careServicesAnnual[careServices] ?? 0) * multiplier("sizeCareMultipliers", size),
    "Emergency fund reserve": emergencyFund
  };
  const firstYearCosts = {
    ...costs,
    ...(isPuppy ? {
      "Food": puppy.nutrition * foodFactor,
      "Routine veterinary care": puppy.veterinaryCare,
      "Pet insurance": puppy.insurance * insuranceFactor,
      // Use the selected starter bundle as the puppy's supplies allowance, not an extra charge.
      "Essentials and toys": 0,
      "Licence planning amount": puppy.licence,
      "Training": training === "occasional" ? puppy.obedienceClasses : costs.Training
    } : {}),
    "One-time starter supplies": startupCost
  };
  const recurringAnnual = total(costs);
  const firstYear = total(firstYearCosts);
  return {
    costs, firstYearCosts, lifeStage, size, foodTier, insurance, grooming,
    training, careServices, startupCost, emergencyFund, recurringAnnual, firstYear,
    tenYear: firstYear + recurringAnnual * 9,
    fifteenYear: firstYear + recurringAnnual * 14
  };
}
