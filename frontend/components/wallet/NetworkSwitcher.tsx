
"use client";

import { useAccount, useChainId, useSwitchChain } from "wagmi";
import { mainnet, sepolia } from "wagmi/chains";
import { ChevronDown, Loader2, AlertCircle } from "lucide-react";

export default function NetworkSwitcher() {
  const { isConnected } = useAccount();
  const chainId = useChainId();

  const {
    switchChain,
    isPending,
    error,
  } = useSwitchChain();

  const supportedChains = [mainnet, sepolia];

  const isSupported = supportedChains.some(
    (chain) => chain.id === chainId
  );

  return (
    <div className="flex flex-col gap-1">
      <div className="relative">
        <select
          value={isSupported ? chainId : ""}
          disabled={!isConnected || isPending}
          onChange={(event) => {
            const selectedChainId = Number(event.target.value);

            if (selectedChainId) {
              switchChain({ chainId: selectedChainId });
            }
          }}
          className="cursor-pointer appearance-none rounded-xl border border-white/10 bg-[#111B2D] py-3 pl-3 pr-9 text-sm text-white outline-none transition hover:border-teal-400/40 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {!isSupported && (
            <option value="">Unsupported network</option>
          )}

          {supportedChains.map((chain) => (
            <option key={chain.id} value={chain.id}>
              {chain.name}
            </option>
          ))}
        </select>

        <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
          {isPending ? (
            <Loader2 size={15} className="animate-spin text-teal-400" />
          ) : (
            <ChevronDown size={15} className="text-slate-400" />
          )}
        </div>
      </div>

      {error && (
        <p className="flex max-w-48 items-start gap-1 text-xs text-red-400">
          <AlertCircle size={13} className="mt-0.5 shrink-0" />
          {error.message}
        </p>
      )}
    </div>
  );
}
