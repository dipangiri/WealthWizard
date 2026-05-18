import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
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
import type { Budget, Category, PaginatedTransactions } from "@/lib/api-types";

const Budgets = () => {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState("monthly");
  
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

  const handleCreateBudget = async () => {
    try {
      await apiRequest('POST', '/api/budgets', {
        ...newBudget,
        categoryId: parseInt(newBudget.categoryId),
        amount: parseFloat(newBudget.amount),
        startDate: new Date(newBudget.startDate),
        endDate: new Date(newBudget.endDate)
      });
      
      setIsDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['/api/budgets'] });
      toast({
        title: "Budget Created",
        description: "Your budget has been created successfully.",
      });
      
      // Reset form
      setNewBudget({
        categoryId: "",
        amount: "",
        period: "monthly",
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0]
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create budget. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Mock budget data with progress calculations
  const mockBudgetData = [
    { id: 1, categoryId: 1, name: "Housing", icon: "home", spent: 850, limit: 1200, percentage: 70, color: "bg-primary" },
    { id: 2, categoryId: 2, name: "Food", icon: "utensils", spent: 420, limit: 500, percentage: 84, color: "bg-yellow-500" },
    { id: 3, categoryId: 3, name: "Transportation", icon: "car", spent: 320, limit: 300, percentage: 105, color: "bg-red-500" },
    { id: 4, categoryId: 4, name: "Entertainment", icon: "film", spent: 85, limit: 200, percentage: 42, color: "bg-secondary" },
    { id: 5, categoryId: 7, name: "Healthcare", icon: "hospital", spent: 150, limit: 300, percentage: 50, color: "bg-cyan-500" },
    { id: 6, categoryId: 5, name: "Shopping", icon: "shopping-bag", spent: 300, limit: 400, percentage: 75, color: "bg-purple-500" },
  ];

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
          <Button onClick={() => setIsDialogOpen(true)}>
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
            {mockBudgetData.map((budget) => (
              <Card key={budget.id}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-lg flex items-center">
                      <i className={`fas fa-${budget.icon} mr-2 text-${budget.color.replace('bg-', '')}`}></i>
                      {budget.name}
                    </CardTitle>
                    <div className="flex space-x-1">
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <i className="fas fa-pencil-alt text-gray-500"></i>
                      </Button>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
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
                    indicatorclassname={budget.color} 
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
            <DialogTitle>Create Budget</DialogTitle>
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
                    {categories?.filter((cat: any) => cat.type === 'expense').map((category: any) => (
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
            <Button type="button" onClick={handleCreateBudget}>
              Create Budget
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Budgets;
