import { useState } from "react";
import { Button } from "@/components/ui/button";
import AddTransactionDialog from "@/components/dialogs/AddTransactionDialog";

type HeaderProps = {
  title: string;
  subtitle?: string;
};

const Header = ({ title, subtitle }: HeaderProps) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <header className="bg-white shadow-sm p-4 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
          {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
        </div>
        <div className="flex space-x-3">
          <Button 
            onClick={() => setIsDialogOpen(true)} 
            className="px-4 py-2 text-sm"
          >
            <i className="fas fa-plus mr-2"></i> Add Transaction
          </Button>
          <div className="relative">
            <button className="p-2 rounded-full hover:bg-gray-100" aria-label="User menu">
              <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-white">
                JD
              </div>
            </button>
          </div>
        </div>
      </header>

      <AddTransactionDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
      />
    </>
  );
};

export default Header;
