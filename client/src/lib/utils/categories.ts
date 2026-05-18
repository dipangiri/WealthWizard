import { useQuery } from "@tanstack/react-query";
import type { Category } from "@/lib/api-types";

export interface CategoryIcon {
  name: string;
  label: string;
}

export interface CategoryColor {
  name: string;
  value: string;
  label: string;
}

// Common icons for transaction categories
export const categoryIcons: CategoryIcon[] = [
  { name: "home", label: "Home" },
  { name: "utensils", label: "Food" },
  { name: "car", label: "Transportation" },
  { name: "film", label: "Entertainment" },
  { name: "shopping-bag", label: "Shopping" },
  { name: "tshirt", label: "Clothing" },
  { name: "medkit", label: "Healthcare" },
  { name: "graduation-cap", label: "Education" },
  { name: "gift", label: "Gifts" },
  { name: "bolt", label: "Utilities" },
  { name: "wifi", label: "Internet" },
  { name: "mobile-alt", label: "Phone" },
  { name: "briefcase", label: "Income" },
  { name: "piggy-bank", label: "Savings" },
  { name: "credit-card", label: "Credit Card" },
  { name: "money-bill-wave", label: "Cash" },
  { name: "plane", label: "Travel" },
  { name: "coffee", label: "Coffee" },
  { name: "laptop", label: "Electronics" },
  { name: "user", label: "Personal" },
  { name: "ellipsis-h", label: "Other" },
];

// Common colors for category styling
export const categoryColors: CategoryColor[] = [
  { name: "blue", value: "#2563eb", label: "Blue" },
  { name: "green", value: "#10b981", label: "Green" },
  { name: "purple", value: "#7c3aed", label: "Purple" },
  { name: "yellow", value: "#f59e0b", label: "Yellow" },
  { name: "red", value: "#ef4444", label: "Red" },
  { name: "pink", value: "#ec4899", label: "Pink" },
  { name: "indigo", value: "#4f46e5", label: "Indigo" },
  { name: "cyan", value: "#06b6d4", label: "Cyan" },
  { name: "orange", value: "#f97316", label: "Orange" },
  { name: "teal", value: "#14b8a6", label: "Teal" },
  { name: "gray", value: "#6b7280", label: "Gray" },
];

// Hook to get category by ID
export const useCategoryById = (categoryId: number) => {
  const { data: categories } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
  });

  if (!categories) return null;
  return categories.find((category) => category.id === categoryId) || null;
};

// Get appropriate icon for a category type
export const getCategoryIconClass = (type: string) => {
  switch (type.toLowerCase()) {
    case "income":
      return "fas fa-briefcase text-green-600";
    case "expense":
      return "fas fa-shopping-cart text-red-600";
    default:
      return "fas fa-question text-gray-600";
  }
};

// Get color class for transaction amount based on type
export const getAmountColorClass = (type: string) => {
  return type === 'income' ? 'text-green-600' : 'text-red-600';
};

// Get transaction sign based on type
export const getTransactionSign = (type: string) => {
  return type === 'income' ? '+' : '-';
};

// Get default icon for a category type if none is specified
export const getDefaultIconForType = (type: string) => {
  return type === 'income' ? 'briefcase' : 'shopping-bag';
};

// Get default color for a category type if none is specified
export const getDefaultColorForType = (type: string) => {
  return type === 'income' ? '#22c55e' : '#ef4444';
};
