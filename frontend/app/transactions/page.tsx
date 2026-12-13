
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ExternalLink,
  Loader2,
  Search,
  ChevronLeft,
  ChevronRight,
  Wallet,
  RefreshCw,
  Network,
  X,
  Copy,
  Check,
  Clock3,
  Hash,
  Fuel,
  Layers,
  FileText,
} from "lucide-react";

import { useAccount, useChainId } from "wagmi";

import Sidebar from "@/components/layout/Sidebar";
import DashboardHeader from "@/components/dashboard/DashboardHeader";

import {
  getWalletTransactions,
  type WalletTransaction,
} from "@/services/transactionService";

type TransactionFilter = "All" | "Sent" | "Received";
type StatusFilter = "All" | "Confirmed" | "Pending" | "Failed";

const PAGE_SIZE = 10;

const TOKEN_STYLES: Record<string, string> = {
  ETH: "bg-indigo-500/15 text-indigo-300 border-indigo-400/20",
  USDC: "bg-blue-500/15 text-blue-300 border-blue-400/20",
  BTC: "bg-orange-500/15 text-orange-300 border-orange-400/20",
  SOL: "bg-purple-500/15 text-purple-300 border-purple-400/20",
  BNB: "bg-yellow-500/15 text-yellow-300 border-yellow-400/20",
};

function getTokenStyle(symbol: string) {
  return (
    TOKEN_STYLES[symbol.toUpperCase()] ??
    "bg-teal-400/10 text-teal-300 border-teal-400/20"
  );
}

function shortenAddress(value: string, start = 10, end = 8) {
  if (!value || value.length <= start + end) return value;
  return `${value.slice(0, start)}...${value.slice(-end)}`;
}

function DetailRow({
  label,
  value,
  copyable = false,
  copied,
  onCopy,
}: {
  label: string;
  value?: string | number;
  copyable?: boolean;
  copied?: boolean;
  onCopy?: () => void;
}) {
  const displayValue =
    value === undefined || value === null || value === ""
      ? "Not available"
      : String(value);

  return (
    <div className="flex flex-col gap-2 border-b border-white/5 py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs text-slate-500">{label}</span>

      <div className="flex min-w-0 items-center gap-2 sm:max-w-[65%]">
        <span className="break-all text-right text-xs font-medium text-slate-200">
          {displayValue}
        </span>

        {copyable && value && (
          <button
            type="button"
            onClick={onCopy}
            title={`Copy ${label}`}
            className="shrink-0 rounded-md p-1.5 text-slate-500 transition hover:bg-white/10 hover:text-teal-400"
          >
            {copied ? (
              <Check size={14} className="text-teal-400" />
            ) : (
              <Copy size={14} />
            )}
          </button>
        )}
      </div>
    </div>
  );
}

export default function TransactionsPage() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();

  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] =
    useState<TransactionFilter>("All");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("All");
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedTransaction, setSelectedTransaction] =
    useState<WalletTransaction | null>(null);

  const [copiedField, setCopiedField] = useState<string | null>(null);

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
              : "Unable to load transaction history."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadTransactions();

    return () => {
      active = false;
    };
  }, [address, chainId, isConnected]);

  // Close modal with Escape
  useEffect(() => {
    if (!selectedTransaction) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedTransaction(null);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [selectedTransaction]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const matchesType =
        typeFilter === "All" || tx.type === typeFilter;

      const matchesStatus =
        statusFilter === "All" || tx.status === statusFilter;

      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        tx.hash.toLowerCase().includes(searchText) ||
        tx.symbol.toLowerCase().includes(searchText) ||
        tx.asset.toLowerCase().includes(searchText) ||
        tx.from.toLowerCase().includes(searchText) ||
        tx.to.toLowerCase().includes(searchText);

      return matchesType && matchesStatus && matchesSearch;
    });
  }, [transactions, typeFilter, statusFilter, search]);

  const totalPages = Math.ceil(
    filteredTransactions.length / PAGE_SIZE
  );

  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [search, typeFilter, statusFilter]);

  async function refreshTransactions() {
    if (!address || !isConnected) return;

    setLoading(true);
    setError(null);

    try {
      const data = await getWalletTransactions(address, chainId);
      setTransactions(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to refresh transactions."
      );
    } finally {
      setLoading(false);
    }
  }

  async function copyValue(label: string, value?: string) {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);

      window.setTimeout(() => {
        setCopiedField((current) =>
          current === label ? null : current
        );
      }, 1800);
    } catch {
      setError("Unable to copy. Please copy the value manually.");
    }
  }

  const typeFilters: TransactionFilter[] = [
    "All",
    "Sent",
    "Received",
  ];

  const statusFilters: StatusFilter[] = [
    "All",
    "Confirmed",
    "Pending",
    "Failed",
  ];

  const networkName =
    chainId === 1
      ? "Ethereum Mainnet"
      : chainId === 11155111
      ? "Sepolia Testnet"
      : "Unsupported Network";

  const SelectedIcon =
    selectedTransaction?.type === "Received"
      ? ArrowDownLeft
      : ArrowUpRight;

  return (
    <main className="flex min-h-screen bg-[#080E1A]">
      <Sidebar />

      <div className="min-w-0 w-full flex-1 p-4 sm:p-6 lg:p-8">
        <DashboardHeader />

        {/* Page Heading */}
        <div className="mb-8 mt-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold text-white">
                Transaction History
              </h1>

              <p className="mt-2 text-sm text-slate-400">
                Track and manage your on-chain wallet activity.
              </p>
            </div>

            <button
              type="button"
              onClick={refreshTransactions}
              disabled={!isConnected || loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#111B2D] px-4 py-3 text-sm text-teal-400 transition hover:border-teal-400/30 hover:bg-teal-400/5 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        {/* Wallet Information */}
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#111B2D] p-5 transition hover:border-teal-400/20">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-teal-400/10 p-3 text-teal-400">
                <Wallet size={21} />
              </div>

              <div>
                <p className="text-xs text-slate-400">
                  Connected Wallet
                </p>

                <p className="mt-1 break-all text-sm font-medium text-white">
                  {isConnected && address
                    ? shortenAddress(address)
                    : "Not connected"}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111B2D] p-5 transition hover:border-blue-400/20">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-400/10 p-3 text-blue-400">
                <Network size={21} />
              </div>

              <div>
                <p className="text-xs text-slate-400">
                  Active Network
                </p>

                <p className="mt-1 text-sm font-medium text-white">
                  {isConnected ? networkName : "Not connected"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Transaction Section */}
        <section className="rounded-2xl border border-white/10 bg-[#111B2D] p-5 md:p-6">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-white">
                All Transactions
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                {filteredTransactions.length} matching records
              </p>
            </div>
          </div>

          {/* Search */}
          <div className="mb-5">
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080E1A] px-4 py-3 transition focus-within:border-teal-400/40">
              <Search size={17} className="text-slate-500" />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search hash, token or wallet address..."
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>
          </div>

          {/* Type Filters */}
          <div className="mb-5 flex flex-wrap gap-2">
            {typeFilters.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTypeFilter(item)}
                className={`rounded-lg px-4 py-2 text-xs font-medium transition ${
                  typeFilter === item
                    ? "border border-teal-400/30 bg-teal-400/10 text-teal-400"
                    : "border border-white/10 text-slate-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {/* Status Filters */}
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs text-slate-500">
              Status:
            </span>

            {statusFilters.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setStatusFilter(item)}
                className={`rounded-lg px-3 py-2 text-xs transition ${
                  statusFilter === item
                    ? "bg-white/10 text-white"
                    : "text-slate-500 hover:text-slate-300"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {/* Transaction Content */}
          {!isConnected ? (
            <div className="py-14 text-center">
              <Wallet className="mx-auto mb-3 text-slate-500" size={32} />

              <p className="font-medium text-white">
                Wallet not connected
              </p>

              <p className="mt-2 text-sm text-slate-400">
                Connect your wallet to view transaction history.
              </p>
            </div>
          ) : loading && transactions.length === 0 ? (
            <div className="py-14 text-center">
              <Loader2 className="mx-auto mb-3 animate-spin text-teal-400" size={30} />

              <p className="text-sm text-slate-400">
                Loading transactions...
              </p>
            </div>
          ) : error ? (
            <div className="py-12 text-center">
              <p className="font-medium text-red-400">
                Unable to load transactions
              </p>

              <p className="mt-2 text-sm text-slate-400">
                {error}
              </p>
            </div>
          ) : paginatedTransactions.length === 0 ? (
            <div className="py-14 text-center">
              <ArrowLeftRight className="mx-auto mb-3 text-slate-500" size={32} />

              <p className="font-medium text-white">
                No transactions found
              </p>

              <p className="mt-2 text-sm text-slate-400">
                Try changing your search or filters.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {paginatedTransactions.map((tx) => {
                const Icon =
                  tx.type === "Received"
                    ? ArrowDownLeft
                    : ArrowUpRight;

                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => {
                      setCopiedField(null);
                      setSelectedTransaction(tx);
                    }}
                    className="group flex w-full items-center justify-between gap-3 rounded-xl border border-white/5 bg-[#0C1525] p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-teal-400/30 hover:bg-[#111E31] hover:shadow-lg hover:shadow-teal-950/20"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-xs font-bold ${getTokenStyle(tx.symbol)}`}
                      >
                        {tx.symbol.slice(0, 5).toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <p className="font-medium text-white transition group-hover:text-teal-300">
                          {tx.type} {tx.symbol}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {tx.date}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {shortenAddress(tx.hash, 10, 8)}
                        </p>
                      </div>
                    </div>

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

                      <p className="mt-2 text-[10px] text-teal-400 opacity-0 transition group-hover:opacity-100">
                        View details →
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {isConnected && !error && filteredTransactions.length > 0 && (
            <div className="mt-7 flex flex-col justify-between gap-4 border-t border-white/5 pt-5 sm:flex-row sm:items-center">
              <p className="text-xs text-slate-400">
                Showing{" "}
                {(currentPage - 1) * PAGE_SIZE + 1}
                {" - "}
                {Math.min(
                  currentPage * PAGE_SIZE,
                  filteredTransactions.length
                )}{" "}
                of {filteredTransactions.length} transactions
              </p>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                  disabled={currentPage === 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft size={15} />
                  Previous
                </button>

                <span className="text-xs text-slate-400">
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1)
                    )
                  }
                  disabled={currentPage >= totalPages}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  Next
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Transaction Details Modal */}
      {selectedTransaction && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-md sm:p-6"
          onClick={() => setSelectedTransaction(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="transaction-modal-title"
            className="relative my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-[#101B2D] shadow-2xl shadow-black/50 animate-in fade-in zoom-in-95 duration-200"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Modal Accent */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-teal-400/70 to-transparent" />

            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/5 px-5 py-5 sm:px-7">
              <div>
                <h2
                  id="transaction-modal-title"
                  className="text-lg font-semibold text-white"
                >
                  Transaction Details
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Blockchain transaction information
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTransaction(null)}
                className="rounded-xl border border-white/10 p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Close transaction details"
              >
                <X size={18} />
              </button>
            </div>

            {/* Transaction Summary */}
            <div className="p-5 sm:p-7">
              <div className="rounded-2xl border border-white/5 bg-[#0B1423] p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border text-sm font-bold ${getTokenStyle(selectedTransaction.symbol)}`}
                    >
                      {selectedTransaction.symbol.slice(0, 5).toUpperCase()}
                    </div>

                    <div>
                      <p className="text-lg font-semibold text-white">
                        {selectedTransaction.type}{" "}
                        {selectedTransaction.symbol}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {selectedTransaction.network}
                      </p>
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-2xl font-bold tracking-tight text-white">
                      {selectedTransaction.amount}
                    </p>

                    <span
                      className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                        selectedTransaction.status === "Confirmed"
                          ? "bg-teal-400/10 text-teal-400"
                          : selectedTransaction.status === "Pending"
                          ? "bg-yellow-400/10 text-yellow-400"
                          : "bg-red-400/10 text-red-400"
                      }`}
                    >
                      {selectedTransaction.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Information Sections */}
              <div className="mt-6">
                <div className="mb-3 flex items-center gap-2">
                  <Hash size={15} className="text-teal-400" />

                  <h3 className="text-sm font-semibold text-white">
                    Transaction Information
                  </h3>
                </div>

                <div className="rounded-2xl border border-white/5 bg-[#0B1423] px-4">
                  <DetailRow
                    label="Transaction Hash"
                    value={selectedTransaction.hash}
                    copyable
                    copied={copiedField === "hash"}
                    onCopy={() =>
                      copyValue("hash", selectedTransaction.hash)
                    }
                  />

                  <DetailRow
                    label="Transaction Type"
                    value={selectedTransaction.isTokenTransfer
                      ? "ERC-20 Token Transfer"
                      : "Native ETH Transaction"}
                  />

                  <DetailRow
                    label="Asset"
                    value={`${selectedTransaction.asset} (${selectedTransaction.symbol})`}
                  />

                  <DetailRow
                    label="Amount"
                    value={selectedTransaction.amount}
                  />

                  <DetailRow
                    label="Status"
                    value={selectedTransaction.status}
                  />

                  <DetailRow
                    label="Timestamp"
                    value={selectedTransaction.date}
                  />
                </div>
              </div>

              {/* Addresses */}
              <div className="mt-6">
                <div className="mb-3 flex items-center gap-2">
                  <ArrowLeftRight size={15} className="text-blue-400" />

                  <h3 className="text-sm font-semibold text-white">
                    Wallet Addresses
                  </h3>
                </div>

                <div className="rounded-2xl border border-white/5 bg-[#0B1423] px-4">
                  <DetailRow
                    label="From Address"
                    value={selectedTransaction.from}
                    copyable
                    copied={copiedField === "from"}
                    onCopy={() =>
                      copyValue("from", selectedTransaction.from)
                    }
                  />

                  <DetailRow
                    label="To Address"
                    value={selectedTransaction.to}
                    copyable
                    copied={copiedField === "to"}
                    onCopy={() =>
                      copyValue("to", selectedTransaction.to)
                    }
                  />
                </div>
              </div>

              {/* Blockchain Information */}
              <div className="mt-6">
                <div className="mb-3 flex items-center gap-2">
                  <Layers size={15} className="text-purple-400" />

                  <h3 className="text-sm font-semibold text-white">
                    Blockchain Information
                  </h3>
                </div>

                <div className="rounded-2xl border border-white/5 bg-[#0B1423] px-4">
                  <DetailRow
                    label="Network"
                    value={selectedTransaction.network}
                  />

                  <DetailRow
                    label="Chain ID"
                    value={selectedTransaction.chainId}
                  />

                  <DetailRow
                    label="Block Number"
                    value={selectedTransaction.blockNumber}
                  />

                  {selectedTransaction.isTokenTransfer && (
                    <DetailRow
                      label="Token Contract"
                      value={selectedTransaction.contractAddress}
                      copyable
                      copied={copiedField === "contract"}
                      onCopy={() =>
                        copyValue(
                          "contract",
                          selectedTransaction.contractAddress
                        )
                      }
                    />
                  )}
                </div>
              </div>

              {/* Gas Information */}
              <div className="mt-6">
                <div className="mb-3 flex items-center gap-2">
                  <Fuel size={15} className="text-orange-400" />

                  <h3 className="text-sm font-semibold text-white">
                    Gas Information
                  </h3>
                </div>

                <div className="rounded-2xl border border-white/5 bg-[#0B1423] px-4">
                  <DetailRow
                    label="Gas Limit"
                    value={selectedTransaction.gas}
                  />

                  <DetailRow
                    label="Gas Used"
                    value={selectedTransaction.gasUsed}
                  />

                  <DetailRow
                    label="Gas Price (Wei)"
                    value={selectedTransaction.gasPrice}
                  />
                </div>

                <p className="mt-2 flex items-center gap-2 text-[11px] text-slate-500">
                  <Clock3 size={12} />
                  Missing fields are not available in the current API response.
                </p>
              </div>

              {/* Explorer Action */}
              <a
                href={selectedTransaction.explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 px-5 py-3.5 text-sm font-semibold text-[#06131A] shadow-lg shadow-teal-900/20 transition hover:-translate-y-0.5 hover:shadow-teal-500/20"
              >
                <FileText size={16} />
                View Full Transaction on Etherscan
                <ExternalLink size={15} />
              </a>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
