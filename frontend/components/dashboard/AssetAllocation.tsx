
"use client";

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
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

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

const formatTokenBalance = (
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

export default function AssetAllocation() {
  const { address, isConnected } = useAccount();

  const chainId = useChainId();

  const {
    marketData,
    loading: marketLoading,
    error: marketError,
  } = useMarketData();

  // Read actual ETH balance
  const {
    data: ethData,
    isLoading: ethLoading,
    isError: ethError,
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

  // Read actual USDC balance
  const {
    data: usdcData,
    isLoading: usdcLoading,
    isError: usdcError,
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

  // Get ETH market price
  const ethPrice =
    marketData.ETH?.status === "success" &&
    typeof marketData.ETH.price === "number" &&
    Number.isFinite(marketData.ETH.price)
      ? marketData.ETH.price
      : undefined;

  // Convert actual balances
  const ethAmount =
    ethData !== undefined
      ? Number(formatUnits(ethData.value, ethData.decimals))
      : null;

  const usdcAmount =
    usdcData !== undefined && usdcToken
      ? Number(formatUnits(usdcData, usdcToken.decimals))
      : null;

  const balancesAvailable =
    ethAmount !== null &&
    usdcAmount !== null &&
    Number.isFinite(ethAmount) &&
    Number.isFinite(usdcAmount);

  // Calculate USD values only on Ethereum Mainnet
  const ethValue =
    isMainnet &&
    ethAmount !== null &&
    ethPrice !== undefined
      ? ethAmount * ethPrice
      : null;

  const usdcValue =
    isMainnet && usdcAmount !== null
      ? usdcAmount
      : null;

  const totalValue =
    ethValue !== null && usdcValue !== null
      ? ethValue + usdcValue
      : null;

  // Actual wallet assets
  const assets = [
    {
      name: "Ethereum",
      symbol: "ETH",
      color: "#627EEA",
      amount: ethAmount,
      amountDisplay:
        ethData !== undefined
          ? `${formatTokenBalance(
              ethData.value,
              ethData.decimals
            )} ETH`
          : null,
      usdValue: ethValue,
    },
    {
      name: "USD Coin",
      symbol: "USDC",
      color: "#2775CA",
      amount: usdcAmount,
      amountDisplay:
        usdcData !== undefined && usdcToken
          ? `${formatTokenBalance(
              usdcData,
              usdcToken.decimals
            )} USDC`
          : null,
      usdValue: usdcValue,
    },
  ];

  // Calculate allocation percentages
  const allocationData = assets.map((asset) => ({
    ...asset,
    value:
      totalValue !== null && totalValue > 0 &&
      asset.usdValue !== null
        ? (asset.usdValue / totalValue) * 100
        : 0,
  }));

  const showChart =
    isConnected &&
    isMainnet &&
    balancesAvailable &&
    !ethError &&
    !usdcError &&
    totalValue !== null &&
    totalValue > 0 &&
    ethPrice !== undefined;

  const loading = ethLoading || usdcLoading;

  return (
    <section className="rounded-2xl border border-white/10 bg-[#111B2D] p-5 md:p-6">

      {/* Header */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-white">
          Asset Allocation
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Actual wallet distribution · On-chain balances
        </p>
      </div>

      {/* Donut Chart */}
      <div className="relative h-64 w-full">

        {!isConnected ? (
          <div className="flex h-full items-center justify-center text-center text-sm text-slate-400">
            Connect your wallet to view asset allocation.
          </div>
        ) : loading ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            Loading wallet allocation...
          </div>
        ) : ethError || usdcError ? (
          <div className="flex h-full items-center justify-center text-center text-sm text-red-400">
            Unable to read wallet balances.
          </div>
        ) : !isMainnet ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-yellow-400">
              Testnet network detected
            </p>

            <p className="mt-2 max-w-xs text-xs text-slate-400">
              Actual token quantities are available below.
              USD allocation is displayed on Ethereum Mainnet only.
            </p>
          </div>
        ) : !balancesAvailable ? (
          <div className="flex h-full items-center justify-center text-center text-sm text-slate-400">
            Waiting for wallet balance data...
          </div>
        ) : ethPrice === undefined ? (
          <div className="flex h-full items-center justify-center text-center text-sm text-slate-400">
            ETH market price unavailable.
          </div>
        ) : totalValue === null || totalValue <= 0 ? (
          <div className="flex h-full items-center justify-center text-center text-sm text-slate-400">
            Your wallet currently has no supported assets.
          </div>
        ) : (
          <>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={allocationData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={72}
                  outerRadius={105}
                  paddingAngle={4}
                  stroke="none"
                >
                  {allocationData.map((asset) => (
                    <Cell
                      key={asset.symbol}
                      fill={asset.color}
                    />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(value) => [
                    `${Number(value).toFixed(2)}%`,
                    "Allocation",
                  ]}
                  contentStyle={{
                    backgroundColor: "#0B1220",
                    border: "1px solid #334155",
                    borderRadius: "12px",
                    color: "#FFFFFF",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Center Value */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs text-slate-400">
                Total Portfolio
              </span>

              <span className="mt-1 text-2xl font-bold text-white">
                {formatUSD(totalValue)}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Asset Breakdown */}
      <div className="mt-5 space-y-4">
        {assets.map((asset) => (
          <div
            key={asset.symbol}
            className="flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: asset.color }}
              />

              <div>
                <p className="text-sm font-medium text-white">
                  {asset.name}
                </p>

                <p className="text-xs text-slate-500">
                  {asset.symbol}
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-sm font-medium text-white">
                {!isConnected
                  ? "—"
                  : loading
                    ? "Loading..."
                    : asset.amountDisplay ??
                      (asset.symbol === "USDC" &&
                      usdcAddress === zeroAddress
                        ? "Unsupported"
                        : "Unavailable")}
              </p>

              <p className="text-xs text-slate-400">
                {showChart
                  ? `${allocationData.find(
                      (item) => item.symbol === asset.symbol
                    )?.value.toFixed(2)}% · ${
                      asset.usdValue !== null
                        ? formatUSD(asset.usdValue)
                        : "—"
                    }`
                  : isConnected && !isMainnet
                    ? "Testnet balance"
                    : "—"}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="mt-5 border-t border-white/5 pt-3">
        <p className="text-xs text-slate-500">
          ETH and USDC balances are read directly from your connected wallet.
          USD allocation uses Ethereum Mainnet market prices.
        </p>
      </div>

    </section>
  );
}