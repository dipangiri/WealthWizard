import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import Header from "@/components/layout/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { formatCurrency, formatDate } from "@/lib/utils/formatters";
import { downloadTransactionsCSV } from "@/lib/utils/csv";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ApiTransaction, Category, PaginatedTransactions } from "@/lib/api-types";

const Transactions = () => {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab] = useState("all");
  const [dateRange, setDateRange] = useState("this-month");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("desc");
  const [editingTransaction, setEditingTransaction] = useState<ApiTransaction | null>(null);
  
  const { data: transactionsData, isLoading: transactionsLoading } = useQuery<PaginatedTransactions>({
    queryKey: ['/api/transactions', {
      page: currentPage,
      limit: 10,
      search: searchTerm,
      type: activeTab === "all" ? undefined : activeTab,
      categoryId: categoryFilter === "all" ? undefined : categoryFilter,
      sortField: "date",
      sortDirection: sortOrder,
      ...dateRangeParams(dateRange),
    }],
  });
  
  // Categories
  const { data: categories, isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ['/api/categories']
  });

  const updateTransaction = useMutation({
    mutationFn: async (transaction: ApiTransaction) => {
      const res = await apiRequest('PUT', `/api/transactions/${transaction.id}`, transaction);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/summary'] });
      setEditingTransaction(null);
      toast({ title: "Transaction Updated", description: "Your transaction was saved." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update transaction.", variant: "destructive" });
    },
  });

  const deleteTransaction = useMutation({
    mutationFn: async (id: number) => apiRequest('DELETE', `/api/transactions/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/summary'] });
      toast({ title: "Transaction Deleted", description: "The transaction was removed." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete transaction.", variant: "destructive" });
    },
  });
  
  // Handlers
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };
  
  const handleExport = () => {
    if (transactionsData && transactionsData.data) {
      downloadTransactionsCSV(transactionsData.data);
    }
  };
  
  const getCategoryInfo = (categoryId: number) => {
    if (!categories) return null;
    return categories.find((cat) => cat.id === categoryId) || null;
  };
  
  const isLoading = transactionsLoading || categoriesLoading;
  
  const totalPages = transactionsData && transactionsData.total 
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
                    {categories && categories.map((category) => (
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
                  ) : transactionsData && transactionsData.data && transactionsData.data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6 text-gray-500">
                        No transactions found
                      </TableCell>
                    </TableRow>
                  ) : transactionsData && transactionsData.data && (
                    transactionsData.data.map((transaction) => {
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
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                onClick={() => setEditingTransaction(transaction)}
                              >
                                <i className="fas fa-pencil-alt text-gray-500"></i>
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                onClick={() => deleteTransaction.mutate(transaction.id)}
                                disabled={deleteTransaction.isPending}
                              >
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
                  <span className="font-medium">
                    {transactionsData?.data?.length ? (currentPage - 1) * 10 + 1 : 0}
                  </span>
                  {' '}to{' '}
                  <span className="font-medium">
                    {transactionsData?.data?.length ? 
                      Math.min(currentPage * 10, transactionsData.total || 0) : 0}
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

      <Dialog open={!!editingTransaction} onOpenChange={(open) => !open && setEditingTransaction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Transaction</DialogTitle>
            <DialogDescription>Update the saved transaction details.</DialogDescription>
          </DialogHeader>

          {editingTransaction && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-type" className="text-right">Type</Label>
                <Select
                  value={editingTransaction.type}
                  onValueChange={(value) => setEditingTransaction({ ...editingTransaction, type: value })}
                >
                  <SelectTrigger id="edit-type" className="col-span-3">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="income">Income</SelectItem>
                    <SelectItem value="expense">Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-amount" className="text-right">Amount</Label>
                <Input
                  id="edit-amount"
                  type="number"
                  step="0.01"
                  className="col-span-3"
                  value={editingTransaction.amount}
                  onChange={(e) => setEditingTransaction({ ...editingTransaction, amount: Number(e.target.value) })}
                />
              </div>

              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-date" className="text-right">Date</Label>
                <Input
                  id="edit-date"
                  type="date"
                  className="col-span-3"
                  value={String(editingTransaction.date).slice(0, 10)}
                  onChange={(e) => setEditingTransaction({ ...editingTransaction, date: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-category" className="text-right">Category</Label>
                <Select
                  value={editingTransaction.categoryId.toString()}
                  onValueChange={(value) => setEditingTransaction({ ...editingTransaction, categoryId: Number(value) })}
                >
                  <SelectTrigger id="edit-category" className="col-span-3">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories
                      ?.filter((category) => category.type === editingTransaction.type)
                      .map((category) => (
                        <SelectItem key={category.id} value={category.id.toString()}>
                          {category.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-description" className="text-right">Description</Label>
                <Input
                  id="edit-description"
                  className="col-span-3"
                  value={editingTransaction.description}
                  onChange={(e) => setEditingTransaction({ ...editingTransaction, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-payee" className="text-right">Payee</Label>
                <Input
                  id="edit-payee"
                  className="col-span-3"
                  value={editingTransaction.payee || ""}
                  onChange={(e) => setEditingTransaction({ ...editingTransaction, payee: e.target.value })}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingTransaction(null)}>Cancel</Button>
            <Button
              onClick={() => editingTransaction && updateTransaction.mutate(editingTransaction)}
              disabled={updateTransaction.isPending}
            >
              {updateTransaction.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

function dateRangeParams(dateRange: string) {
  const now = new Date();
  const start = new Date(now);
  const end = new Date(now);

  if (dateRange === "this-month") {
    start.setDate(1);
  } else if (dateRange === "last-month") {
    start.setMonth(now.getMonth() - 1, 1);
    end.setMonth(now.getMonth(), 0);
  } else if (dateRange === "last-3-months") {
    start.setMonth(now.getMonth() - 2, 1);
  } else if (dateRange === "this-year") {
    start.setMonth(0, 1);
  } else {
    return {};
  }

  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

export default Transactions;
