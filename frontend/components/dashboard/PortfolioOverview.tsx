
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
  Wallet,
  TrendingUp,
  ArrowLeftRight,
  Coins,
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

export default function PortfolioOverview() {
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

  // Convert actual balances for valuation
  const ethAmount =
    ethData !== undefined
      ? Number(formatUnits(ethData.value, ethData.decimals))
      : null;

  const usdcAmount =
    usdcData !== undefined && usdcToken
      ? Number(formatUnits(usdcData, usdcToken.decimals))
      : null;

  // Calculate portfolio value only on Ethereum Mainnet
  const balancesAvailable =
    ethAmount !== null &&
    usdcAmount !== null &&
    Number.isFinite(ethAmount) &&
    Number.isFinite(usdcAmount);

  const totalBalance =
    isMainnet &&
    balancesAvailable &&
    ethPrice !== undefined
      ? ethAmount * ethPrice + usdcAmount
      : null;

  // Count actual non-zero supported assets
  const assetsHeld =
    balancesAvailable
      ? Number(ethData!.value > BigInt(0)) +
        Number(usdcData! > BigInt(0))
      : null;

  const walletLoading = ethLoading || usdcLoading;

  const portfolioStats = [
    {
      title: "Total Balance",
      value: !isConnected
        ? "Connect wallet"
        : walletLoading
          ? "Loading..."
          : !isMainnet
            ? "Testnet"
            : totalBalance !== null
              ? formatUSD(totalBalance)
              : "Unavailable",
      change: !isConnected
        ? "Wallet not connected"
        : !isMainnet
          ? "Testnet balances excluded"
          : totalBalance !== null
            ? "On-chain calculation"
            : marketError || "Balance or price unavailable",
      description: isMainnet
        ? "Actual wallet holdings"
        : "No real USD valuation",
      icon: Wallet,
    },
    {
      title: "Total Profit / Loss",
      value: "+$3,240.50",
      change: "+8.4%",
      description: "Demo performance",
      icon: TrendingUp,
    },
    {
      title: "Total Transactions",
      value: "148",
      change: "+12",
      description: "Demo transaction count",
      icon: ArrowLeftRight,
    },
    {
      title: "Assets Held",
      value: !isConnected
        ? "—"
        : walletLoading
          ? "Loading..."
          : assetsHeld !== null
            ? String(assetsHeld).padStart(2, "0")
            : "Unavailable",
      change: "ETH + USDC",
      description: "Supported wallet assets",
      icon: Coins,
    },
  ];

  return (
    <section className="grid w-full min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {portfolioStats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div
            key={stat.title}
            className="rounded-2xl border border-white/10 bg-[#111B2D] p-5 transition hover:border-teal-400/30"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">
                {stat.title}
              </p>

              <div className="rounded-xl bg-teal-400/10 p-2">
                <Icon size={19} className="text-teal-400" />
              </div>
            </div>

            <h2 className="mt-5 whitespace-nowrap text-xl font-bold tabular-nums text-white">
              {stat.value}
            </h2>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-teal-400">
                {stat.change}
              </span>

              <span className="break-words text-xs text-slate-500">
                {stat.description}
              </span>
            </div>
          </div>
        );
      })}
    </section>
  );
}
