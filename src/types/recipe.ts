export type DietPref = "veg" | "eggetarian" | "non-veg" | "jain";
export type CookingStyle = "homeStyle" | "restaurantRich" | "lowOil";
export type CardTint = "peach" | "mint" | "sky" | "saffron";

export type StoreCategory =
  | "masalas"
  | "grains"
  | "dairy"
  | "veggies"
  | "oils"
  | "frozen"
  | "custom";

export type BaseUnit = "g" | "ml" | "pcs";
export type ReconciliationStatus = "sufficient" | "insufficient" | "missing";

export interface KitchenInventoryItem {
  id: string;
  name: string;
  category: StoreCategory;
  qtyRemaining: number;
  unit: BaseUnit;
  lowThreshold: number;
  defaultPackQty: number;
  instamartQuery: string;
  estimatedPrice: number;
  lastUpdatedAt: number;
}

export interface RecipeIngredient {
  id: string;
  name: string;
  baseQty: number;
  unit: "g" | "ml" | "pcs" | "tsp" | "tbsp" | "bunch";
  isPantryStaple: boolean;
  scalingCurve: "linear" | "sublinear";
  richnessRole?: "protein" | "fat" | "dairy" | "spice" | "base";
  instamartQuery: string;
  estimatedPrice: number;
  packLabel: string;
  substitutes: string[];
}

export interface RecipeStep {
  stepNumber: number;
  title: string;
  instruction: string;
  timerSeconds?: number;
  timerLabel?: string;
  whistles?: number;
  highlightedIngredients: string[];
}

export type SosIssue =
  | "too-spicy"
  | "too-salty"
  | "watery"
  | "curd-split"
  | "burned-tadka"
  | "missing-item";

export interface SosFix {
  issue: SosIssue;
  label: string;
  headline: string;
  steps: string[];
  emergencyQuery: string;
  emergencyLabel: string;
}

export interface Recipe {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  cuisine: "North Indian" | "South Indian" | "Maharashtrian" | "Bengali" | "Indo-Chinese" | "Street Food" | "Dessert";
  diet: DietPref;
  prepMinutes: number;
  cookMinutes: number;
  rating: number;
  ratingCount: string;
  baseServings: number;
  macrosPerServing: {
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
  tags: string[];
  cardTint: CardTint;
  imageUrl: string;
  isHero?: boolean;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  sosFixes: SosFix[];
}

export interface KitchenProfile {
  onboarded: boolean;
  diet: DietPref;
  householdSize: number;
  householdPreset: "Bachelor" | "Couple" | "Family" | "Hostel";
  appliances: string[];
  pantryStaples: string[];
  inventory: KitchenInventoryItem[];
  fridgeItems: string[];
  savedIds: string[];
  recentIds: string[];
  isPro: boolean;
  dishesCooked: number;
  savedRupees: number;
  streakDays: number;
  householdMembers: string[];
}

export interface CartSkuVariant {
  spinId: string;
  displayName: string;
  brandName: string;
  quantityDescription: string;
  offerPrice: number;
  mrp: number;
  imageUrl: string;
  inStock: boolean;
  isPartnerBrand?: boolean;
}

export interface CartMatchItem {
  ingredientId: string;
  ingredientName: string;
  neededQtyLabel: string;
  reasonTag?: string;
  outOfStock?: boolean;
  selected: CartSkuVariant;
  alternatives: CartSkuVariant[];
  quantity: number;
  isLiveMcp: boolean;
}

export interface ActiveTimer {
  id: string;
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  accent: "orange" | "cyan";
}

export interface PlannedDishIngredient {
  id: string;
  name: string;
  qty: number;
  unit: BaseUnit;
}

export interface PlannedSlot {
  id: string;
  slot: "Breakfast" | "Lunch" | "Dinner";
  title: string;
  sides: string[];
  recipeId?: string;
  imageUrl?: string;
  ingredients: PlannedDishIngredient[];
  checkedMade: boolean;
}

export interface MealPlanDay {
  dayKey: string;
  dayName: string;
  dateNum: string;
  slots: PlannedSlot[];
  checkedInAt?: number;
}
