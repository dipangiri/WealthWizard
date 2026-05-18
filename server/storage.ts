import { 
  categories, 
  transactions, 
  budgets, 
  type Category, 
  type InsertCategory, 
  type Transaction, 
  type InsertTransaction, 
  type Budget, 
  type InsertBudget,
  users,
  type User,
  type InsertUser
} from "@shared/schema";

// Modify the interface with any CRUD methods you might need
export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Categories
  getCategories(): Promise<Category[]>;
  getCategory(id: number): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: number, category: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategory(id: number): Promise<boolean>;
  
  // Transactions
  getTransactions(
    filters?: {
      startDate?: Date;
      endDate?: Date;
      type?: string;
      categoryId?: number;
      search?: string;
    },
    pagination?: {
      page: number;
      limit: number;
    },
    sort?: {
      field: string;
      direction: 'asc' | 'desc';
    }
  ): Promise<{ data: Transaction[]; total: number }>;
  getTransaction(id: number): Promise<Transaction | undefined>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  updateTransaction(id: number, transaction: Partial<InsertTransaction>): Promise<Transaction | undefined>;
  deleteTransaction(id: number): Promise<boolean>;
  
  // Budgets
  getBudgets(): Promise<Budget[]>;
  getBudget(id: number): Promise<Budget | undefined>;
  getBudgetByCategoryId(categoryId: number): Promise<Budget | undefined>;
  createBudget(budget: InsertBudget): Promise<Budget>;
  updateBudget(id: number, budget: Partial<InsertBudget>): Promise<Budget | undefined>;
  deleteBudget(id: number): Promise<boolean>;
  
  // Summary
  getFinancialSummary(startDate: Date, endDate: Date): Promise<{
    totalIncome: number;
    totalExpense: number;
    balance: number;
    categoryBreakdown: Array<{
      categoryId: number;
      categoryName: string;
      amount: number;
    }>;
  }>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private categories: Map<number, Category>;
  private transactions: Map<number, Transaction>;
  private budgets: Map<number, Budget>;
  
  private userId: number;
  private categoryId: number;
  private transactionId: number;
  private budgetId: number;

  constructor() {
    this.users = new Map();
    this.categories = new Map();
    this.transactions = new Map();
    this.budgets = new Map();
    
    this.userId = 1;
    this.categoryId = 1;
    this.transactionId = 1;
    this.budgetId = 1;
    
    // Initialize with some default categories
    this.initializeDefaultData();
  }

  private initializeDefaultData() {
    // Add default categories
    const defaultCategories: InsertCategory[] = [
      { name: "Housing", type: "expense", icon: "home", color: "#2563eb" },
      { name: "Food", type: "expense", icon: "utensils", color: "#10b981" },
      { name: "Transportation", type: "expense", icon: "car", color: "#7c3aed" },
      { name: "Entertainment", type: "expense", icon: "film", color: "#f59e0b" },
      { name: "Shopping", type: "expense", icon: "shopping-bag", color: "#ef4444" },
      { name: "Utilities", type: "expense", icon: "bolt", color: "#fcd34d" },
      { name: "Healthcare", type: "expense", icon: "hospital", color: "#06b6d4" },
      { name: "Personal", type: "expense", icon: "user", color: "#8b5cf6" },
      { name: "Income", type: "income", icon: "briefcase", color: "#22c55e" },
      { name: "Other", type: "expense", icon: "ellipsis-h", color: "#6b7280" }
    ];

    // Create categories first
    const categoryMap = new Map<string, number>();
    defaultCategories.forEach(category => {
      this.createCategory(category).then(createdCategory => {
        categoryMap.set(category.name, createdCategory.id);
      });
    });

    // Add some sample transactions (will be added on future loads)
    const currentDate = new Date();
    const thisMonth = currentDate.getMonth();
    const thisYear = currentDate.getFullYear();
    
    // Create sample transaction data for the monthly summary (only if database is empty)
    setTimeout(() => {
      const sampleTransactions: InsertTransaction[] = [
        {
          amount: 2500,
          description: "Monthly Salary",
          date: new Date(thisYear, thisMonth, 15),
          type: "income",
          categoryId: categoryMap.get("Income") || 9,
          status: "completed"
        },
        {
          amount: 1200,
          description: "Apartment Rent",
          date: new Date(thisYear, thisMonth, 5),
          type: "expense",
          categoryId: categoryMap.get("Housing") || 1,
          status: "completed"
        },
        {
          amount: 350,
          description: "Grocery Shopping",
          date: new Date(thisYear, thisMonth, 10),
          type: "expense",
          categoryId: categoryMap.get("Food") || 2,
          status: "completed"
        },
        {
          amount: 180,
          description: "Gas and Car Maintenance",
          date: new Date(thisYear, thisMonth, 8),
          type: "expense",
          categoryId: categoryMap.get("Transportation") || 3,
          status: "completed"
        },
        {
          amount: 75,
          description: "Movie Night",
          date: new Date(thisYear, thisMonth, 20),
          type: "expense",
          categoryId: categoryMap.get("Entertainment") || 4,
          status: "completed"
        },
        {
          amount: 120,
          description: "Electricity Bill",
          date: new Date(thisYear, thisMonth, 17),
          type: "expense",
          categoryId: categoryMap.get("Utilities") || 6,
          status: "completed"
        }
      ];

      // Only add sample transactions if we don't have any yet
      this.getTransactions().then(result => {
        if (result.total === 0) {
          sampleTransactions.forEach(transaction => {
            this.createTransaction(transaction);
          });
        }
      });
    }, 1000); // Wait for categories to be created
  }

  // User methods
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.userId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Category methods
  async getCategories(): Promise<Category[]> {
    return Array.from(this.categories.values());
  }

  async getCategory(id: number): Promise<Category | undefined> {
    return this.categories.get(id);
  }

  async createCategory(insertCategory: InsertCategory): Promise<Category> {
    const id = this.categoryId++;
    const category: Category = { ...insertCategory, id };
    this.categories.set(id, category);
    return category;
  }

  async updateCategory(id: number, categoryUpdate: Partial<InsertCategory>): Promise<Category | undefined> {
    const existingCategory = this.categories.get(id);
    if (!existingCategory) return undefined;
    
    const updatedCategory = { ...existingCategory, ...categoryUpdate };
    this.categories.set(id, updatedCategory);
    return updatedCategory;
  }

  async deleteCategory(id: number): Promise<boolean> {
    return this.categories.delete(id);
  }

  // Transaction methods
  async getTransactions(
    filters?: {
      startDate?: Date;
      endDate?: Date;
      type?: string;
      categoryId?: number;
      search?: string;
    },
    pagination?: {
      page: number;
      limit: number;
    },
    sort?: {
      field: string;
      direction: 'asc' | 'desc';
    }
  ): Promise<{ data: Transaction[]; total: number }> {
    let transactions = Array.from(this.transactions.values());
    
    // Apply filters
    if (filters) {
      if (filters.startDate) {
        transactions = transactions.filter(t => new Date(t.date) >= filters.startDate!);
      }
      
      if (filters.endDate) {
        transactions = transactions.filter(t => new Date(t.date) <= filters.endDate!);
      }
      
      if (filters.type) {
        transactions = transactions.filter(t => t.type === filters.type);
      }
      
      if (filters.categoryId) {
        transactions = transactions.filter(t => t.categoryId === filters.categoryId);
      }
      
      if (filters.search) {
        const searchTerm = filters.search.toLowerCase();
        transactions = transactions.filter(t => 
          t.description.toLowerCase().includes(searchTerm) || 
          (t.payee && t.payee.toLowerCase().includes(searchTerm))
        );
      }
    }
    
    // Apply sorting
    if (sort) {
      transactions.sort((a: any, b: any) => {
        if (sort.direction === 'asc') {
          return a[sort.field] > b[sort.field] ? 1 : -1;
        } else {
          return a[sort.field] < b[sort.field] ? 1 : -1;
        }
      });
    } else {
      // Default sort by date descending
      transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }
    
    // Apply pagination
    const total = transactions.length;
    if (pagination) {
      const start = (pagination.page - 1) * pagination.limit;
      const end = start + pagination.limit;
      transactions = transactions.slice(start, end);
    }
    
    return { data: transactions, total };
  }

  async getTransaction(id: number): Promise<Transaction | undefined> {
    return this.transactions.get(id);
  }

  async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
    const id = this.transactionId++;
    const transaction: Transaction = {
      ...insertTransaction,
      id,
      payee: insertTransaction.payee ?? null,
      status: insertTransaction.status ?? "completed",
    };
    this.transactions.set(id, transaction);
    return transaction;
  }

  async updateTransaction(id: number, transactionUpdate: Partial<InsertTransaction>): Promise<Transaction | undefined> {
    const existingTransaction = this.transactions.get(id);
    if (!existingTransaction) return undefined;
    
    const updatedTransaction: Transaction = {
      ...existingTransaction,
      ...transactionUpdate,
      payee:
        transactionUpdate.payee === undefined
          ? existingTransaction.payee
          : transactionUpdate.payee ?? null,
      status: transactionUpdate.status ?? existingTransaction.status,
    };
    this.transactions.set(id, updatedTransaction);
    return updatedTransaction;
  }

  async deleteTransaction(id: number): Promise<boolean> {
    return this.transactions.delete(id);
  }

  // Budget methods
  async getBudgets(): Promise<Budget[]> {
    return Array.from(this.budgets.values());
  }

  async getBudget(id: number): Promise<Budget | undefined> {
    return this.budgets.get(id);
  }

  async getBudgetByCategoryId(categoryId: number): Promise<Budget | undefined> {
    return Array.from(this.budgets.values()).find(
      (budget) => budget.categoryId === categoryId
    );
  }

  async createBudget(insertBudget: InsertBudget): Promise<Budget> {
    const id = this.budgetId++;
    const budget: Budget = { ...insertBudget, id };
    this.budgets.set(id, budget);
    return budget;
  }

  async updateBudget(id: number, budgetUpdate: Partial<InsertBudget>): Promise<Budget | undefined> {
    const existingBudget = this.budgets.get(id);
    if (!existingBudget) return undefined;
    
    const updatedBudget = { ...existingBudget, ...budgetUpdate };
    this.budgets.set(id, updatedBudget);
    return updatedBudget;
  }

  async deleteBudget(id: number): Promise<boolean> {
    return this.budgets.delete(id);
  }

  // Financial summary
  async getFinancialSummary(startDate: Date, endDate: Date): Promise<{
    totalIncome: number;
    totalExpense: number;
    balance: number;
    categoryBreakdown: Array<{
      categoryId: number;
      categoryName: string;
      amount: number;
    }>;
  }> {
    // First get all transactions
    console.log("Fetching financial summary for date range:", {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString()
    });
    
    const allTransactions = Array.from(this.transactions.values());
    console.log(`Total transactions in database: ${allTransactions.length}`);
    
    // Filter by date range
    const transactions = allTransactions.filter(transaction => {
      const txDate = new Date(transaction.date);
      console.log(`Transaction ${transaction.id} date: ${txDate.toISOString()}, type: ${transaction.type}, amount: ${transaction.amount}`);
      
      // Convert to start of day for comparison
      const txDateOnly = new Date(txDate.getFullYear(), txDate.getMonth(), txDate.getDate());
      const startDateOnly = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
      const endDateOnly = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
      
      const isInRange = txDateOnly >= startDateOnly && txDateOnly <= endDateOnly;
      if (isInRange) {
        console.log(`Transaction ${transaction.id} is in date range`);
      }
      return isInRange;
    });
    
    console.log(`Filtered transactions: ${transactions.length}`);
    
    // Get income and expense totals
    const incomeTransactions = transactions.filter(t => t.type === 'income');
    const expenseTransactions = transactions.filter(t => t.type === 'expense');
    
    console.log(`Income transactions: ${incomeTransactions.length}, Expense transactions: ${expenseTransactions.length}`);
    
    const totalIncome = incomeTransactions.reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = expenseTransactions.reduce((sum, t) => sum + t.amount, 0);
    const balance = totalIncome - totalExpense;
    
    // Get category breakdown
    const categoryAmounts = new Map<number, number>();
    for (const transaction of expenseTransactions) {
      const currentAmount = categoryAmounts.get(transaction.categoryId) || 0;
      categoryAmounts.set(transaction.categoryId, currentAmount + transaction.amount);
    }
    
    const categoryBreakdown = [];
    for (const categoryId of Array.from(categoryAmounts.keys())) {
      const amount = categoryAmounts.get(categoryId) || 0;
      const category = await this.getCategory(categoryId);
      if (category) {
        categoryBreakdown.push({
          categoryId,
          categoryName: category.name,
          amount
        });
      }
    }
    
    console.log(`Final summary: Income: ${totalIncome}, Expense: ${totalExpense}, Balance: ${balance}`);
    
    return {
      totalIncome,
      totalExpense,
      balance,
      categoryBreakdown
    };
  }
}

export const storage = new MemStorage();
