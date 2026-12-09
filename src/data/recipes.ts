import type { MealPlanDay, PlannedDishIngredient, Recipe } from "@/types/recipe";
import { toBaseQuantity } from "@/lib/scaler";
import { RECIPES_PART_1 } from "./recipesPart1";
import { RECIPES_PART_2 } from "./recipesPart2";

export const RECIPES: Recipe[] = [...RECIPES_PART_1, ...RECIPES_PART_2];

export const CATEGORIES = [
  "All",
  "15-Min Meals",
  "High-Protein",
  "One-Pot",
  "South Indian",
  "Biryani",
  "No Onion-Garlic",
  "Street Food",
] as const;

export const DEFAULT_PANTRY_STAPLES = [
  "Salt",
  "Haldi (Turmeric)",
  "Jeera (Cumin)",
  "Cooking Oil",
  "Ghee",
  "Kashmiri Chilli",
  "Ginger Garlic Paste",
  "Onions",
];

export const COMMON_FRIDGE_LEFTOVERS = [
  "Malai Paneer",
  "Hybrid Tomatoes",
  "Fresh Cream",
  "Thick Curd",
  "Potatoes",
  "Fresh Spinach",
  "Green Capsicum",
  "Boneless Chicken",
  "Basmati Rice",
  "Hakka Noodles",
];

export function recipeToPlannedIngredients(rec: Recipe): PlannedDishIngredient[] {
  return rec.ingredients.map((ing) => {
    const b = toBaseQuantity(ing.baseQty, ing.unit);
    return {
      id: `pi_${ing.id}`,
      name: ing.name,
      qty: b.amount,
      unit: b.unit,
    };
  });
}

export const INITIAL_WEEKLY_PLAN: MealPlanDay[] = [
  {
    dayKey: "mon",
    dayName: "Mon",
    dateNum: "14",
    slots: [
      {
        id: "mon-b",
        slot: "Breakfast",
        title: "Crispy Masala Dosa",
        sides: ["Coconut Chutney", "Sambar"],
        recipeId: "crispy-masala-dosa",
        imageUrl: "/images/masala_dosa.png",
        ingredients: [
          { id: "m-b1", name: "Fresh Dosa Batter", qty: 500, unit: "g" },
          { id: "m-b2", name: "Potatoes", qty: 300, unit: "g" },
          { id: "m-b3", name: "Onions", qty: 2, unit: "pcs" },
          { id: "m-b4", name: "Amul Cow Ghee", qty: 30, unit: "ml" },
          { id: "m-b5", name: "Tata Salt", qty: 10, unit: "g" },
        ],
        checkedMade: true,
      },
      {
        id: "mon-l",
        slot: "Lunch",
        title: "Dal Tadka & Bhindi Masala",
        sides: ["Phulka Roti", "Cucumber Raita"],
        recipeId: "dal-tadka-bhindi",
        imageUrl: "/images/chana_masala.png",
        ingredients: [
          { id: "m-l1", name: "Toor Dal", qty: 200, unit: "g" },
          { id: "m-l2", name: "Fresh Bhindi (Okra)", qty: 250, unit: "g" },
          { id: "m-l3", name: "Whole Wheat Atta", qty: 250, unit: "g" },
          { id: "m-l4", name: "Cooking Oil", qty: 30, unit: "ml" },
        ],
        checkedMade: true,
      },
      {
        id: "mon-d",
        slot: "Dinner",
        title: "Creamy Paneer Lababdar",
        sides: ["Jeera Rice", "Onion Salad"],
        recipeId: "paneer-lababdar",
        imageUrl: "/images/paneer_butter_masala.png",
        ingredients: [
          { id: "m-d1", name: "Malai Paneer", qty: 250, unit: "g" },
          { id: "m-d2", name: "Hybrid Tomatoes", qty: 300, unit: "g" },
          { id: "m-d3", name: "Aged Basmati Rice", qty: 250, unit: "g" },
          { id: "m-d4", name: "Amul Fresh Cream", qty: 100, unit: "ml" },
        ],
        checkedMade: true,
      },
    ],
  },
  {
    dayKey: "tue",
    dayName: "Tue",
    dateNum: "15",
    slots: [
      {
        id: "tue-b",
        slot: "Breakfast",
        title: "Kanda Poha & Peanuts",
        sides: ["Ginger Chai", "Sev"],
        recipeId: "kanda-poha-peanuts",
        imageUrl: "/images/kanda_poha.png",
        ingredients: [
          { id: "t-b1", name: "Thick Poha", qty: 200, unit: "g" },
          { id: "t-b2", name: "Raw Peanuts", qty: 50, unit: "g" },
          { id: "t-b3", name: "Onions", qty: 2, unit: "pcs" },
          { id: "t-b4", name: "Fresh Milk", qty: 250, unit: "ml" },
        ],
        checkedMade: true,
      },
      {
        id: "tue-l",
        slot: "Lunch",
        title: "Dal Tadka & Aloo Jeera",
        sides: ["Steamed Rice", "Papad"],
        recipeId: "dal-tadka-bhindi",
        imageUrl: "/images/chana_masala.png",
        ingredients: [
          { id: "t-l1", name: "Toor Dal", qty: 200, unit: "g" },
          { id: "t-l2", name: "Potatoes", qty: 300, unit: "g" },
          { id: "t-l3", name: "Aged Basmati Rice", qty: 200, unit: "g" },
          { id: "t-l4", name: "Haldi (Turmeric Powder)", qty: 5, unit: "g" },
        ],
        checkedMade: true,
      },
      {
        id: "tue-d",
        slot: "Dinner",
        title: "Grilled Chicken Tikka Bowl",
        sides: ["Mint Curd Dip"],
        recipeId: "grilled-chicken-tikka-bowl",
        imageUrl: "/images/spicy_garlic_prawns.png",
        ingredients: [
          { id: "t-d1", name: "Boneless Chicken Breast", qty: 350, unit: "g" },
          { id: "t-d2", name: "Thick Curd (Dahi)", qty: 150, unit: "g" },
          { id: "t-d3", name: "Aged Basmati Rice", qty: 200, unit: "g" },
        ],
        checkedMade: true,
      },
    ],
  },
  {
    dayKey: "wed",
    dayName: "Wed",
    dateNum: "16",
    slots: [
      {
        id: "wed-b",
        slot: "Breakfast",
        title: "Crispy Masala Dosa",
        sides: ["Tomato Chutney"],
        recipeId: "crispy-masala-dosa",
        imageUrl: "/images/masala_dosa.png",
        ingredients: [
          { id: "w-b1", name: "Fresh Dosa Batter", qty: 500, unit: "g" },
          { id: "w-b2", name: "Potatoes", qty: 250, unit: "g" },
        ],
        checkedMade: true,
      },
      {
        id: "wed-l",
        slot: "Lunch",
        title: "Creamy Palak Paneer",
        sides: ["Roti", "Boondi Raita"],
        recipeId: "creamy-palak-paneer",
        imageUrl: "/images/palak_paneer.png",
        ingredients: [
          { id: "w-l1", name: "Fresh Spinach (Palak)", qty: 300, unit: "g" },
          { id: "w-l2", name: "Malai Paneer", qty: 250, unit: "g" },
          { id: "w-l3", name: "Whole Wheat Atta", qty: 250, unit: "g" },
        ],
        checkedMade: true,
      },
      {
        id: "wed-d",
        slot: "Dinner",
        title: "Hyderabadi Biryani",
        sides: ["Mirchi Ka Salan", "Onion Raita"],
        recipeId: "hyderabadi-biryani",
        imageUrl: "/images/hyderabadi_biryani.png",
        ingredients: [
          { id: "w-d1", name: "Aged Basmati Rice", qty: 400, unit: "g" },
          { id: "w-d2", name: "Boneless Chicken Breast", qty: 500, unit: "g" },
          { id: "w-d3", name: "Thick Curd (Dahi)", qty: 150, unit: "g" },
        ],
        checkedMade: true,
      },
    ],
  },
  {
    dayKey: "thu",
    dayName: "Thu",
    dateNum: "17",
    slots: [
      { id: "thu-b", slot: "Breakfast", title: "Kanda Poha & Peanuts", sides: ["Masala Chai"], recipeId: "kanda-poha-peanuts", imageUrl: "/images/kanda_poha.png", ingredients: [{ id: "th-b1", name: "Thick Poha", qty: 200, unit: "g" }, { id: "th-b2", name: "Raw Peanuts", qty: 40, unit: "g" }], checkedMade: true },
      { id: "thu-l", slot: "Lunch", title: "Jain Jeera Kela & Dal", sides: ["Phulka Roti"], recipeId: "jain-dal-aloo-jeera", imageUrl: "/images/jeera_aloo.png", ingredients: [{ id: "th-l1", name: "Yellow Moong Dal", qty: 150, unit: "g" }, { id: "th-l2", name: "Green Raw Banana", qty: 300, unit: "g" }], checkedMade: true },
      { id: "thu-d", slot: "Dinner", title: "Chilli Garlic Noodles", sides: ["Veg Manchurian"], recipeId: "chilli-garlic-noodles", imageUrl: "/images/chilli_garlic_noodles.png", ingredients: [{ id: "th-d1", name: "Hakka Noodles", qty: 200, unit: "g" }, { id: "th-d2", name: "Green Capsicum", qty: 1, unit: "pcs" }], checkedMade: true },
    ],
  },
  {
    dayKey: "fri",
    dayName: "Fri",
    dateNum: "18",
    slots: [
      { id: "fri-b", slot: "Breakfast", title: "Crispy Masala Dosa", sides: ["Coconut Chutney"], recipeId: "crispy-masala-dosa", imageUrl: "/images/masala_dosa.png", ingredients: [{ id: "fr-b1", name: "Fresh Dosa Batter", qty: 500, unit: "g" }], checkedMade: true },
      { id: "fri-l", slot: "Lunch", title: "Creamy Palak Paneer", sides: ["Jeera Rice"], recipeId: "creamy-palak-paneer", imageUrl: "/images/palak_paneer.png", ingredients: [{ id: "fr-l1", name: "Fresh Spinach (Palak)", qty: 300, unit: "g" }, { id: "fr-l2", name: "Malai Paneer", qty: 250, unit: "g" }], checkedMade: true },
      { id: "fri-d", slot: "Dinner", title: "Smoky Butter Chicken", sides: ["Garlic Naan"], recipeId: "smoky-butter-chicken", imageUrl: "/images/butter_chicken.png", ingredients: [{ id: "fr-d1", name: "Boneless Chicken Breast", qty: 500, unit: "g" }, { id: "fr-d2", name: "Hybrid Tomatoes", qty: 400, unit: "g" }], checkedMade: true },
    ],
  },
  {
    dayKey: "sat",
    dayName: "Sat",
    dateNum: "19",
    slots: [
      { id: "sat-b", slot: "Breakfast", title: "Kanda Poha & Peanuts", sides: ["Sev"], recipeId: "kanda-poha-peanuts", imageUrl: "/images/kanda_poha.png", ingredients: [{ id: "sa-b1", name: "Thick Poha", qty: 200, unit: "g" }], checkedMade: true },
      { id: "sat-l", slot: "Lunch", title: "Mumbai Pav Bhaji", sides: ["Masala Chaas"], recipeId: "mumbai-pav-bhaji", imageUrl: "/images/pav_bhaji.png", ingredients: [{ id: "sa-l1", name: "Potatoes", qty: 350, unit: "g" }, { id: "sa-l2", name: "Amul Butter", qty: 80, unit: "g" }], checkedMade: true },
      { id: "sat-d", slot: "Dinner", title: "Hyderabadi Biryani", sides: ["Raita"], recipeId: "hyderabadi-biryani", imageUrl: "/images/hyderabadi_biryani.png", ingredients: [{ id: "sa-d1", name: "Aged Basmati Rice", qty: 400, unit: "g" }], checkedMade: true },
    ],
  },
  {
    dayKey: "sun",
    dayName: "Sun",
    dateNum: "20",
    slots: [
      { id: "sun-b", slot: "Breakfast", title: "Crispy Masala Dosa", sides: ["Sambar"], recipeId: "crispy-masala-dosa", imageUrl: "/images/masala_dosa.png", ingredients: [{ id: "su-b1", name: "Fresh Dosa Batter", qty: 600, unit: "g" }], checkedMade: true },
      { id: "sun-l", slot: "Lunch", title: "Creamy Paneer Lababdar", sides: ["Naan", "Salad"], recipeId: "paneer-lababdar", imageUrl: "/images/paneer_butter_masala.png", ingredients: [{ id: "su-l1", name: "Malai Paneer", qty: 250, unit: "g" }], checkedMade: true },
      { id: "sun-d", slot: "Dinner", title: "Eggless Kadhai Brownie", sides: ["Vanilla Ice Cream"], recipeId: "double-choc-eggless-brownie", imageUrl: "/images/double_chocolate_brownies.png", ingredients: [{ id: "su-d1", name: "Amul Butter", qty: 75, unit: "g" }], checkedMade: true },
    ],
  },
];
