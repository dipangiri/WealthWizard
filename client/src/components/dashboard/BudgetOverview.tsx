import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils/formatters";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Budget, Category } from "@/lib/api-types";

const BudgetOverview = () => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const { data: budgets, isLoading: budgetsLoading } = useQuery<Budget[]>({
    queryKey: ['/api/budgets'],
  });

  const { data: categories, isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
  });

  const [newBudget, setNewBudget] = useState({
    categoryId: "",
    amount: "",
    period: "monthly",
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0]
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
      toast({
        title: "Budget Created",
        description: "Your budget has been created successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create budget. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Mock data for budget progress
  const mockBudgetProgress = [
    { name: "Housing", icon: "home", spent: 850, limit: 1200, percentage: 70, color: "bg-primary" },
    { name: "Food", icon: "utensils", spent: 420, limit: 500, percentage: 84, color: "bg-yellow-500" },
    { name: "Transportation", icon: "car", spent: 320, limit: 300, percentage: 105, color: "bg-red-500" },
    { name: "Entertainment", icon: "film", spent: 85, limit: 200, percentage: 42, color: "bg-secondary" },
  ];

  const isLoading = budgetsLoading || categoriesLoading;

  return (
    <section className="mb-8">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Budget Overview</h3>
        <Button 
          variant="ghost" 
          className="text-sm text-primary hover:text-blue-700 flex items-center"
          onClick={() => setIsDialogOpen(true)}
        >
          <i className="fas fa-plus mr-1"></i> Create Budget
        </Button>
      </div>
      
      <Card>
        <CardContent className="p-5">
          {isLoading ? (
            Array(4).fill(0).map((_, i) => (
              <div key={i} className="mb-4 last:mb-0">
                <div className="flex justify-between items-center mb-1">
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-2.5 w-full" />
              </div>
            ))
          ) : (
            <>
              {mockBudgetProgress.map((budget, index) => (
                <div key={index} className="mb-4 last:mb-0">
                  <div className="flex justify-between items-center mb-1">
                    <div className="flex items-center">
                      <i className={`fas fa-${budget.icon} mr-2 text-gray-500`}></i>
                      <span className="font-medium text-gray-700">{budget.name}</span>
                    </div>
                    <div className="text-sm font-medium">
                      <span className={budget.percentage > 100 ? "text-red-500" : "text-gray-900"}>
                        {formatCurrency(budget.spent)}
                      </span>
                      <span className="text-gray-500">/{formatCurrency(budget.limit)}</span>
                    </div>
                  </div>
                  <Progress 
                    value={budget.percentage} 
                    className="h-2.5 bg-gray-200" 
                    indicatorclassname={budget.color} 
                  />
                </div>
              ))}
            </>
          )}
        </CardContent>
      </Card>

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
    </section>
  );
};

export default BudgetOverview;
