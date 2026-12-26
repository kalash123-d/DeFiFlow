import Link from "next/link";

import {
  ArrowLeft,
  History,
  Wallet,
  ShieldCheck,
  ChartPie,
} from "lucide-react";

import DashboardLayout from "@/app/dashboard/layout";

import AssetAllocation from "@/components/dashboard/AssetAllocation";
import AssetTable from "@/components/dashboard/AssetTable";

import WalletBalance from "@/components/wallet/WalletBalance";
import TokenBalance from "@/components/wallet/TokenBalance";
import ConnectWallet from "@/components/wallet/ConnectWallet";
import NetworkSwitcher from "@/components/wallet/NetworkSwitcher";

export const metadata = {
  title: "Portfolio | DeFiFlow",
  description:
    "Track your cryptocurrency holdings, wallet balances and asset allocation.",
};

export default function PortfolioPage() {
  return (
    <DashboardLayout>
      <main className="min-h-screen bg-[#080E1A] text-white">

        <div className="mx-auto max-w-[1600px] space-y-6 px-4 py-6 sm:px-6 lg:px-10">

          {/* Top Navigation */}
          <nav className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">

            <Link
              href="/dashboard"
              className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-teal-400"
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </Link>

            <Link
              href="/transactions"
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#111B2D] px-4 py-2.5 text-sm text-slate-300 transition hover:border-teal-400/40 hover:text-teal-400"
            >
              <History size={17} />
              Transaction History
            </Link>

          </nav>

          {/* Portfolio Header */}
          <header className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">

            <div>
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-400/10">
                  <Wallet
                    size={22}
                    className="text-teal-400"
                  />
                </div>

                <span className="text-sm font-semibold tracking-wider text-teal-400">
                  DEFI FLOW
                </span>
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                My Portfolio
              </h1>

              <p className="mt-2 text-sm text-slate-400">
                Track your wallet balances, digital assets and
                portfolio allocation.
              </p>
            </div>

            {/* Wallet Controls */}
            <div className="flex flex-wrap items-center gap-3">
              <NetworkSwitcher />
              <ConnectWallet />
            </div>

          </header>

          {/* Portfolio Information Banner */}
          <section className="relative overflow-hidden rounded-2xl border border-teal-400/20 bg-gradient-to-r from-teal-400/10 via-[#111B2D] to-[#111B2D] p-5 sm:p-6">

            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-teal-400/10 blur-3xl" />

            <div className="relative flex items-start gap-4">

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-400/10">
                <ShieldCheck
                  size={24}
                  className="text-teal-400"
                />
              </div>

              <div>
                <h2 className="text-base font-semibold text-white">
                  On-chain Portfolio Tracking
                </h2>

                <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-400">
                  Your ETH and USDC balances are retrieved directly
                  from your connected wallet. Ethereum Mainnet
                  supports USD valuation, while Sepolia displays
                  testnet token quantities.
                </p>
              </div>

            </div>
          </section>

          {/* Wallet Balance Section */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">

            <div className="min-w-0">
              <WalletBalance />
            </div>

            <div className="min-w-0">
              <TokenBalance />
            </div>

          </section>

          {/* Holdings Section Header */}
          <div className="flex items-center gap-3 pt-2">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10">
              <ChartPie
                size={21}
                className="text-indigo-400"
              />
            </div>

            <div>
              <h2 className="text-xl font-semibold text-white">
                Portfolio Breakdown
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Explore your asset distribution and individual holdings.
              </p>
            </div>

          </div>

          {/* Asset Allocation and Holdings */}
          <section className="grid grid-cols-1 items-start gap-6 2xl:grid-cols-3">

            {/* Allocation Chart */}
            <div className="min-w-0 2xl:col-span-1">
              <AssetAllocation />
            </div>

            {/* Asset Table */}
            <div className="min-w-0 2xl:col-span-2">
              <AssetTable />
            </div>

          </section>

          {/* Portfolio Information */}
          <section className="rounded-2xl border border-white/10 bg-[#111B2D] p-5 sm:p-6">

            <h2 className="mb-5 text-lg font-semibold text-white">
              Portfolio Information
            </h2>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">

              {/* Supported Assets */}
              <div className="rounded-xl border border-white/5 bg-[#080E1A] p-4">

                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Supported Assets
                </p>

                <div className="mt-3 flex flex-wrap gap-2">

                  <span className="rounded-lg bg-indigo-500/10 px-3 py-1.5 text-sm font-medium text-indigo-400">
                    ETH
                  </span>

                  <span className="rounded-lg bg-blue-500/10 px-3 py-1.5 text-sm font-medium text-blue-400">
                    USDC
                  </span>

                </div>

              </div>

              {/* Supported Networks */}
              <div className="rounded-xl border border-white/5 bg-[#080E1A] p-4">

                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Supported Networks
                </p>

                <div className="mt-3 flex flex-wrap gap-2">

                  <span className="rounded-lg bg-teal-400/10 px-3 py-1.5 text-sm font-medium text-teal-400">
                    Ethereum
                  </span>

                  <span className="rounded-lg bg-purple-500/10 px-3 py-1.5 text-sm font-medium text-purple-400">
                    Sepolia
                  </span>

                </div>

              </div>

              {/* Data Source */}
              <div className="rounded-xl border border-white/5 bg-[#080E1A] p-4">

                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Balance Data Source
                </p>

                <div className="mt-3 flex items-center gap-2">

                  <ShieldCheck
                    size={18}
                    className="text-teal-400"
                  />

                  <span className="text-sm font-medium text-slate-200">
                    Ethereum Blockchain
                  </span>

                </div>

              </div>

            </div>

          </section>

          {/* Footer */}
          <footer className="border-t border-white/10 py-5">

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

              <p className="text-xs text-slate-500">
                  © DeFiFlow. All rights reserved.
              </p>

              <p className="text-xs text-slate-500">
                USD estimates use the available ETH market price
                and a $1 reference value for USDC.
              </p>

            </div>

          </footer>

        </div>
      </main>
    </DashboardLayout>
  );
}