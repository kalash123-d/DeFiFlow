"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowDownUp, ExternalLink } from "lucide-react";
import { useAccount, useWalletClient } from "wagmi";
import { useQuery } from "@tanstack/react-query";
import {
  createPublicClient,
  http,
  formatUnits,
  parseUnits,
  formatEther,
  type Address,
  type Hex,
} from "viem";
import { sepolia } from "viem/chains";
import ConnectWallet from "@/components/wallet/ConnectWallet";
import NetworkSwitcher from "@/components/wallet/NetworkSwitcher";
import {
  balances,
  check,
  decimals,
  prepare,
  quote,
  router,
  tokens,
  verify,
  type Token,
  type Trade,
  type Quote,
} from "./trade";

const client = createPublicClient({
  chain: sepolia,
  transport: http("https://ethereum-sepolia-rpc.publicnode.com", {
    retryCount: 1,
    timeout: 12000,
  }),
});
const explorer = "https://sepolia.etherscan.io";
const zero = BigInt(0);
const display = (amount: bigint | undefined, s: Token) =>
  amount === undefined ? "—" : formatUnits(amount, decimals(s));
const button =
  "w-full rounded-xl bg-teal-300 p-4 font-semibold text-slate-950 hover:bg-teal-200 disabled:opacity-50 disabled:cursor-not-allowed";
type Review = { trade: Trade; quote: Quote; cost: bigint } & ReturnType<
  typeof prepare
>;

export default function Swap() {
  const { address, chainId, isConnected } = useAccount();
  return (
    <main className="min-h-screen bg-[#080E1A] px-4 py-7 text-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-sm text-slate-300"
        >
          <ArrowLeft size={16} /> Dashboard
        </Link>
        <div className="flex flex-wrap gap-3">
          <NetworkSwitcher />
          <ConnectWallet />
        </div>
      </nav>
      <section className="mx-auto mt-10 max-w-lg space-y-5 rounded-3xl border border-white/10 bg-[#111B2D] p-5 shadow-xl sm:p-7">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Swap</h1>
          <span className="rounded-full bg-amber-400/10 px-3 py-1 text-sm text-amber-200">
            Sepolia testnet
          </span>
        </header>
        <p className="text-sm text-slate-400">
          Test tokens only. Pool rates do not represent real market prices.
        </p>
        {!address || !isConnected ? (
          <p>Connect your wallet above to start.</p>
        ) : chainId !== sepolia.id ? (
          <p>Switch your wallet to Sepolia. Mainnet trading is disabled.</p>
        ) : (
          <Desk key={address} owner={address} />
        )}
      </section>
    </main>
  );
}

function Desk({ owner }: { owner: Address }) {
  const wallet = useWalletClient({ chainId: sepolia.id });
  const [from, setFrom] = useState<Token>("ETH"),
    [to, setTo] = useState<Token>("USDC");
  const [input, setInput] = useState(""),
    [bps, setBps] = useState(50);
  const [settled, setSettled] = useState("");
  const [review, setReview] = useState<Review>();
  const [message, setMessage] = useState("");
  const [hash, setHash] = useState<Hex>();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  useEffect(() => {
    const id = setTimeout(() => setSettled(input), 450);
    return () => clearTimeout(id);
  }, [input]);
  const amount =
    /^\d+(\.\d*)?$/.test(input) &&
    (input.split(".")[1]?.length ?? 0) <= decimals(from)
      ? parseUnits(input, decimals(from))
      : zero;
  const trade = { from, to, amount, bps, owner };
  const verified = useQuery({
    queryKey: ["sepolia-deployments"],
    queryFn: () => verify(client),
    staleTime: 60000,
    retry: 1,
  });
  const funds = useQuery({
    queryKey: ["swap-balances", owner, from],
    queryFn: () => balances(client, owner, from),
    enabled: !!verified.data,
    refetchInterval: 15000,
    retry: 1,
  });
  const prices = useQuery({
    queryKey: ["swap-price", from, to, input, bps, owner],
    queryFn: () => quote(client, trade),
    enabled:
      !!verified.data && amount > zero && input === settled && !review && !busy,
    refetchInterval: 20000,
    retry: false,
  });
  const q = review?.quote ?? (prices.isError ? undefined : prices.data);
  const ready = q && funds.data && prepare(trade, q, funds.data.allowance);
  const problem = verified.isError
    ? "Cannot verify Sepolia contracts. Reload to retry."
    : funds.isError
      ? "Balances unavailable. Retrying…"
      : !funds.data
        ? "Checking network and balances…"
        : amount === zero
          ? "Enter a positive amount (up to " + decimals(from) + " decimals)"
          : amount > funds.data[from]
            ? "Insufficient " + from
            : prices.isError
              ? "Quote unavailable. Check liquidity or try again."
              : !q
                ? "Getting a pool quote…"
                : "";
  function flip() {
    setFrom(to);
    setTo(from);
    setInput("");
    setMessage("");
    setHash(undefined);
  }
  async function submit() {
    if (lock.current || !ready || !q || !wallet.data || problem) return;
    lock.current = true;
    setBusy(true);
    setMessage("Checking transaction…");
    setHash(undefined);
    let submitted = false;
    try {
      const w = wallet.data;
      if (
        (await w.getChainId()) !== sepolia.id ||
        (await w.getAddresses())[0]?.toLowerCase() !== owner.toLowerCase()
      )
        throw Error("Wallet changed");
      const current = await balances(client, owner, from);
      const next = prepare(trade, q, current.allowance);
      if (current[from] < amount || next.action !== (review ?? ready).action)
        throw Error("Balance or allowance changed");
      if (
        q.fee &&
        (await client.getBlock()).timestamp + BigInt(30) >= q.deadline
      )
        throw Error("Quote expired");
      const cost = await check(client, owner, next.call);
      if (!review) {
        setReview({ ...next, trade, quote: q, cost });
        setMessage("");
        return;
      }
      if (
        review.call.data !== next.call.data ||
        review.call.value !== next.call.value ||
        review.call.to !== next.call.to
      )
        throw Error("Review changed");
      setMessage("Confirm " + next.action + " in your wallet.");
      const tx = await w.sendTransaction({
        ...next.call,
        account: owner,
        chain: sepolia,
      });
      submitted = true;
      setHash(tx);
      setMessage(next.action + " submitted. Waiting for confirmation…");
      const receipt = await client.waitForTransactionReceipt({
        hash: tx,
        confirmations: 2,
        timeout: 180000,
      });
      if (receipt.transactionHash !== tx) {
        setHash(receipt.transactionHash);
        setMessage("Transaction replaced. Check the replacement on Etherscan.");
        return;
      }
      if (receipt.status !== "success") {
        setMessage("Transaction reverted. Gas may have been spent.");
        return;
      }
      const permission =
        next.action.startsWith("Approve") || next.action.startsWith("Reset");
      setMessage(
        next.action +
          " confirmed." +
          (permission ? " Review the next step separately." : ""),
      );
      if (!permission) setInput("");
    } catch (e) {
      const detail = e instanceof Error ? e.message : "";
      setMessage(
        submitted
          ? "Confirmation unknown. Check Etherscan before retrying."
          : /rejected|denied/i.test(detail)
            ? "Wallet request declined."
            : /Quote expired|Insufficient ETH for gas|Wallet changed|Balance or allowance changed/.test(
                  detail,
                )
              ? detail
              : "Could not verify or submit this transaction. Check Sepolia, gas and liquidity.",
      );
    } finally {
      if (review || submitted) {
        setReview(undefined);
        await Promise.all([funds.refetch(), prices.refetch()]);
      }
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <fieldset disabled={busy || !!review} className="min-w-0">
        {([from, to] as Token[]).map((symbol, i) => (
          <div key={i}>
            {i === 1 && (
              <button
                type="button"
                aria-label="Reverse pair"
                onClick={flip}
                className="relative z-10 mx-auto -my-3 block rounded-xl border-4 border-[#111B2D] bg-slate-700 p-2 text-teal-300"
              >
                <ArrowDownUp size={18} />
              </button>
            )}
            <div className="rounded-2xl bg-[#080E1A] p-5">
              <label htmlFor={"amount" + i} className="text-sm text-slate-400">
                {i ? "Estimated receive" : "You pay"}
              </label>
              <div className="my-3 flex items-center gap-2">
                <input
                  id={"amount" + i}
                  inputMode="decimal"
                  maxLength={48}
                  readOnly={!!i}
                  placeholder="0.0"
                  className="min-w-0 flex-1 bg-transparent text-2xl outline-teal-300"
                  value={i ? display(q?.out, to) : input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    setMessage("");
                    setHash(undefined);
                  }}
                />
                <select
                  aria-label={i ? "Receive token" : "Pay token"}
                  className="rounded-xl bg-slate-800 p-2 font-semibold"
                  value={symbol}
                  onChange={(e) => {
                    const token = e.target.value as Token;
                    if (token === (i ? from : to)) return flip();
                    if (i) setTo(token);
                    else setFrom(token);
                    setInput("");
                    setMessage("");
                    setHash(undefined);
                  }}
                >
                  {Object.keys(tokens).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <p className="break-all text-xs text-slate-400">
                Balance · {display(funds.data?.[symbol], symbol)} {symbol}
              </p>
            </div>
          </div>
        ))}
        {tokens[from] !== tokens[to] && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="mr-auto text-slate-300">Slippage limit</span>
            {[10, 50, 100].map((n) => (
              <button
                key={n}
                onClick={() => setBps(n)}
                aria-pressed={bps === n}
                className="rounded-lg bg-slate-800 p-2 aria-pressed:bg-teal-300/15 aria-pressed:text-teal-300"
              >
                {n / 100}%
              </button>
            ))}
          </div>
        )}
      </fieldset>
      {q && amount > zero && (
        <div className="space-y-2 break-words text-sm text-slate-300">
          <p>
            {q.fee
              ? "Uniswap v3 · " + q.fee / 10000 + "% pool fee"
              : "WETH9 · 1:1 conversion"}{" "}
            · Block {String(q.block)}
          </p>
          <p>
            1 {from} ≈{" "}
            {(
              Number(display(q.out, to)) / Number(display(amount, from))
            ).toPrecision(6)}{" "}
            {to}
          </p>
          <p>
            Minimum output · {display(q.min, to)} {to}
          </p>
          {q.fee > 0 && (
            <p className="text-xs text-slate-400">
              Best returned direct quote across four fee tiers. Price impact
              unavailable. Slippage limits changes after quoting.
            </p>
          )}
        </div>
      )}
      {review && (
        <div className="space-y-2 rounded-xl border border-teal-300/30 p-4 text-sm">
          <strong>Review · {review.action}</strong>
          <p className="break-all">Wallet · {owner}</p>
          <p className="break-all">Contract · {review.call.to}</p>
          {review.action.startsWith("Approve") ||
          review.action.startsWith("Reset") ? (
            <p className="break-all">
              Allow router {router} to spend{" "}
              {review.action.startsWith("Reset") ? "0" : input} {from}. This
              permission remains until used or revoked. Trading requires another
              confirmation.
            </p>
          ) : (
            <p className="break-all">
              {input} {from} → at least {display(review.quote.min, to)} {to}
            </p>
          )}
          <p>Estimated gas cost · {formatEther(review.cost)} ETH</p>
          <p className="text-xs text-slate-400">
            Simulation passed. Check the final network fee in your wallet.
          </p>
        </div>
      )}
      {problem && <p className="text-sm text-slate-300">{problem}</p>}
      <button
        onClick={submit}
        disabled={busy || !!problem || !wallet.data || !ready}
        className={button}
      >
        {busy
          ? "Processing…"
          : review
            ? "Confirm " + review.action
            : ready
              ? "Review " + ready.action
              : "Review"}
      </button>
      {review && !busy && (
        <button
          className="w-full text-sm text-slate-300"
          onClick={() => {
            setReview(undefined);
            setMessage("");
            prices.refetch();
          }}
        >
          Edit trade
        </button>
      )}
      <p role="status" className="text-sm text-teal-200">
        {message}
      </p>
      {hash && (
        <a
          className="block break-all text-sm text-teal-300"
          target="_blank"
          rel="noopener noreferrer"
          href={explorer + "/tx/" + hash}
        >
          {hash} <ExternalLink className="inline" size={14} />
        </a>
      )}
    </>
  );
}
