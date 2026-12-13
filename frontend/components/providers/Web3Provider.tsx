
"use client";

import { useState } from "react";

import { WagmiProvider } from "wagmi";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { config } from "@/config/wagmi";

import { MarketDataProvider } from "./marketdataprovider";

export default function Web3Provider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [queryClient] = useState(
    () => new QueryClient()
  );

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <MarketDataProvider>
          {children}
        </MarketDataProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
