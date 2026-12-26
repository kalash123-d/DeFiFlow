import DashboardLayout from "@/app/dashboard/layout";
import Swap from "./Swap";

export const metadata = { title: "Swap | DeFiFlow" };

export default function SwapPage() {
  return (
    <DashboardLayout>
      <Swap />
    </DashboardLayout>
  );
}
