import type { BaseUnit, KitchenInventoryItem, StoreCategory } from "@/types/recipe";

export interface StoreCatalogItem {
  id: string;
  name: string;
  category: StoreCategory;
  unit: BaseUnit;
  defaultPackQty: number;
  lowThreshold: number;
  instamartQuery: string;
  estimatedPrice: number;
}

export const STORE_CATEGORIES: { id: StoreCategory | "all" | "low"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "low", label: "Low Stock" },
  { id: "masalas", label: "Masalas" },
  { id: "grains", label: "Dals & Rice" },
  { id: "dairy", label: "Dairy" },
  { id: "veggies", label: "Veggies" },
  { id: "oils", label: "Oils & Salt" },
  { id: "frozen", label: "Frozen & Meat" },
];

export const VIRTUAL_STORE_CATALOG: StoreCatalogItem[] = [
  // Masalas & Spices
  { id: "vs-haldi", name: "Haldi (Turmeric Powder)", category: "masalas", unit: "g", defaultPackQty: 200, lowThreshold: 30, instamartQuery: "Everest Turmeric Powder", estimatedPrice: 52 },
  { id: "vs-mirch", name: "Kashmiri Red Chilli", category: "masalas", unit: "g", defaultPackQty: 100, lowThreshold: 25, instamartQuery: "Everest Kashmiri Mirch", estimatedPrice: 68 },
  { id: "vs-jeera", name: "Jeera (Cumin Seeds)", category: "masalas", unit: "g", defaultPackQty: 200, lowThreshold: 30, instamartQuery: "Tata Sampann Cumin", estimatedPrice: 85 },
  { id: "vs-garam", name: "Garam Masala", category: "masalas", unit: "g", defaultPackQty: 100, lowThreshold: 20, instamartQuery: "Everest Garam Masala", estimatedPrice: 78 },
  { id: "vs-dhania", name: "Dhania (Coriander Powder)", category: "masalas", unit: "g", defaultPackQty: 200, lowThreshold: 30, instamartQuery: "Coriander Powder", estimatedPrice: 55 },
  { id: "vs-kasuri", name: "Kasuri Methi", category: "masalas", unit: "g", defaultPackQty: 25, lowThreshold: 10, instamartQuery: "Catch Kasuri Methi", estimatedPrice: 47 },
  { id: "vs-hing", name: "Hing (Asafoetida)", category: "masalas", unit: "g", defaultPackQty: 50, lowThreshold: 10, instamartQuery: "LG Hing", estimatedPrice: 75 },
  { id: "vs-pavbhaji", name: "Pav Bhaji Masala", category: "masalas", unit: "g", defaultPackQty: 50, lowThreshold: 15, instamartQuery: "Everest Pav Bhaji Masala", estimatedPrice: 45 },
  { id: "vs-mustard", name: "Mustard Seeds (Rai)", category: "masalas", unit: "g", defaultPackQty: 100, lowThreshold: 20, instamartQuery: "Mustard Seeds", estimatedPrice: 35 },

  // Dals, Rice, Sugar & Flours
  { id: "vs-basmati", name: "Aged Basmati Rice", category: "grains", unit: "g", defaultPackQty: 5000, lowThreshold: 500, instamartQuery: "India Gate Basmati Rice", estimatedPrice: 135 },
  { id: "vs-toor", name: "Toor Dal", category: "grains", unit: "g", defaultPackQty: 1000, lowThreshold: 250, instamartQuery: "Tata Sampann Toor Dal", estimatedPrice: 95 },
  { id: "vs-moong", name: "Yellow Moong Dal", category: "grains", unit: "g", defaultPackQty: 500, lowThreshold: 150, instamartQuery: "Moong Dal", estimatedPrice: 88 },
  { id: "vs-atta", name: "Whole Wheat Atta", category: "grains", unit: "g", defaultPackQty: 5000, lowThreshold: 500, instamartQuery: "Aashirvaad Atta", estimatedPrice: 65 },
  { id: "vs-poha", name: "Thick Poha", category: "grains", unit: "g", defaultPackQty: 500, lowThreshold: 150, instamartQuery: "Thick Poha", estimatedPrice: 45 },
  { id: "vs-sugar", name: "Sugar", category: "grains", unit: "g", defaultPackQty: 5000, lowThreshold: 400, instamartQuery: "Sugar 1kg", estimatedPrice: 54 },
  { id: "vs-hakka", name: "Hakka Noodles", category: "grains", unit: "g", defaultPackQty: 150, lowThreshold: 100, instamartQuery: "Chings Hakka Noodles", estimatedPrice: 35 },
  { id: "vs-peanuts", name: "Raw Peanuts", category: "grains", unit: "g", defaultPackQty: 200, lowThreshold: 50, instamartQuery: "Raw Peanuts", estimatedPrice: 48 },

  // Dairy & Paneer
  { id: "vs-paneer", name: "Malai Paneer", category: "dairy", unit: "g", defaultPackQty: 200, lowThreshold: 100, instamartQuery: "Milky Mist Malai Paneer", estimatedPrice: 98 },
  { id: "vs-cream", name: "Amul Fresh Cream", category: "dairy", unit: "ml", defaultPackQty: 250, lowThreshold: 50, instamartQuery: "Amul Fresh Cream", estimatedPrice: 68 },
  { id: "vs-butter", name: "Amul Butter", category: "dairy", unit: "g", defaultPackQty: 100, lowThreshold: 30, instamartQuery: "Amul Butter", estimatedPrice: 58 },
  { id: "vs-curd", name: "Thick Curd (Dahi)", category: "dairy", unit: "g", defaultPackQty: 400, lowThreshold: 100, instamartQuery: "Amul Masti Dahi", estimatedPrice: 35 },
  { id: "vs-milk", name: "Fresh Milk", category: "dairy", unit: "ml", defaultPackQty: 500, lowThreshold: 200, instamartQuery: "Nandini Milk 500ml", estimatedPrice: 28 },

  // Fresh Veggies & Herbs
  { id: "vs-tomato", name: "Hybrid Tomatoes", category: "veggies", unit: "g", defaultPackQty: 500, lowThreshold: 150, instamartQuery: "Fresh Hybrid Tomatoes", estimatedPrice: 32 },
  { id: "vs-onion", name: "Onions", category: "veggies", unit: "pcs", defaultPackQty: 8, lowThreshold: 2, instamartQuery: "Fresh Onion", estimatedPrice: 40 },
  { id: "vs-potato", name: "Potatoes", category: "veggies", unit: "g", defaultPackQty: 1000, lowThreshold: 250, instamartQuery: "Fresh Potato", estimatedPrice: 30 },
  { id: "vs-capsicum", name: "Green Capsicum", category: "veggies", unit: "pcs", defaultPackQty: 2, lowThreshold: 1, instamartQuery: "Green Capsicum", estimatedPrice: 25 },
  { id: "vs-spinach", name: "Fresh Spinach (Palak)", category: "veggies", unit: "g", defaultPackQty: 250, lowThreshold: 100, instamartQuery: "Fresh Palak Spinach", estimatedPrice: 32 },
  { id: "vs-bhindi", name: "Fresh Bhindi (Okra)", category: "veggies", unit: "g", defaultPackQty: 250, lowThreshold: 100, instamartQuery: "Fresh Bhindi Lady Finger", estimatedPrice: 35 },
  { id: "vs-coriander", name: "Fresh Coriander", category: "veggies", unit: "g", defaultPackQty: 100, lowThreshold: 30, instamartQuery: "Fresh Coriander", estimatedPrice: 15 },
  { id: "vs-curry", name: "Curry Leaves", category: "veggies", unit: "g", defaultPackQty: 50, lowThreshold: 15, instamartQuery: "Fresh Curry Leaves", estimatedPrice: 12 },
  { id: "vs-mint", name: "Fresh Mint Leaves", category: "veggies", unit: "g", defaultPackQty: 50, lowThreshold: 15, instamartQuery: "Fresh Mint Leaves", estimatedPrice: 15 },

  // Oils, Ghee & Condiments
  { id: "vs-oil", name: "Cooking Oil", category: "oils", unit: "ml", defaultPackQty: 1000, lowThreshold: 150, instamartQuery: "Sunflower Oil 1L", estimatedPrice: 130 },
  { id: "vs-ghee", name: "Amul Cow Ghee", category: "oils", unit: "ml", defaultPackQty: 500, lowThreshold: 60, instamartQuery: "Amul Cow Ghee", estimatedPrice: 280 },
  { id: "vs-salt", name: "Tata Salt", category: "oils", unit: "g", defaultPackQty: 1000, lowThreshold: 150, instamartQuery: "Tata Salt", estimatedPrice: 28 },
  { id: "vs-ggpaste", name: "Ginger Garlic Paste", category: "oils", unit: "g", defaultPackQty: 200, lowThreshold: 40, instamartQuery: "Ginger Garlic Paste", estimatedPrice: 45 },
  { id: "vs-soy", name: "Dark Soy Sauce", category: "oils", unit: "ml", defaultPackQty: 200, lowThreshold: 30, instamartQuery: "Dark Soy Sauce", estimatedPrice: 65 },

  // Frozen & Meat
  { id: "vs-chicken", name: "Boneless Chicken Breast", category: "frozen", unit: "g", defaultPackQty: 500, lowThreshold: 150, instamartQuery: "Boneless Chicken Breast", estimatedPrice: 185 },
  { id: "vs-peas", name: "Frozen Green Peas", category: "frozen", unit: "g", defaultPackQty: 500, lowThreshold: 100, instamartQuery: "Safal Frozen Green Peas", estimatedPrice: 95 },
  { id: "vs-batter", name: "Fresh Dosa Batter", category: "frozen", unit: "g", defaultPackQty: 1000, lowThreshold: 250, instamartQuery: "iD Fresh Idli Dosa Batter", estimatedPrice: 85 },
];

export const INITIAL_CUPBOARD_INVENTORY: KitchenInventoryItem[] = [
  { id: "vs-salt", name: "Tata Salt", category: "oils", qtyRemaining: 850, unit: "g", lowThreshold: 150, defaultPackQty: 1000, instamartQuery: "Tata Salt", estimatedPrice: 28, lastUpdatedAt: Date.now() },
  { id: "vs-haldi", name: "Haldi (Turmeric Powder)", category: "masalas", qtyRemaining: 160, unit: "g", lowThreshold: 30, defaultPackQty: 200, instamartQuery: "Everest Turmeric Powder", estimatedPrice: 52, lastUpdatedAt: Date.now() },
  { id: "vs-mirch", name: "Kashmiri Red Chilli", category: "masalas", qtyRemaining: 80, unit: "g", lowThreshold: 25, defaultPackQty: 100, instamartQuery: "Everest Kashmiri Mirch", estimatedPrice: 68, lastUpdatedAt: Date.now() },
  { id: "vs-jeera", name: "Jeera (Cumin Seeds)", category: "masalas", qtyRemaining: 150, unit: "g", lowThreshold: 30, defaultPackQty: 200, instamartQuery: "Tata Sampann Cumin", estimatedPrice: 85, lastUpdatedAt: Date.now() },
  { id: "vs-oil", name: "Cooking Oil", category: "oils", qtyRemaining: 750, unit: "ml", lowThreshold: 150, defaultPackQty: 1000, instamartQuery: "Sunflower Oil 1L", estimatedPrice: 130, lastUpdatedAt: Date.now() },
  { id: "vs-ghee", name: "Amul Cow Ghee", category: "oils", qtyRemaining: 320, unit: "ml", lowThreshold: 60, defaultPackQty: 500, instamartQuery: "Amul Cow Ghee", estimatedPrice: 280, lastUpdatedAt: Date.now() },
  { id: "vs-ggpaste", name: "Ginger Garlic Paste", category: "oils", qtyRemaining: 140, unit: "g", lowThreshold: 40, defaultPackQty: 200, instamartQuery: "Ginger Garlic Paste", estimatedPrice: 45, lastUpdatedAt: Date.now() },
  { id: "vs-onion", name: "Onions", category: "veggies", qtyRemaining: 6, unit: "pcs", lowThreshold: 2, defaultPackQty: 8, instamartQuery: "Fresh Onion", estimatedPrice: 40, lastUpdatedAt: Date.now() },
  { id: "vs-sugar", name: "Sugar", category: "grains", qtyRemaining: 5000, unit: "g", lowThreshold: 400, defaultPackQty: 5000, instamartQuery: "Sugar 1kg", estimatedPrice: 54, lastUpdatedAt: Date.now() },
  { id: "vs-basmati", name: "Aged Basmati Rice", category: "grains", qtyRemaining: 10000, unit: "g", lowThreshold: 500, defaultPackQty: 5000, instamartQuery: "India Gate Basmati Rice", estimatedPrice: 135, lastUpdatedAt: Date.now() },
];

export function formatCupboardQty(qty: number, unit: BaseUnit): string {
  if (unit === "g" && qty >= 1000) {
    const kg = qty / 1000;
    return `${Number.isInteger(kg) ? kg : kg.toFixed(2).replace(/\.?0+$/, "")} kg`;
  }
  if (unit === "ml" && qty >= 1000) {
    const l = qty / 1000;
    return `${Number.isInteger(l) ? l : l.toFixed(2).replace(/\.?0+$/, "")} L`;
  }
  return `${Math.round(qty)} ${unit}`;
}
