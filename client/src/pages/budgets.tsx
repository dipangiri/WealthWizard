import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import Header from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils/formatters";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ApiTransaction, Budget, Category, PaginatedTransactions } from "@/lib/api-types";

const Budgets = () => {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState("monthly");
  const [editingBudgetId, setEditingBudgetId] = useState<number | null>(null);
  
  const [newBudget, setNewBudget] = useState({
    categoryId: "",
    amount: "",
    period: "monthly",
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0]
  });

  const { data: budgets, isLoading: budgetsLoading } = useQuery<Budget[]>({
    queryKey: ['/api/budgets'],
  });

  const { data: categories, isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
  });

  const { data: transactions, isLoading: transactionsLoading } = useQuery<PaginatedTransactions>({
    queryKey: ['/api/transactions', { limit: 100 }],
  });

  const saveBudget = useMutation({
    mutationFn: async () => {
      const payload = {
        ...newBudget,
        categoryId: parseInt(newBudget.categoryId),
        amount: parseFloat(newBudget.amount),
        startDate: newBudget.startDate,
        endDate: newBudget.endDate,
      };
      const url = editingBudgetId ? `/api/budgets/${editingBudgetId}` : '/api/budgets';
      const method = editingBudgetId ? 'PUT' : 'POST';
      const res = await apiRequest(method, url, payload);
      return res.json();
    },
    onSuccess: () => {
      setIsDialogOpen(false);
      setEditingBudgetId(null);
      queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
      toast({
        title: editingBudgetId ? "Budget Updated" : "Budget Created",
        description: editingBudgetId ? "Your budget has been updated." : "Your budget has been created successfully.",
      });
      resetBudgetForm();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save budget. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteBudget = useMutation({
    mutationFn: async (id: number) => apiRequest('DELETE', `/api/budgets/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
      toast({ title: "Budget Deleted", description: "The budget was removed." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete budget.", variant: "destructive" });
    },
  });

  const resetBudgetForm = () => {
    setNewBudget({
      categoryId: "",
      amount: "",
      period: "monthly",
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0]
    });
  };

  const openCreateDialog = () => {
    setEditingBudgetId(null);
    resetBudgetForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = (budget: Budget) => {
    setEditingBudgetId(budget.id);
    setNewBudget({
      categoryId: budget.categoryId.toString(),
      amount: budget.amount.toString(),
      period: budget.period,
      startDate: String(budget.startDate).slice(0, 10),
      endDate: String(budget.endDate).slice(0, 10),
    });
    setIsDialogOpen(true);
  };

  const budgetCards = (budgets || [])
    .filter((budget) => budget.period === selectedPeriod)
    .map((budget) => {
      const category = categories?.find((item) => item.id === budget.categoryId);
      const spent = (transactions?.data || [])
        .filter((transaction: ApiTransaction) => {
          const date = new Date(transaction.date);
          return (
            transaction.type === "expense" &&
            transaction.categoryId === budget.categoryId &&
            date >= new Date(budget.startDate) &&
            date <= new Date(budget.endDate)
          );
        })
        .reduce((sum, transaction) => sum + transaction.amount, 0);
      const percentage = budget.amount > 0 ? Math.round((spent / budget.amount) * 100) : 0;
      return {
        ...budget,
        name: category?.name || "Unknown",
        icon: category?.icon || "question",
        spent,
        limit: budget.amount,
        percentage,
      };
    });

  const isLoading = budgetsLoading || categoriesLoading || transactionsLoading;

  return (
    <>
      <Header title="Budgets" />
      
      <div className="p-4 md:p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold">Budget Management</h2>
            <p className="text-sm text-gray-500">Keep track of your spending limits by category</p>
          </div>
          <Button onClick={openCreateDialog}>
            <i className="fas fa-plus mr-2"></i> Create Budget
          </Button>
        </div>
        
        <Tabs defaultValue="monthly" value={selectedPeriod} onValueChange={setSelectedPeriod} className="mb-6">
          <TabsList>
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
            <TabsTrigger value="quarterly">Quarterly</TabsTrigger>
            <TabsTrigger value="yearly">Yearly</TabsTrigger>
          </TabsList>
        </Tabs>
        
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array(6).fill(0).map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <div className="flex justify-between">
                    <Skeleton className="h-6 w-24" />
                    <Skeleton className="h-8 w-8 rounded-full" />
                  </div>
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-8 w-full" />
                </CardContent>
                <CardFooter>
                  <Skeleton className="h-4 w-full" />
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {budgetCards.length === 0 ? (
              <Card className="md:col-span-2 lg:col-span-3">
                <CardContent className="p-8 text-center text-gray-500">
                  No {selectedPeriod} budgets yet
                </CardContent>
              </Card>
            ) : budgetCards.map((budget) => (
              <Card key={budget.id}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-lg flex items-center">
                      <i className={`fas fa-${budget.icon} mr-2 text-gray-500`}></i>
                      {budget.name}
                    </CardTitle>
                    <div className="flex space-x-1">
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => openEditDialog(budget)}>
                        <i className="fas fa-pencil-alt text-gray-500"></i>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => deleteBudget.mutate(budget.id)}
                        disabled={deleteBudget.isPending}
                      >
                        <i className="fas fa-trash-alt text-gray-500"></i>
                      </Button>
                    </div>
                  </div>
                  <CardDescription>
                    Budget Limit: {formatCurrency(budget.limit)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pb-2">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium">{`${budget.percentage}% used`}</span>
                    <span className="text-sm font-medium">
                      <span className={budget.percentage > 100 ? "text-red-500" : "text-gray-900"}>
                        {formatCurrency(budget.spent)}
                      </span>
                      <span className="text-gray-500">/{formatCurrency(budget.limit)}</span>
                    </span>
                  </div>
                  <Progress 
                    value={budget.percentage} 
                    className="h-2.5 bg-gray-200" 
                    indicatorclassname={budget.percentage > 100 ? "bg-red-500" : budget.percentage > 80 ? "bg-yellow-500" : "bg-primary"} 
                  />
                </CardContent>
                <CardFooter>
                  <div className="w-full text-xs text-gray-500">
                    {budget.percentage > 100 ? (
                      <div className="text-red-500 font-medium">
                        <i className="fas fa-exclamation-circle mr-1"></i>
                        You're over budget by {formatCurrency(budget.spent - budget.limit)}
                      </div>
                    ) : budget.percentage > 80 ? (
                      <div className="text-yellow-500 font-medium">
                        <i className="fas fa-exclamation-triangle mr-1"></i>
                        {formatCurrency(budget.limit - budget.spent)} left to spend
                      </div>
                    ) : (
                      <div className="text-green-500 font-medium">
                        <i className="fas fa-check-circle mr-1"></i>
                        {formatCurrency(budget.limit - budget.spent)} left to spend
                      </div>
                    )}
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create Budget Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingBudgetId ? "Edit Budget" : "Create Budget"}</DialogTitle>
            <DialogDescription>
              Set a budget limit for a specific category to help manage your spending.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="category" className="text-right">
                Category
              </Label>
              <div className="col-span-3">
                <Select 
                  value={newBudget.categoryId} 
                  onValueChange={(value) => setNewBudget({...newBudget, categoryId: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.filter((cat) => cat.type === 'expense').map((category) => (
                      <SelectItem key={category.id} value={category.id.toString()}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="amount" className="text-right">
                Budget Amount
              </Label>
              <div className="col-span-3 relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2">$</span>
                <Input
                  id="amount"
                  type="number"
                  className="pl-6"
                  placeholder="0.00"
                  value={newBudget.amount}
                  onChange={(e) => setNewBudget({...newBudget, amount: e.target.value})}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="period" className="text-right">
                Period
              </Label>
              <Select 
                value={newBudget.period} 
                onValueChange={(value) => setNewBudget({...newBudget, period: value})}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="startDate" className="text-right">
                Start Date
              </Label>
              <Input
                id="startDate"
                type="date"
                className="col-span-3"
                value={newBudget.startDate}
                onChange={(e) => setNewBudget({...newBudget, startDate: e.target.value})}
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="endDate" className="text-right">
                End Date
              </Label>
              <Input
                id="endDate"
                type="date"
                className="col-span-3"
                value={newBudget.endDate}
                onChange={(e) => setNewBudget({...newBudget, endDate: e.target.value})}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={() => saveBudget.mutate()} disabled={saveBudget.isPending}>
              {saveBudget.isPending ? "Saving..." : editingBudgetId ? "Save Budget" : "Create Budget"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Budgets;
