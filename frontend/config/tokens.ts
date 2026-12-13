
import type { Address } from "viem";

export interface SupportedToken {
  name: string;
  symbol: string;
  decimals: number;
  addresses: Record<number, Address>;
}

export const supportedTokens: SupportedToken[] = [
  {
    name: "USD Coin",
    symbol: "USDC",
    decimals: 6,

    addresses: {
      // Ethereum Mainnet
      1: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",

      // Ethereum Sepolia
      11155111: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    },
  },
];
