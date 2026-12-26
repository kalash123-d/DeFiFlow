import DashboardLayout from "@/app/dashboard/layout";
import WalletAnalytics from "./WalletAnalytics";

export const metadata = { title: "Wallet analytics | DeFiFlow" };

export default function AnalyticsPage() {
  return (
    <DashboardLayout>
      <WalletAnalytics />
    </DashboardLayout>
  );
}
