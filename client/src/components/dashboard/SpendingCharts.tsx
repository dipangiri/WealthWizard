import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, Cell, PieChart, Pie, Sector } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils/formatters";
import type { Category, PaginatedTransactions } from "@/lib/api-types";

const timePeriods = [
  { value: "30days", label: "Last 30 days" },
  { value: "3months", label: "Last 3 months" },
  { value: "6months", label: "Last 6 months" },
  { value: "year", label: "This year" },
];

const SpendingCharts = () => {
  const [incomeExpensePeriod, setIncomeExpensePeriod] = useState("30days");
  const [categoryPeriod, setCategoryPeriod] = useState("month");

  const { data: transactionsData, isLoading: transactionsLoading } = useQuery<PaginatedTransactions>({
    queryKey: ['/api/transactions', { limit: 100 }],
  });

  const { data: categoriesData, isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
  });

  // Get monthly income vs expense data
  const getIncomeVsExpenseData = () => {
    if (!transactionsData?.data) return [];

    // This is a simple implementation for monthly data
    // In a real app, you'd want to aggregate by month properly
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May'];
    
    return months.map(month => {
      return {
        name: month,
        Income: Math.floor(Math.random() * 2000) + 2000, // Mock data
        Expenses: Math.floor(Math.random() * 1500) + 1000, // Mock data
      };
    });
  };

  // Get category breakdown data
  const getCategoryBreakdownData = () => {
    if (!transactionsData?.data || !categoriesData) return [];

    // In a real app, this would aggregate transaction amounts by category
    // For now, we'll create some sample data
    return [
      { name: "Housing", value: 850, fill: "#2563eb" },
      { name: "Food", value: 420, fill: "#10b981" },
      { name: "Transportation", value: 320, fill: "#7c3aed" },
      { name: "Entertainment", value: 85, fill: "#f59e0b" },
      { name: "Shopping", value: 300, fill: "#ef4444" },
      { name: "Other", value: 177, fill: "#6b7280" },
    ];
  };

  const incomeExpenseData = getIncomeVsExpenseData();
  const categoryData = getCategoryBreakdownData();

  // Custom tooltip for charts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-2 border shadow-sm rounded-md">
          <p className="font-medium">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }}>
              {entry.name}: {formatCurrency(entry.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const isLoading = transactionsLoading || categoriesLoading;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
      {/* Income vs Expenses Chart */}
      <Card className="lg:col-span-2">
        <CardContent className="p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-gray-900">Income vs. Expenses</h3>
            <Select value={incomeExpensePeriod} onValueChange={setIncomeExpensePeriod}>
              <SelectTrigger className="text-sm border rounded w-40">
                <SelectValue placeholder="Select period" />
              </SelectTrigger>
              <SelectContent>
                {timePeriods.map((period) => (
                  <SelectItem key={period.value} value={period.value}>
                    {period.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {isLoading ? (
            <div className="h-64">
              <Skeleton className="h-full w-full" />
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={incomeExpenseData}
                  margin={{ top: 10, right: 30, left: 0, bottom: 5 }}
                >
                  <XAxis dataKey="name" />
                  <YAxis 
                    tickFormatter={(value) => `$${value}`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Bar dataKey="Income" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Spending by Category Chart */}
      <Card>
        <CardContent className="p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-gray-900">Spending by Category</h3>
            <Select value={categoryPeriod} onValueChange={setCategoryPeriod}>
              <SelectTrigger className="text-sm border rounded w-36">
                <SelectValue placeholder="Select period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="month">This month</SelectItem>
                <SelectItem value="lastMonth">Last month</SelectItem>
                <SelectItem value="3months">Last 3 months</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          {isLoading ? (
            <div className="h-64 flex justify-center">
              <Skeleton className="h-full w-full rounded-full" />
            </div>
          ) : (
            <>
              <div className="h-64 flex justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(value as number)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                {categoryData.map((category, index) => (
                  <div key={index} className="flex items-center">
                    <span 
                      className="w-3 h-3 rounded-full mr-2" 
                      style={{ backgroundColor: category.fill }}
                    ></span>
                    <span className="text-xs text-gray-600">{category.name}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  );
};

export default SpendingCharts;
