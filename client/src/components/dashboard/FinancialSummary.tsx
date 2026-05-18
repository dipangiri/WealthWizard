import { useQuery } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/utils/formatters";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { FinancialSummary as FinancialSummaryData } from "@/lib/api-types";

const FinancialSummary = () => {
  const { data, isLoading } = useQuery<FinancialSummaryData>({
    queryKey: ['/api/summary'],
  });

  // Get the current date for display purposes
  const currentDate = new Date();
  const month = currentDate.toLocaleString('default', { month: 'long' });
  const year = currentDate.getFullYear();

  if (isLoading) {
    return (
      <section className="mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-5">
                <div className="flex justify-between items-start">
                  <div>
                    <Skeleton className="h-4 w-32 mb-2" />
                    <Skeleton className="h-8 w-24" />
                  </div>
                  <Skeleton className="h-8 w-8 rounded-full" />
                </div>
                <div className="mt-4 flex items-center">
                  <Skeleton className="h-4 w-20" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mb-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Current Balance Card */}
        <Card>
          <CardContent className="p-5">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-gray-500">Current Balance</p>
                <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(data?.balance || 0)}</h3>
              </div>
              <span className="rounded-full p-2 bg-green-100">
                <i className="fas fa-wallet text-secondary"></i>
              </span>
            </div>
            <div className="mt-4 flex items-center">
              <span className="text-green-500 flex items-center text-sm font-medium">
                <i className="fas fa-arrow-up mr-1"></i> 12.5%
              </span>
              <span className="text-sm text-gray-500 ml-2">from last month</span>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Income Card */}
        <Card>
          <CardContent className="p-5">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-gray-500">Monthly Income</p>
                <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(data?.totalIncome || 0)}</h3>
              </div>
              <span className="rounded-full p-2 bg-blue-100">
                <i className="fas fa-arrow-down text-primary"></i>
              </span>
            </div>
            <div className="mt-4 flex items-center">
              <span className="text-green-500 flex items-center text-sm font-medium">
                <i className="fas fa-arrow-up mr-1"></i> 4.3%
              </span>
              <span className="text-sm text-gray-500 ml-2">from last month</span>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Expenses Card */}
        <Card>
          <CardContent className="p-5">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-gray-500">Monthly Expenses</p>
                <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(data?.totalExpense || 0)}</h3>
              </div>
              <span className="rounded-full p-2 bg-red-100">
                <i className="fas fa-arrow-up text-red-500"></i>
              </span>
            </div>
            <div className="mt-4 flex items-center">
              <span className="text-red-500 flex items-center text-sm font-medium">
                <i className="fas fa-arrow-up mr-1"></i> 8.2%
              </span>
              <span className="text-sm text-gray-500 ml-2">from last month</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default FinancialSummary;
