"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { mainnet, sepolia } from "wagmi/chains";
import { formatEther, parseEther } from "viem";
import { ArrowLeft, ArrowUpRight, RefreshCw, Activity } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import ConnectWallet from "@/components/wallet/ConnectWallet";
import NetworkSwitcher from "@/components/wallet/NetworkSwitcher";
import {
  getWalletTransactions,
  type WalletTransaction,
} from "@/services/transactionService";

const day = 86400;
const panel = "rounded-2xl border border-white/10 bg-[#111B2D] p-5";
const statuses = ["Confirmed", "Failed", "Pending"] as const;
const colors = ["#2dd4bf", "#fb7185", "#fbbf24"];

function summarize(
  rows: WalletTransaction[],
  address: string,
  days: number,
  now: number,
) {
  const start = (Math.floor(now / day) - days + 1) * day;
  const daily = Array.from({ length: days }, (_, i) => ({
    date: new Date((start + i * day) * 1000).toISOString().slice(5),
    Confirmed: 0,
    Failed: 0,
    Pending: 0,
  }));
  const totals = { Confirmed: 0, Failed: 0, Pending: 0 };
  const wallet = address.toLowerCase();
  const unique = new Map<string, WalletTransaction>();
  let transfers = 0;
  for (const row of rows) {
    if (!(row.timestamp >= start && row.timestamp <= now)) continue;
    if (row.isTokenTransfer && row.status === "Confirmed") transfers++;
    // Prefer the transaction receipt over a transfer log from the same hash.
    const hash = row.hash.toLowerCase();
    if (!unique.has(hash) || !row.isTokenTransfer) unique.set(hash, row);
  }
  let sent = BigInt(0),
    received = BigInt(0),
    fees = BigInt(0);
  let missingFee = false;
  for (const tx of unique.values()) {
    daily[Math.floor((tx.timestamp - start) / day)][tx.status]++;
    totals[tx.status]++;
    if (tx.isTokenTransfer) continue;
    const outgoing = tx.from.toLowerCase() === wallet;
    const incoming = tx.to.toLowerCase() === wallet;
    // Reverted calls still consume gas. Only the sender pays.
    if (outgoing && tx.status !== "Pending") {
      if (
        tx.gasUsed &&
        tx.gasPrice &&
        /^\d+$/.test(tx.gasUsed) &&
        /^\d+$/.test(tx.gasPrice)
      ) {
        fees += BigInt(tx.gasUsed) * BigInt(tx.gasPrice);
      } else missingFee = true;
    }
    if (tx.status !== "Confirmed" || outgoing === incoming) continue;
    const amount = parseEther(tx.amount.split(" ")[0].replace(/^[+-]/, ""));
    if (outgoing) sent += amount;
    else received += amount;
  }
  return {
    daily,
    totals,
    transfers,
    sent,
    received,
    fees: missingFee ? null : fees,
    count: unique.size,
    recent: Array.from(unique.values()).slice(0, 5),
    limited: [true, false].some((token) => {
      const group = rows.filter((row) => row.isTokenTransfer === token);
      return group.length >= 100 && group[group.length - 1].timestamp >= start;
    }),
  };
}

function eth(value: bigint | null) {
  if (value === null) return "Unavailable";
  const exact = formatEther(value);
  return (
    <span title={exact + " ETH"}>
      {Number(exact).toLocaleString("en-US", { maximumSignificantDigits: 6 })}{" "}
      ETH
    </span>
  );
}

function Report({ address, chainId }: { address: string; chainId: number }) {
  const [days, setDays] = useState(30);
  const query = useQuery({
    queryKey: ["wallet-analytics", chainId, address],
    queryFn: async () => {
      const rows = await getWalletTransactions(address, chainId);
      return { rows, now: Math.floor(Date.now() / 1000) };
    },
    staleTime: 30000,
    refetchInterval: 60000,
    retry: 1,
  });
  const stats =
    query.data && summarize(query.data.rows, address, days, query.data.now);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-xl border border-white/10 p-1">
          {[7, 30, 90].map((n) => (
            <button
              key={n}
              aria-pressed={days === n}
              onClick={() => setDays(n)}
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 hover:bg-white/5 aria-pressed:bg-teal-300 aria-pressed:text-slate-950"
            >
              {n}D
            </button>
          ))}
        </div>
        <button
          disabled={query.isFetching}
          onClick={() => query.refetch()}
          className="flex items-center gap-2 text-sm text-slate-300 hover:text-teal-300"
        >
          <RefreshCw
            size={16}
            className={query.isFetching ? "animate-spin" : ""}
          />
          {query.isFetching
            ? "Updating…"
            : query.data
              ? "Refresh · " +
                new Date(query.data.now * 1000).toISOString().slice(11, 19) +
                " UTC"
              : "Retry"}
        </button>
      </div>
      {query.isError && (
        <p role="alert" className="text-rose-300">
          Couldn’t load activity. Check the transaction API and Etherscan
          configuration. {stats && "Showing the previous result."}
        </p>
      )}
      {query.isPending && <p role="status">Loading wallet activity…</p>}
      {stats &&
        (stats.count === 0 ? (
          <p className={panel}>
            No transactions found in the last {days} UTC calendar days.
          </p>
        ) : (
          <>
            {stats.limited && (
              <p className="rounded-xl bg-amber-400/10 p-4 text-sm text-amber-200">
                The history limit was reached within this period. Earlier
                activity may be missing from all charts and totals.
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ["Transactions", stats.count],
                ["Received", eth(stats.received)],
                ["Sent", eth(stats.sent)],
                ["Gas paid", eth(stats.fees)],
              ].map(([label, value]) => (
                <div key={String(label)} className={panel}>
                  <p className="text-sm text-slate-400">{label}</p>
                  <p className="mt-3 break-words text-2xl font-semibold tabular-nums">
                    {value}
                  </p>
                </div>
              ))}
            </div>
            <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
              <section className={panel + " min-w-0"}>
                <h2 className="font-semibold">Daily transactions</h2>
                <p className="mt-1 text-xs text-slate-400">
                  UTC calendar days · Month-day
                </p>
                <div className="mt-5 h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.daily}>
                      <CartesianGrid vertical={false} stroke="#273449" />
                      <XAxis
                        dataKey="date"
                        stroke="#94a3b8"
                        fontSize={12}
                        minTickGap={24}
                      />
                      <YAxis
                        allowDecimals={false}
                        width={32}
                        stroke="#94a3b8"
                        fontSize={12}
                      />
                      <Tooltip
                        cursor={{ fill: "#ffffff09" }}
                        contentStyle={{
                          background: "#080E1A",
                          border: "1px solid #334155",
                          borderRadius: 12,
                        }}
                      />
                      {statuses.map((s, i) => (
                        <Bar
                          key={s}
                          dataKey={s}
                          stackId="tx"
                          fill={colors[i]}
                          maxBarSize={32}
                          isAnimationActive={false}
                        />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
              <section className={panel}>
                <h2 className="font-semibold">Transaction status</h2>
                <div className="my-6 flex h-2 overflow-hidden rounded-full">
                  {statuses.map((s, i) => (
                    <div
                      key={s}
                      style={{
                        background: colors[i],
                        width: (stats.totals[s] / stats.count) * 100 + "%",
                      }}
                    />
                  ))}
                </div>
                {statuses.map((s, i) => (
                  <div key={s} className="mb-4 flex items-center gap-2 text-sm">
                    <span
                      className="size-2 rounded-full"
                      style={{ background: colors[i] }}
                    />
                    {s}
                    <strong className="ml-auto">{stats.totals[s]}</strong>
                  </div>
                ))}
                <div className="mt-6 border-t border-white/10 pt-5 text-sm text-slate-300">
                  Confirmed ERC-20 transfers{" "}
                  <strong className="float-right">{stats.transfers}</strong>
                </div>
              </section>
            </div>
            <section className={panel}>
              <div className="mb-3 flex justify-between gap-3">
                <h2 className="font-semibold">Recent activity</h2>
                <Link className="text-sm text-teal-300" href="/transactions">
                  View history →
                </Link>
              </div>
              {stats.recent.map((tx) => (
                <a
                  key={tx.hash}
                  href={tx.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-wrap items-center gap-3 border-t border-white/5 py-3 text-sm hover:text-teal-300"
                >
                  <span className="font-mono">
                    {tx.hash.slice(0, 8)}…{tx.hash.slice(-6)}
                  </span>
                  <span className="text-slate-400">
                    {new Date(tx.timestamp * 1000)
                      .toISOString()
                      .slice(0, 16)
                      .replace("T", " ")}{" "}
                    UTC
                  </span>
                  <span className="ml-auto">{tx.status}</span>
                  <ArrowUpRight size={16} />
                </a>
              ))}
            </section>
          </>
        ))}
      <p className="text-xs leading-5 text-slate-400">
        Etherscan · Latest 100 normal transactions and 100 ERC-20 transfers,
        counted once per transaction hash. Token transfers are counted
        separately by event. ETH totals include confirmed direct transfers only,
        excluding self-transfers and internal calls. Gas uses gas used × gas
        price on outgoing mined transactions, including failures.
      </p>
    </>
  );
}

export default function WalletAnalytics() {
  const { address, chainId, isConnected } = useAccount();
  return (
    <main className="min-h-screen bg-[#080E1A] text-white">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-teal-300"
        >
          <ArrowLeft size={16} /> Dashboard
        </Link>
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="mb-2 flex items-center gap-2 text-sm text-teal-300">
              <Activity size={18} /> DeFiFlow
            </p>
            <h1 className="text-3xl font-bold tracking-tight">
              Wallet analytics
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <NetworkSwitcher />
            <ConnectWallet />
          </div>
        </header>
        {!isConnected || !address ? (
          <p className={panel}>
            Connect your wallet to explore transaction activity, ETH transfers
            and gas costs.
          </p>
        ) : chainId !== mainnet.id && chainId !== sepolia.id ? (
          <p role="alert">
            Switch to Ethereum Mainnet or Sepolia to view analytics.
          </p>
        ) : (
          <>
            {chainId === sepolia.id && (
              <p className="text-sm text-amber-200">
                Sepolia testnet · All amounts are test ETH.
              </p>
            )}
            <Report address={address} chainId={chainId} />
          </>
        )}
      </div>
    </main>
  );
}
