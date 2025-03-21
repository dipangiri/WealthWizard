import { Link } from "wouter";
import { cn } from "@/lib/utils";

type SidebarProps = {
  currentPath: string;
};

const Sidebar = ({ currentPath }: SidebarProps) => {
  const navItems = [
    { path: "/", label: "Dashboard", icon: "chart-pie" },
    { path: "/transactions", label: "Transactions", icon: "exchange-alt" },
    { path: "/budgets", label: "Budgets", icon: "money-bill-wave" },
    { path: "/reports", label: "Reports", icon: "chart-line" },
    { path: "/settings", label: "Settings", icon: "cog" },
  ];

  return (
    <aside className="bg-white shadow-md lg:w-64 w-full lg:fixed lg:h-screen overflow-y-auto z-10">
      <div className="p-5 border-b">
        <h1 className="text-2xl font-bold text-primary flex items-center">
          <i className="fas fa-wallet mr-2"></i> FinTrack
        </h1>
      </div>
      <nav className="py-5">
        <ul>
          {navItems.map((item) => (
            <li key={item.path} className="mb-1">
              <Link href={item.path}>
                <a
                  className={cn(
                    "flex items-center px-5 py-3",
                    currentPath === item.path
                      ? "text-gray-900 bg-gray-100 border-l-4 border-primary"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  )}
                >
                  <i className={`fas fa-${item.icon} w-6`}></i>
                  <span>{item.label}</span>
                </a>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;
