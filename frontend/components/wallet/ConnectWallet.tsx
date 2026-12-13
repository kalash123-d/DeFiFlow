
"use client";

import {
  useAccount,
  useConnect,
  useConnectors,
  useDisconnect,
  useChainId,
  useChains,
} from "wagmi";

import {
  Wallet,
  LogOut,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

export default function ConnectWallet() {
  const { address, isConnected, connector } = useAccount();

  const {
    connect,
    error: connectError,
    isPending,
  } = useConnect();

  const connectors = useConnectors();

  const { disconnect } = useDisconnect();

  const chainId = useChainId();

  const chains = useChains();

  const currentChain = chains.find(
    (chain) => chain.id === chainId
  );

  const injectedConnector = connectors.find(
    (item) => item.type === "injected"
  );

  const formattedAddress = address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : "";

  if (isConnected) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded-xl border border-teal-400/20 bg-teal-400/5 px-3 py-2">
          <CheckCircle2 size={16} className="text-teal-400" />

          <div>
            <p className="text-xs font-semibold text-white">
              {formattedAddress}
            </p>

            <p className="text-[10px] text-teal-400">
              {currentChain?.name ?? `Chain ${chainId}`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => disconnect()}
          className="rounded-xl border border-white/10 bg-[#111B2D] p-3 text-slate-400 transition hover:bg-red-400/10 hover:text-red-400"
          title="Disconnect wallet"
          aria-label="Disconnect wallet"
        >
          <LogOut size={17} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        disabled={!injectedConnector || isPending}
        onClick={() => {
          if (injectedConnector) {
            connect({
              connector: injectedConnector,
            });
          }
        }}
        className="flex items-center gap-2 rounded-xl bg-teal-400 px-4 py-3 text-sm font-semibold text-[#080E1A] transition hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? (
          <Loader2 size={17} className="animate-spin" />
        ) : (
          <Wallet size={17} />
        )}

        {isPending ? "Connecting..." : "Connect Wallet"}
      </button>

      {!injectedConnector && (
        <p className="text-xs text-yellow-400">
          No injected wallet detected. Install MetaMask.
        </p>
      )}

      {connectError && (
        <p className="flex max-w-xs items-start gap-1 text-xs text-red-400">
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          {connectError.message}
        </p>
      )}
    </div>
  );
}
