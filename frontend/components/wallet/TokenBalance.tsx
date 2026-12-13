
"use client";

import {
  useAccount,
  useChainId,
  useChains,
  useReadContract,
} from "wagmi";

import { formatUnits } from "viem";

import {
  RefreshCw,
  Coins,
  AlertCircle,
} from "lucide-react";

import { supportedTokens } from "@/config/tokens";
import { erc20Abi } from "@/config/erc20Abi";

// Format token balances without losing precision
function formatTokenBalance(
  value: bigint,
  decimals: number
): string {
  const formatted = formatUnits(value, decimals);

  const [whole, fraction = ""] = formatted.split(".");

  const formattedWhole = BigInt(whole || "0").toLocaleString(
    "en-US"
  );

  const trimmedFraction = fraction
    .slice(0, 6)
    .replace(/0+$/, "");

  return trimmedFraction
    ? `${formattedWhole}.${trimmedFraction}`
    : formattedWhole;
}

function TokenBalanceRow({
  token,
  address,
  chainId,
}: {
  token: (typeof supportedTokens)[number];
  address: `0x${string}`;
  chainId: number;
}) {
  const tokenAddress = token.addresses[chainId];

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useReadContract({
    address: tokenAddress,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [address],
    chainId,
    query: {
      enabled: Boolean(tokenAddress),
      refetchInterval: 15000,
    },
  });

  const displayBalance =
    data !== undefined
      ? formatTokenBalance(data, token.decimals)
      : null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/5 py-5 last:border-0">

      {/* Token Information */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-500/10 text-sm font-bold text-blue-400">
          $
        </div>

        <div>
          <p className="font-medium text-white">
            {token.name}
          </p>

          <p className="text-xs text-slate-500">
            {token.symbol} · ERC-20
          </p>
        </div>
      </div>

      {/* Token Balance */}
      <div className="flex items-center gap-3">
        <div className="text-right">

          {!tokenAddress ? (
            <p className="text-xs text-yellow-400">
              Not configured
            </p>
          ) : isLoading ? (
            <p className="text-sm text-slate-400">
              Loading...
            </p>
          ) : isError ? (
            <p
              className="text-xs text-red-400"
              title={error?.message}
            >
              Read failed
            </p>
          ) : displayBalance !== null ? (
            <p className="font-semibold text-white">
              {displayBalance} {token.symbol}
            </p>
          ) : (
            <p className="text-sm text-slate-400">
              Waiting for balance...
            </p>
          )}

          <p className="mt-1 text-xs text-slate-500">
            {tokenAddress
              ? "Contract configured"
              : "Unsupported network"}
          </p>
        </div>

        {/* Manual Refresh */}
        {tokenAddress && (
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label={`Refresh ${token.symbol} balance`}
            className="rounded-lg border border-white/10 p-2 text-slate-400 transition hover:text-teal-400 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={isFetching ? "animate-spin" : ""}
            />
          </button>
        )}
      </div>
    </div>
  );
}

export default function TokenBalance() {
  const { address, isConnected } = useAccount();

  const chainId = useChainId();

  const chains = useChains();

  const currentChain = chains.find(
    (chain) => chain.id === chainId
  );

  if (!isConnected || !address) {
    return (
      <section className="rounded-2xl border border-white/10 bg-[#111B2D] p-6">
        <div className="flex items-center gap-3">
          <Coins size={22} className="text-teal-400" />

          <div>
            <h2 className="font-semibold text-white">
              Token Balances
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Connect your wallet to view ERC-20 token balances.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const hasSupportedTokens = supportedTokens.some(
    (token) => Boolean(token.addresses[chainId])
  );

  return (
    <section className="rounded-2xl border border-white/10 bg-[#111B2D] p-5 md:p-6">

      {/* Header */}
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-teal-400/10 p-3">
            <Coins size={22} className="text-teal-400" />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-white">
              Token Balances
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              On-chain ERC-20 assets · {currentChain?.name ?? `Chain ID: ${chainId}`}
            </p>
          </div>
        </div>
      </div>

      {/* Token List */}
      {!hasSupportedTokens ? (
        <div className="mt-5 flex items-center gap-2 text-sm text-yellow-400">
          <AlertCircle size={17} />

          No supported tokens configured for this network.
        </div>
      ) : (
        <div className="mt-4">
          {supportedTokens.map((token) => (
            <TokenBalanceRow
              key={`${chainId}-${token.symbol}`}
              token={token}
              address={address}
              chainId={chainId}
            />
          ))}
        </div>
      )}
    </section>
  );
}
