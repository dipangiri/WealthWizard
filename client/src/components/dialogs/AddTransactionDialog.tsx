import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

// Define the Category type to match what comes from the API
type Category = {
  id: number;
  name: string;
  type: string;
  icon: string;
  color: string;
};

type AddTransactionDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const AddTransactionDialog = ({ open, onOpenChange }: AddTransactionDialogProps) => {
  const { toast } = useToast();
  const [transactionType, setTransactionType] = useState<"expense" | "income">("expense");
  const [formData, setFormData] = useState({
    amount: "",
    date: new Date().toISOString().split('T')[0],
    categoryId: "",
    description: "",
    payee: "",
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
  });

  const createTransaction = useMutation({
    mutationFn: async (transaction: any) => {
      const res = await apiRequest('POST', '/api/transactions', transaction);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/summary'] });
      toast({
        title: "Success",
        description: "Transaction added successfully",
      });
      resetForm();
      onOpenChange(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add transaction. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.amount || !formData.categoryId || !formData.description) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }
    
    // Create a proper Date object but send as ISO string which will be parsed as Date by server
    const transaction = {
      amount: parseFloat(formData.amount),
      date: formData.date,  // Send as string in YYYY-MM-DD format
      categoryId: parseInt(formData.categoryId),
      description: formData.description,
      payee: formData.payee || undefined,
      type: transactionType,
      status: "completed",
    };
    
    console.log("Sending transaction:", transaction);
    createTransaction.mutate(transaction);
  };

  const resetForm = () => {
    setTransactionType("expense");
    setFormData({
      amount: "",
      date: new Date().toISOString().split('T')[0],
      categoryId: "",
      description: "",
      payee: "",
    });
  };

  const filteredCategories = categories.filter(category => category.type === transactionType);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Transaction</DialogTitle>
          <DialogDescription>
            Record a new income or expense transaction
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div>
              <Label className="block text-sm font-medium text-gray-700 mb-1">Transaction Type</Label>
              <div className="flex space-x-2">
                <Button
                  type="button"
                  className={`flex-1 py-2 ${transactionType === "expense" ? "bg-primary text-white" : "bg-gray-100 text-gray-700"}`}
                  onClick={() => setTransactionType("expense")}
                >
                  Expense
                </Button>
                <Button
                  type="button"
                  className={`flex-1 py-2 ${transactionType === "income" ? "bg-primary text-white" : "bg-gray-100 text-gray-700"}`}
                  onClick={() => setTransactionType("income")}
                >
                  Income
                </Button>
              </div>
            </div>
            
            <div>
              <Label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">Amount</Label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">$</span>
                <Input
                  id="amount"
                  name="amount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  className="pl-8"
                  value={formData.amount}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">Date</Label>
              <Input
                id="date"
                name="date"
                type="date"
                value={formData.date}
                onChange={handleInputChange}
                required
              />
            </div>
            
            <div>
              <Label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">Category</Label>
              <Select 
                value={formData.categoryId} 
                onValueChange={(value) => setFormData({...formData, categoryId: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {filteredCategories.map((category) => (
                    <SelectItem key={category.id} value={category.id.toString()}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">Description</Label>
              <Input
                id="description"
                name="description"
                type="text"
                placeholder="What was this transaction for?"
                value={formData.description}
                onChange={handleInputChange}
                required
              />
            </div>
            
            <div>
              <Label htmlFor="payee" className="block text-sm font-medium text-gray-700 mb-1">Merchant/Payee</Label>
              <Input
                id="payee"
                name="payee"
                type="text"
                placeholder="Where did this transaction occur?"
                value={formData.payee}
                onChange={handleInputChange}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              type="button" 
              variant="outline"
              onClick={() => {
                resetForm();
                onOpenChange(false);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createTransaction.isPending}>
              {createTransaction.isPending ? "Saving..." : "Save Transaction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddTransactionDialog;
