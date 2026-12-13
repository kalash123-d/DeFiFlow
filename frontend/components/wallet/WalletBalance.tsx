
"use client";

import {
  useAccount,
  useBalance,
  useChainId,
} from "wagmi";

import { formatUnits } from "viem";
import { useChains } from "wagmi";

import {
  Wallet,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

export default function WalletBalance() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const chains = useChains();

const currentChain = chains.find(
  (chain) => chain.id === chainId
);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useBalance({
    address,
    chainId,
    query: {
      enabled: isConnected && Boolean(address),
      refetchInterval: 15000,
    },
  });

  const formattedBalance = data
    ? formatUnits(data.value, data.decimals)
    : null;

  const displayBalance = formattedBalance !== null
    ? (() => {
        const [whole, fraction = ""] = formattedBalance.split(".");
        const trimmedFraction = fraction.slice(0, 6).replace(/0+$/, "");

        return (
          Number(whole).toLocaleString("en-US") +
          (trimmedFraction ? `.${trimmedFraction}` : "")
        );
      })()
    : null;

  if (!isConnected || !address) {
    return (
      <section className="rounded-2xl border border-white/10 bg-[#111B2D] p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-teal-400/10 p-3">
            <Wallet size={22} className="text-teal-400" />
          </div>

          <div>
            <h2 className="font-semibold text-white">
              Wallet Balance
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Connect your wallet to view your ETH balance.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-[#111B2D] p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-teal-400/10 p-3">
            <Wallet size={22} className="text-teal-400" />
          </div>

          <div>
            <h2 className="font-semibold text-white">
              Your ETH Balance
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              {address.slice(0, 6)}...{address.slice(-4)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isLoading}
          aria-label="Refresh wallet balance"
          className="rounded-lg border border-white/10 p-2 text-slate-400 transition hover:bg-white/5 hover:text-teal-400 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={isLoading ? "animate-spin" : ""}
          />
        </button>
      </div>

      <div className="mt-6">
        {isLoading && !data ? (
          <p className="animate-pulse text-lg text-slate-400">
            Fetching blockchain balance...
          </p>
        ) : isError ? (
          <div className="flex items-start gap-2 text-sm text-red-400">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>
              {error?.message ?? "Unable to fetch wallet balance."}
            </span>
          </div>
        ) : data ? (
          <>
            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="text-3xl font-bold text-white">
                {displayBalance}
              </h3>

              <span className="text-lg font-semibold text-teal-400">
                {data.symbol}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <CheckCircle2 size={14} className="text-teal-400" />

              <p className="text-xs text-slate-400">
                Live on-chain balance · {currentChain?.name ?? `Chain ID: ${chainId}`}
              </p>
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-400">
            Waiting for blockchain balance data...
          </p>
        )}
      </div>
    </section>
  );
}
