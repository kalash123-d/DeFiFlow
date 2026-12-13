
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  getMarketPrices,
  type CryptoMarketData,
} from "@/services/marketService";

interface MarketDataContextType {
  marketData: Record<string, CryptoMarketData>;
  loading: boolean;
  error: string | null;
  updatedAt: Date | null;
  refreshMarketData: () => Promise<void>;
}

const MarketDataContext =
  createContext<MarketDataContextType | undefined>(undefined);

export function MarketDataProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [marketData, setMarketData] = useState<
    Record<string, CryptoMarketData>
  >({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const refreshMarketData = useCallback(async () => {
    try {
      const result = await getMarketPrices();

      setMarketData(result.data);
      setUpdatedAt(new Date());
      setError(null);
    } catch (err) {
      console.error("Shared market data error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load market data"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMarketData();

    const interval = setInterval(() => {
      refreshMarketData();
    }, 60000);

    return () => clearInterval(interval);
  }, [refreshMarketData]);

  return (
    <MarketDataContext.Provider
      value={{
        marketData,
        loading,
        error,
        updatedAt,
        refreshMarketData,
      }}
    >
      {children}
    </MarketDataContext.Provider>
  );
}

export function useMarketData() {
  const context = useContext(MarketDataContext);

  if (!context) {
    throw new Error(
      "useMarketData must be used inside MarketDataProvider"
    );
  }

  return context;
}
