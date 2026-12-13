
export interface CryptoMarketData {
  status: "success" | "unavailable" | "error";
  price?: number;
  open?: number;
  high?: number;
  low?: number;
  volume?: number;
  timestamp?: string;
  message?: string;
}

export interface MarketResponse {
  success: boolean;
  source: string;
  data: Record<string, CryptoMarketData>;
}

export interface HistoryPoint {
  date: string;
  value: number;
}

export interface HistoryResponse {
  success: boolean;
  source: string;
  period: "7D" | "1M" | "1Y";
  currency: string;
  holdings_basis: string;
  currentValue: number;
  data: HistoryPoint[];
}

export async function getMarketPrices(): Promise<MarketResponse> {
  const response = await fetch("/api/market/prices", {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to fetch cryptocurrency prices");
  }

  const result: MarketResponse = await response.json();

  if (!result.success) {
    throw new Error("Market data service returned an error");
  }

  return result;
}

export async function getPortfolioHistory(
  period: "7D" | "1M" | "1Y"
): Promise<HistoryResponse> {
  const response = await fetch(
    `/api/market/history?period=${period}`,
    {
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.message || "Unable to fetch historical portfolio data"
    );
  }

  const result: HistoryResponse = await response.json();

  if (!result.success || !Array.isArray(result.data)) {
    throw new Error("Invalid historical market data response");
  }

  return result;
}
