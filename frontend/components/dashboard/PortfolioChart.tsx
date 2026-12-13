
"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  getPortfolioHistory,
  type HistoryPoint,
} from "@/services/marketService";

type Period = "7D" | "1M" | "1Y";

const formatUSD = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

export default function PortfolioChart() {
  const [period, setPeriod] = useState<Period>("7D");

  const [data, setData] = useState<HistoryPoint[]>([]);
  const [currentValue, setCurrentValue] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchHistory() {
      setLoading(true);
      setError("");

      try {
        const result = await getPortfolioHistory(period);

        if (!active) return;

        if (
          result.data.length === 0 ||
          !result.data.every(
            (point) =>
              Number.isFinite(point.value) &&
              typeof point.date === "string"
          )
        ) {
          throw new Error("Historical data is empty or invalid");
        }

        setData(result.data);
        setCurrentValue(result.currentValue);
      } catch (err) {
        console.error("Portfolio chart error:", err);

        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load portfolio history"
          );
          setData([]);
          setCurrentValue(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchHistory();

    return () => {
      active = false;
    };
  }, [period]);

  const formatDate = (date: string) => {
    const parsedDate = new Date(`${date}T00:00:00`);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return period === "1Y"
      ? parsedDate.toLocaleDateString("en-US", {
          month: "short",
        })
      : parsedDate.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-[#111B2D] p-5 md:p-6">

      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Portfolio Performance
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Historical portfolio value · Yahoo Finance
          </p>
        </div>

        {/* Period Selector */}
        <div className="flex gap-1 rounded-xl bg-[#080E1A] p-1">
          {(["7D", "1M", "1Y"] as Period[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setPeriod(item)}
              disabled={loading}
              className={`rounded-lg px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
                period === item
                  ? "bg-teal-400 text-[#080E1A]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Portfolio Value */}
      <div className="mb-5">
        <p className="text-3xl font-bold text-white">
          {loading
            ? "Loading..."
            : currentValue !== null
              ? formatUSD(currentValue)
              : "Unavailable"}
        </p>

        <p className="mt-1 text-xs text-teal-400">
          {loading
            ? "Fetching historical prices..."
            : error
              ? "Historical data unavailable"
              : "Calculated from illustrative holdings"}
        </p>
      </div>

      {/* Chart */}
      <div className="h-72 w-full">

        {loading ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            Loading portfolio history...
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm text-red-400">{error}</p>

            <button
              type="button"
              onClick={() => setPeriod(period)}
              className="rounded-lg border border-white/10 px-4 py-2 text-xs text-white transition hover:bg-white/5"
            >
              Retry
            </button>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id="portfolioGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="#2DD4BF"
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="95%"
                    stopColor="#2DD4BF"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="#253247"
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="date"
                stroke="#64748B"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12 }}
                tickFormatter={formatDate}
                dy={10}
              />

              <YAxis
                stroke="#64748B"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11 }}
                tickFormatter={(value) =>
                  `$${Number(value) / 1000}k`
                }
                width={50}
                domain={["auto", "auto"]}
              />

              <Tooltip
                contentStyle={{
                  backgroundColor: "#0B1220",
                  border: "1px solid #334155",
                  borderRadius: "12px",
                  color: "#FFFFFF",
                }}
                labelFormatter={(label) =>
                  formatDate(String(label))
                }
                formatter={(value) => [
                  formatUSD(Number(value)),
                  "Portfolio value",
                ]}
              />

              <Area
                type="monotone"
                dataKey="value"
                stroke="#2DD4BF"
                strokeWidth={3}
                fill="url(#portfolioGradient)"
                activeDot={{ r: 6, fill: "#2DD4BF" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Data Information */}
      <div className="mt-4 border-t border-white/5 pt-3">
        <p className="text-xs text-slate-500">
          Historical values are calculated using illustrative BTC, ETH,
          SOL and USDC holdings. Data is sourced from Yahoo Finance.
        </p>
      </div>
    </section>
  );
}
