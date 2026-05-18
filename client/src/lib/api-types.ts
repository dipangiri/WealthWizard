import type { Budget, Category, Transaction } from "@shared/schema";

export type ApiTransaction = Omit<Transaction, "date"> & {
  date: string | Date;
  category?: Pick<Category, "name" | "color" | "icon">;
};

export type PaginatedTransactions = {
  data: ApiTransaction[];
  total: number;
};

export type FinancialSummary = {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  categoryBreakdown: Array<{
    categoryId: number;
    categoryName: string;
    amount: number;
  }>;
};

export type { Budget, Category };
