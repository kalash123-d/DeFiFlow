
import { Bell, Search } from "lucide-react";

import ConnectWallet from "@/components/wallet/ConnectWallet";
import NetworkSwitcher from "@/components/wallet/NetworkSwitcher";

export default function DashboardHeader() {
  return (
    <header className="w-full min-w-0 border-b border-white/10 pb-6">

      {/* Title */}
      <div className="flex flex-col gap-4 2xl:flex-row 2xl:items-center 2xl:justify-between">

        <div className="min-w-0">
          <p className="text-sm text-slate-500">
            Welcome back
          </p>

          <h1 className="mt-1 text-2xl font-bold text-white">
            Dashboard Overview
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Monitor your digital assets and portfolio.
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex min-w-0 flex-wrap items-center gap-3">

          {/* Search */}
          <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-[#111B2D] px-3 py-3 2xl:flex">
            <Search size={17} className="text-slate-400" />
            <span className="text-sm text-slate-400">
              DeFiFlow Platform
            </span>
          </div>

          {/* Notifications */}
          <button
            type="button"
            aria-label="Notifications"
            className="shrink-0 rounded-xl border border-white/10 bg-[#111B2D] p-3 text-slate-300"
          >
            <Bell size={18} />
          </button>

          {/* Network and Wallet */}
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <NetworkSwitcher />
            <ConnectWallet />
          </div>

        </div>
      </div>
    </header>
  );
}
