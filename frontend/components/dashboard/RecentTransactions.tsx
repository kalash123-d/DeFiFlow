
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ExternalLink,
  Loader2,
  RefreshCw,
  Wallet,
  Network,
} from "lucide-react";

import { useAccount, useChainId } from "wagmi";

import {
  getWalletTransactions,
  type WalletTransaction,
} from "@/services/transactionService";

type TransactionFilter = "All" | "Sent" | "Received";

const TOKEN_STYLES: Record<string, string> = {
  ETH: "bg-indigo-500/15 text-indigo-300",
  USDC: "bg-blue-500/15 text-blue-300",
  BTC: "bg-orange-500/15 text-orange-300",
  SOL: "bg-purple-500/15 text-purple-300",
  BNB: "bg-yellow-500/15 text-yellow-300",
};

function getTokenStyle(symbol: string) {
  return (
    TOKEN_STYLES[symbol.toUpperCase()] ??
    "bg-teal-400/10 text-teal-400"
  );
}

export default function RecentTransactions() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();

  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<TransactionFilter>("All");

  const networkName =
    chainId === 1
      ? "Ethereum Mainnet"
      : chainId === 11155111
      ? "Sepolia Testnet"
      : "Unsupported Network";

  useEffect(() => {
    let active = true;

    async function loadTransactions() {
      if (!isConnected || !address) {
        setTransactions([]);
        setError(null);
        setLoading(false);
        return;
      }

      if (![1, 11155111].includes(chainId)) {
        setTransactions([]);
        setError("Please connect to Ethereum Mainnet or Sepolia.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const data = await getWalletTransactions(address, chainId);

        if (active) {
          setTransactions(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load transactions."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadTransactions();

    const interval = setInterval(loadTransactions, 60000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [address, chainId, isConnected]);

  const filteredTransactions = useMemo(() => {
    if (filter === "All") return transactions;

    return transactions.filter((tx) => tx.type === filter);
  }, [transactions, filter]);

  const filters: TransactionFilter[] = ["All", "Sent", "Received"];

  return (
    <section className="rounded-2xl border border-white/10 bg-[#111B2D] p-5 md:p-6">

      {/* Header */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Recent Transactions
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Latest blockchain wallet activity
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">
            {filteredTransactions.length} records
          </span>

          <Link
            href="/transactions"
            className="whitespace-nowrap text-xs font-medium text-teal-400 transition hover:text-teal-300"
          >
            View All →
          </Link>
        </div>
      </div>

      {/* Network Indicator */}
      {isConnected && !error && (
        <div className="mb-5 flex items-center gap-2">
          <Network size={14} className="text-teal-400" />

          <span className="text-xs text-slate-400">
            Connected network:
          </span>

          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
              chainId === 1
                ? "bg-blue-400/10 text-blue-400"
                : "bg-purple-400/10 text-purple-400"
            }`}
          >
            {networkName}
          </span>
        </div>
      )}

      {/* Transaction Filters */}
      {isConnected && !error && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-lg px-4 py-2 text-xs font-medium transition ${
                filter === item
                  ? "border border-teal-400/30 bg-teal-400/10 text-teal-400"
                  : "border border-white/10 bg-transparent text-slate-400 hover:border-white/20 hover:text-white"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      )}

      {/* Wallet Not Connected */}
      {!isConnected ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <Wallet className="mb-3 text-slate-500" size={30} />

          <p className="font-medium text-white">
            Wallet not connected
          </p>

          <p className="mt-1 text-sm text-slate-400">
            Connect your wallet to view transaction history.
          </p>
        </div>

      ) : loading && transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10">
          <Loader2 className="mb-3 animate-spin text-teal-400" size={28} />

          <p className="text-sm text-slate-400">
            Loading blockchain transactions...
          </p>
        </div>

      ) : error ? (
        <div className="py-8 text-center">
          <p className="font-medium text-red-400">
            Unable to load transactions
          </p>

          <p className="mt-2 text-sm text-slate-400">
            {error}
          </p>
        </div>

      ) : filteredTransactions.length === 0 ? (
        <div className="py-10 text-center">
          <ArrowLeftRight
            className="mx-auto mb-3 text-slate-500"
            size={30}
          />

          <p className="font-medium text-white">
            {transactions.length === 0
              ? "No transactions found"
              : `No ${filter.toLowerCase()} transactions`}
          </p>

          <p className="mt-1 text-sm text-slate-400">
            {transactions.length === 0
              ? "Your wallet activity will appear here."
              : "Try selecting another transaction filter."}
          </p>
        </div>

      ) : (
        <div className="space-y-5">
          {filteredTransactions.map((tx) => {
            const Icon =
              tx.type === "Received"
                ? ArrowDownLeft
                : ArrowUpRight;

            return (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 border-b border-white/5 pb-4 last:border-0 last:pb-0"
              >
                {/* Transaction Identity */}
                <div className="flex min-w-0 items-center gap-3">

                  {/* Token Badge */}
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${getTokenStyle(tx.symbol)}`}
                  >
                    {tx.symbol.slice(0, 5).toUpperCase()}
                  </div>

                  {/* Transaction Details */}
                  <div className="min-w-0">
                    <p className="font-medium text-white">
                      {tx.type} {tx.symbol}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {tx.date}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                        <Icon size={11} />
                        {tx.type}
                      </span>

                      <a
                        href={tx.explorerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-teal-400 hover:text-teal-300"
                      >
                        {tx.hash.slice(0, 8)}...
                        {tx.hash.slice(-6)}
                        <ExternalLink size={11} />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Amount and Status */}
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold text-white">
                    {tx.amount}
                  </p>

                  <span
                    className={`mt-2 inline-block rounded-full px-2 py-1 text-[10px] font-medium ${
                      tx.status === "Confirmed"
                        ? "bg-teal-400/10 text-teal-400"
                        : tx.status === "Pending"
                        ? "bg-yellow-400/10 text-yellow-400"
                        : "bg-red-400/10 text-red-400"
                    }`}
                  >
                    {tx.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer */}
      {isConnected && (
        <div className="mt-5 flex items-center justify-between border-t border-white/5 pt-4">
          <p className="text-xs text-slate-500">
            Refreshes every 60 seconds
          </p>

          <button
            type="button"
            onClick={async () => {
              if (!address) return;

              setLoading(true);
              setError(null);

              try {
                const data = await getWalletTransactions(
                  address,
                  chainId
                );

                setTransactions(data);
              } catch (err) {
                setError(
                  err instanceof Error
                    ? err.message
                    : "Unable to load transactions."
                );
              } finally {
                setLoading(false);
              }
            }}
            disabled={loading}
            className="inline-flex items-center gap-2 text-xs text-teal-400 transition hover:text-teal-300 disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      )}
    </section>
  );
}
