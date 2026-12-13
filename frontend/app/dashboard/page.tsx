
import Sidebar from "@/components/layout/Sidebar";

import DashboardHeader from "@/components/dashboard/DashboardHeader";
import PortfolioOverview from "@/components/dashboard/PortfolioOverview";
import PortfolioChart from "@/components/dashboard/PortfolioChart";
import AssetAllocation from "@/components/dashboard/AssetAllocation";
import RecentTransactions from "@/components/dashboard/RecentTransactions";
import AssetTable from "@/components/dashboard/AssetTable";
import WalletBalance from "@/components/wallet/WalletBalance";
import TokenBalance from "@/components/wallet/TokenBalance";

export default function DashboardPage() {
  return (
    <main className="flex min-h-screen bg-[#080E1A]">
      <Sidebar />

      <div className="min-w-0 flex-1 w-full p-4 sm:p-6 lg:p-8">
        <DashboardHeader />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <WalletBalance />
          <TokenBalance />
          <PortfolioOverview />
          <PortfolioChart />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <AssetAllocation />
            <RecentTransactions />
          </div>

          <AssetTable />
        </div>
      </div>
    </main>
  );
}
