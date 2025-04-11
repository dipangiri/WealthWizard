import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/layout/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate } from "@/lib/utils/formatters";
import { downloadTransactionsCSV } from "@/lib/utils/csv";

const Transactions = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab] = useState("all");
  const [dateRange, setDateRange] = useState("this-month");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("desc");
  
  // Calculate date ranges
  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const startOfYear = new Date(today.getFullYear(), 0, 1);
  
  // Determine start and end dates based on filter
  let startDate, endDate;
  switch (dateRange) {
    case "this-month":
      startDate = startOfMonth;
      endDate = today;
      break;
    case "last-month":
      startDate = startOfLastMonth;
      endDate = new Date(today.getFullYear(), today.getMonth(), 0);
      break;
    case "last-3-months":
      startDate = new Date(today.getFullYear(), today.getMonth() - 3, 1);
      endDate = today;
      break;
    case "this-year":
      startDate = startOfYear;
      endDate = today;
      break;
    default:
      startDate = startOfMonth;
      endDate = today;
  }
  
  // Build the query string
  let queryString = `/api/transactions?page=${currentPage}&limit=10`;
  
  if (searchTerm) {
    queryString += `&search=${encodeURIComponent(searchTerm)}`;
  }
  
  queryString += `&startDate=${encodeURIComponent(startDate.toISOString())}`;
  queryString += `&endDate=${encodeURIComponent(endDate.toISOString())}`;
  queryString += `&sortDirection=${sortOrder}`;
  
  if (activeTab !== "all") {
    queryString += `&type=${activeTab}`;
  }
  
  if (categoryFilter && categoryFilter !== 'all') {
    queryString += `&categoryId=${categoryFilter}`;
  }

  // Using query string instead of query params object
  const { data: transactionsData, isLoading: transactionsLoading } = useQuery({
    queryKey: [queryString]
  });
  
  // Add debug logging
  console.log('Query string:', queryString);
  console.log('Transaction data from API:', transactionsData);
  
  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['/api/categories']
  });
  
  console.log('Categories from API:', categories);
  
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };
  
  const handleExport = () => {
    downloadTransactionsCSV(transactionsData?.data || []);
  };
  
  const getCategoryInfo = (categoryId: number) => {
    const category = categories?.find((cat: any) => cat.id === categoryId);
    return category || null;
  };
  
  const isLoading = transactionsLoading || categoriesLoading;
  
  const totalPages = transactionsData?.total 
    ? Math.ceil(transactionsData.total / 10) 
    : 1;
  
  return (
    <>
      <Header title="Transactions" />
      
      <div className="p-4 md:p-6">
        <Card className="mb-6">
          <CardContent className="p-4 md:p-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
              <Tabs defaultValue="all" className="w-full max-w-md" value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid grid-cols-3">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="income">Income</TabsTrigger>
                  <TabsTrigger value="expense">Expenses</TabsTrigger>
                </TabsList>
              </Tabs>
              
              <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
                <div className="relative">
                  <Input
                    type="text"
                    placeholder="Search transactions..."
                    value={searchTerm}
                    onChange={handleSearch}
                    className="w-full md:w-60"
                  />
                  <i className="fas fa-search absolute right-3 top-2.5 text-gray-400"></i>
                </div>
                
                <Select value={dateRange} onValueChange={setDateRange}>
                  <SelectTrigger className="w-full md:w-40">
                    <SelectValue placeholder="Date range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="this-month">This Month</SelectItem>
                    <SelectItem value="last-month">Last Month</SelectItem>
                    <SelectItem value="last-3-months">Last 3 Months</SelectItem>
                    <SelectItem value="this-year">This Year</SelectItem>
                    <SelectItem value="custom">Custom Range</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-full md:w-40">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories?.map((category: any) => (
                      <SelectItem key={category.id} value={category.id.toString()}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Button variant="outline" onClick={handleExport}>
                  <i className="fas fa-file-export mr-2"></i> Export
                </Button>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-gray-50">
                  <TableRow>
                    <TableHead className="font-medium text-xs uppercase">Date</TableHead>
                    <TableHead className="font-medium text-xs uppercase">Description</TableHead>
                    <TableHead className="font-medium text-xs uppercase">Category</TableHead>
                    <TableHead className="font-medium text-xs uppercase">
                      <div className="flex items-center">
                        Amount
                        <button 
                          onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                          className="ml-1 text-gray-500"
                        >
                          <i className={`fas fa-sort-${sortOrder === 'asc' ? 'up' : 'down'}`}></i>
                        </button>
                      </div>
                    </TableHead>
                    <TableHead className="font-medium text-xs uppercase">Status</TableHead>
                    <TableHead className="font-medium text-xs uppercase">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array(10).fill(0).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            <Skeleton className="h-8 w-8 rounded-full mr-4" />
                            <div>
                              <Skeleton className="h-4 w-32 mb-1" />
                              <Skeleton className="h-3 w-24" />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                        <TableCell><Skeleton className="h-8 w-16" /></TableCell>
                      </TableRow>
                    ))
                  ) : transactionsData?.data?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6 text-gray-500">
                        No transactions found
                      </TableCell>
                    </TableRow>
                  ) : (
                    transactionsData?.data?.map((transaction: any) => {
                      const category = getCategoryInfo(transaction.categoryId);
                      
                      return (
                        <TableRow key={transaction.id} className="hover:bg-gray-50">
                          <TableCell className="text-sm text-gray-500">
                            {formatDate(transaction.date)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <div className={`flex-shrink-0 h-8 w-8 rounded-full bg-${category?.color || 'gray'}-100 flex items-center justify-center`}>
                                <i className={`fas fa-${category?.icon || 'question'} text-${category?.color || 'gray'}-600`}></i>
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900">{transaction.description}</div>
                                <div className="text-xs text-gray-500">{transaction.payee}</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                              {category?.name || 'Uncategorized'}
                            </span>
                          </TableCell>
                          <TableCell className={`text-sm font-medium ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                            {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                          </TableCell>
                          <TableCell className="text-sm text-gray-500">
                            <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                              {transaction.status || 'Completed'}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                <i className="fas fa-pencil-alt text-gray-500"></i>
                              </Button>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                <i className="fas fa-trash-alt text-gray-500"></i>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
            
            {/* Pagination */}
            <div className="mt-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Showing{' '}
                  <span className="font-medium">{transactionsData?.data?.length ? (currentPage - 1) * 10 + 1 : 0}</span>
                  {' '}to{' '}
                  <span className="font-medium">
                    {Math.min(currentPage * 10, transactionsData?.total || 0)}
                  </span>
                  {' '}of{' '}
                  <span className="font-medium">{transactionsData?.total || 0}</span> results
                </p>
              </div>
              
              <div className="flex space-x-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                >
                  <i className="fas fa-chevron-left"></i>
                </Button>
                
                {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
                  const pageNum = i + 1;
                  return (
                    <Button
                      key={i}
                      variant={currentPage === pageNum ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </Button>
                  );
                })}
                
                {totalPages > 5 && (
                  <span className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
                    ...
                  </span>
                )}
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                >
                  <i className="fas fa-chevron-right"></i>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default Transactions;
