import { useEffect } from "react";
import Header from "@/components/layout/Header";
import FinancialSummary from "@/components/dashboard/FinancialSummary";
import SpendingCharts from "@/components/dashboard/SpendingCharts";
import BudgetOverview from "@/components/dashboard/BudgetOverview";
import RecentTransactions from "@/components/dashboard/RecentTransactions";

const Dashboard = () => {
  // Get the current month and year
  const currentDate = new Date();
  const month = currentDate.toLocaleString('default', { month: 'long' });
  const year = currentDate.getFullYear();

  return (
    <>
      <Header 
        title="Dashboard" 
        subtitle={`${month} ${year}`} 
      />
      
      <div className="p-4 md:p-6">
        <FinancialSummary />
        <SpendingCharts />
        <BudgetOverview />
        <RecentTransactions />
      </div>
    </>
  );
};

export default Dashboard;
