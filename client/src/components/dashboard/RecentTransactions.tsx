import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate } from "@/lib/utils/formatters";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { downloadTransactionsCSV } from "@/lib/utils/csv";

type Transaction = {
  id: number;
  amount: number;
  description: string;
  date: string;
  type: string;
  categoryId: number;
  payee?: string;
  status: string;
  category?: {
    name: string;
    color: string;
    icon: string;
  };
};

const RecentTransactions = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  
  const { data: transactionsData, isLoading: transactionsLoading } = useQuery({
    queryKey: ['/api/transactions', { page: currentPage, limit: 5, search: searchTerm }],
  });
  
  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['/api/categories'],
  });
  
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
    ? Math.ceil(transactionsData.total / 5) 
    : 1;
  
  return (
    <section>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Recent Transactions</h3>
        <div className="flex space-x-2">
          <div className="relative">
            <Input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={handleSearch}
              className="text-sm rounded-lg pr-8"
            />
            <i className="fas fa-search absolute right-3 top-2.5 text-gray-400"></i>
          </div>
          <Button variant="outline" className="text-sm">
            <i className="fas fa-filter mr-1"></i> Filter
          </Button>
          <Button variant="outline" className="text-sm" onClick={handleExport}>
            <i className="fas fa-file-export mr-1"></i> Export
          </Button>
        </div>
      </div>
      
      <Card className="mb-4">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-gray-50">
              <TableRow>
                <TableHead className="font-medium text-xs uppercase">Date</TableHead>
                <TableHead className="font-medium text-xs uppercase">Description</TableHead>
                <TableHead className="font-medium text-xs uppercase">Category</TableHead>
                <TableHead className="font-medium text-xs uppercase">Amount</TableHead>
                <TableHead className="font-medium text-xs uppercase">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(5).fill(0).map((_, i) => (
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
                  </TableRow>
                ))
              ) : transactionsData?.data?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-6 text-gray-500">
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
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
        
        {/* Pagination */}
        <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200">
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Showing{' '}
                <span className="font-medium">{transactionsData?.data?.length ? (currentPage - 1) * 5 + 1 : 0}</span>
                {' '}to{' '}
                <span className="font-medium">
                  {Math.min(currentPage * 5, transactionsData?.total || 0)}
                </span>
                {' '}of{' '}
                <span className="font-medium">{transactionsData?.total || 0}</span> results
              </p>
            </div>
            <div>
              <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-2 py-2 rounded-l-md border text-sm font-medium"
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
                      className="relative inline-flex items-center px-4 py-2 border text-sm font-medium"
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
                
                {totalPages > 5 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(totalPages)}
                    className="relative inline-flex items-center px-4 py-2 border text-sm font-medium"
                  >
                    {totalPages}
                  </Button>
                )}
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="relative inline-flex items-center px-2 py-2 rounded-r-md border text-sm font-medium"
                >
                  <i className="fas fa-chevron-right"></i>
                </Button>
              </nav>
            </div>
          </div>
        </div>
      </Card>
    </section>
  );
};

export default RecentTransactions;
