
"use client";

import { useState } from "react";

import {
  useAccount,
  useBalance,
  useChainId,
  useReadContract,
} from "wagmi";

import { mainnet } from "wagmi/chains";

import {
  formatUnits,
  zeroAddress,
} from "viem";

import {
  Search,
  RefreshCw,
} from "lucide-react";

import { useMarketData } from "@/components/providers/marketdataprovider";

import { supportedTokens } from "@/config/tokens";
import { erc20Abi } from "@/config/erc20Abi";

const formatUSD = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const formatTokenAmount = (
  value: bigint,
  decimals: number
) => {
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
};

export default function AssetTable() {
  const [search, setSearch] = useState("");

  const { address, isConnected } = useAccount();

  const chainId = useChainId();

  const {
    marketData,
    loading: marketLoading,
    error: marketError,
    refreshMarketData,
  } = useMarketData();

  // Read actual native ETH balance
  const {
    data: ethData,
    isLoading: ethLoading,
    isFetching: ethFetching,
    refetch: refreshEth,
  } = useBalance({
    address,
    chainId,
    query: {
      enabled: Boolean(isConnected && address),
      refetchInterval: 15000,
    },
  });

  // Find configured USDC contract
  const usdcToken = supportedTokens.find(
    (token) => token.symbol === "USDC"
  );

  const usdcAddress =
    usdcToken?.addresses[chainId] ?? zeroAddress;

  // Read actual USDC balance from its ERC-20 contract
  const {
    data: usdcData,
    isLoading: usdcLoading,
    isFetching: usdcFetching,
    refetch: refreshUsdc,
  } = useReadContract({
    address: usdcAddress,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [address ?? zeroAddress],
    chainId,
    query: {
      enabled: Boolean(
        isConnected &&
        address &&
        usdcAddress !== zeroAddress
      ),
      refetchInterval: 15000,
    },
  });

  const isMainnet = chainId === mainnet.id;

  // ETH market price is available only when market data succeeds
  const ethPrice =
    marketData.ETH?.status === "success" &&
    typeof marketData.ETH.price === "number"
      ? marketData.ETH.price
      : undefined;

  // Mainnet USDC uses a $1 reference value
  const usdcPrice = isMainnet ? 1 : undefined;

  // Convert actual wallet balances
  const ethAmount =
    ethData !== undefined
      ? Number(formatUnits(ethData.value, ethData.decimals))
      : null;

  const usdcAmount =
    usdcData !== undefined && usdcToken
      ? Number(formatUnits(usdcData, usdcToken.decimals))
      : null;

  const assets = [
    {
      name: "Ethereum",
      symbol: "ETH",
      initials: "Ξ",
      color: "bg-indigo-500/15 text-indigo-400",
      amount: ethAmount,
      price: isMainnet ? ethPrice : undefined,
      loading: ethLoading,
      status: ethData ? "On-chain balance" : "Waiting for balance",
    },
    {
      name: "USD Coin",
      symbol: "USDC",
      initials: "$",
      color: "bg-blue-500/15 text-blue-400",
      amount: usdcAmount,
      price: usdcPrice,
      loading: usdcLoading,
      status: usdcAddress !== zeroAddress
        ? "On-chain balance"
        : "Unsupported network",
    },
  ];

  const filteredAssets = assets.filter(
    (asset) =>
      asset.name.toLowerCase().includes(search.toLowerCase()) ||
      asset.symbol.toLowerCase().includes(search.toLowerCase())
  );

  const refreshing =
    ethFetching || usdcFetching || marketLoading;

  async function handleRefresh() {
    await Promise.all([
      refreshEth(),
      refreshUsdc(),
      refreshMarketData(),
    ]);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111B2D]">

      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-white/10 p-5 md:flex-row md:items-center md:justify-between md:p-6">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Your Assets
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            {isConnected
              ? "Actual wallet balances · On-chain data"
              : "Connect your wallet to view your assets"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={!isConnected || refreshing}
            className="rounded-lg border border-white/10 p-2 text-slate-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
            aria-label="Refresh wallet balances"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
          </button>

          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#080E1A] px-3 py-2">
            <Search size={17} className="text-slate-400" />

            <input
              type="text"
              placeholder="Search assets..."
              aria-label="Search assets"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500 md:w-40"
            />
          </div>
        </div>
      </div>

      {/* Wallet Connection Message */}
      {!isConnected && (
        <div className="border-b border-yellow-500/20 bg-yellow-500/5 px-6 py-4 text-sm text-yellow-400">
          Connect MetaMask to view your actual wallet balances.
        </div>
      )}

      {/* Market Price Error */}
      {marketError && (
        <div className="border-b border-red-500/20 bg-red-500/10 px-6 py-3 text-sm text-red-400">
          Market prices unavailable. Wallet balances can still be displayed.
        </div>
      )}

      {/* Testnet Notice */}
      {isConnected && !isMainnet && (
        <div className="border-b border-yellow-500/20 bg-yellow-500/5 px-6 py-3 text-xs text-yellow-400">
          Testnet network detected. Token quantities are shown without real USD valuation.
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left">

          <thead>
            <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-500">
              <th className="px-6 py-4 font-medium">Asset</th>
              <th className="px-6 py-4 font-medium">Price</th>
              <th className="px-6 py-4 font-medium">Balance</th>
              <th className="px-6 py-4 font-medium">Value</th>
              <th className="px-6 py-4 font-medium">Market Data</th>
            </tr>
          </thead>

          <tbody>
            {isConnected && filteredAssets.map((asset) => {
              const value =
                asset.amount !== null &&
                asset.amount !== undefined &&
                asset.price !== undefined
                  ? asset.amount * asset.price
                  : undefined;

              return (
                <tr
                  key={asset.symbol}
                  className="border-b border-white/5 transition hover:bg-white/[0.03] last:border-0"
                >
                  {/* Asset */}
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold ${asset.color}`}
                      >
                        {asset.initials}
                      </div>

                      <div>
                        <p className="font-medium text-white">
                          {asset.name}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {asset.symbol}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Price */}
                  <td className="px-6 py-5 text-sm text-white">
                    {asset.price !== undefined
                      ? formatUSD(asset.price)
                      : isMainnet
                        ? "Unavailable"
                        : "Testnet"}
                  </td>

                  {/* Balance */}
                  <td className="px-6 py-5 text-sm text-slate-300">
                    {asset.loading
                      ? "Loading..."
                      : asset.amount !== null &&
                        asset.amount !== undefined
                        ? `${asset.amount.toLocaleString("en-US", {
                            maximumFractionDigits: 6,
                          })} ${asset.symbol}`
                        : asset.status === "Unsupported network"
                          ? "Unsupported"
                          : "Unavailable"}
                  </td>

                  {/* Value */}
                  <td className="px-6 py-5 text-sm font-semibold text-white">
                    {value !== undefined
                      ? formatUSD(value)
                      : "—"}
                  </td>

                  {/* Market Data */}
                  <td className="px-6 py-5">
                    <span className="text-xs font-medium text-teal-400">
                      {asset.status}
                    </span>
                  </td>
                </tr>
              );
            })}

            {isConnected && filteredAssets.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-8 text-center text-sm text-slate-500"
                >
                  No assets found.
                </td>
              </tr>
            )}
          </tbody>

        </table>
      </div>

      {/* Footer */}
      <div className="border-t border-white/10 px-6 py-4">
        <p className="text-xs text-slate-500">
          ETH and USDC balances are read from your connected wallet. USD valuations are shown only for Ethereum Mainnet. Other networks display token quantities without real-world valuation.
        </p>
      </div>
    </section>
  );
}
