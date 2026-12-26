import {
  encodeFunctionData,
  erc20Abi,
  type Address,
  type Hex,
  type PublicClient,
} from "viem";
import { sepolia } from "viem/chains";
import { SwapRouter02, QuoterV2, IWETH9 } from "./abi";

// https://docs.uniswap.org/contracts/v3/reference/deployments/ethereum-deployments
export const router = "0x3bfa4769fb09eefc5a80d6e87c3b9c650f7ae48e";
const quoter = "0xed1f6473345f45b75f8179591dd5ba1888cf2fb3";
const factory = "0x0227628f3f023bb0b980b67d528571c95c6dac1c";
const weth = "0xfff9976782d46cc05630d1f6ebab18b2324d6b14";
// https://developers.circle.com/stablecoins/usdc-contract-addresses
const usdc = "0x1c7d4b196cb0c7b01d743fbc6116a902379c7238";
export const tokens = { ETH: weth, WETH: weth, USDC: usdc } as const;
export type Token = keyof typeof tokens;
export const decimals = (symbol: Token) => (symbol === "USDC" ? 6 : 18);
const zero = BigInt(0);
export type Trade = {
  owner: Address;
  from: Token;
  to: Token;
  amount: bigint;
  bps: number;
};
export type Call = { to: Address; data: Hex; value: bigint };

export async function verify(client: PublicClient) {
  if ((await client.getChainId()) !== sepolia.id)
    throw Error("Wrong RPC network");
  for (const address of [router, quoter] as const) {
    const [wrapped, source] = await Promise.all([
      client.readContract({
        address,
        abi: SwapRouter02,
        functionName: "WETH9",
      }),
      client.readContract({
        address,
        abi: SwapRouter02,
        functionName: "factory",
      }),
    ]);
    if (wrapped.toLowerCase() !== weth || source.toLowerCase() !== factory)
      throw Error("Deployment mismatch");
  }
  for (const address of [weth, usdc] as const) {
    const precision = await client.readContract({
      address,
      abi: erc20Abi,
      functionName: "decimals",
    });
    if (precision !== (address === weth ? 18 : 6))
      throw Error("Token mismatch");
  }
  return true;
}

export async function balances(
  client: PublicClient,
  owner: Address,
  from: Token,
) {
  const [ETH, WETH, USDC, allowance] = await Promise.all([
    client.getBalance({ address: owner }),
    ...([weth, usdc] as const).map((address) =>
      client.readContract({
        address,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [owner],
      }),
    ),
    client.readContract({
      address: tokens[from],
      abi: erc20Abi,
      functionName: "allowance",
      args: [owner, router],
    }),
  ]);
  return { ETH, WETH, USDC, allowance };
}

export async function quote(client: PublicClient, t: Trade) {
  const { from, to, amount, bps } = t;
  if (from === to || amount <= zero || ![10, 50, 100].includes(bps))
    throw Error("Invalid trade");
  const tokenIn = tokens[from],
    tokenOut = tokens[to];
  const block = await client.getBlock();
  const deadline = block.timestamp + BigInt(180);
  if (tokenIn === tokenOut)
    return { fee: 0, out: amount, min: amount, deadline, block: block.number };
  const options = await Promise.allSettled(
    [100, 500, 3000, 10000].map(async (fee) => {
      const { result } = await client.simulateContract({
        address: quoter,
        abi: QuoterV2,
        functionName: "quoteExactInputSingle",
        blockNumber: block.number,
        args: [
          { tokenIn, tokenOut, fee, amountIn: amount, sqrtPriceLimitX96: zero },
        ],
      });
      return { fee, out: result[0] };
    }),
  );
  let best = { fee: 0, out: zero };
  for (const option of options)
    if (option.status === "fulfilled" && option.value.out > best.out)
      best = option.value;
  const min = (best.out * BigInt(10000 - bps)) / BigInt(10000);
  if (!min) throw Error("No usable quote");
  return { ...best, min, deadline, block: block.number };
}
export type Quote = Awaited<ReturnType<typeof quote>>;

export function prepare(
  t: Trade,
  q: Quote,
  allowance: bigint,
): { action: string; call: Call } {
  const { from, to, amount, owner } = t;
  const value = from === "ETH" ? amount : zero;
  if (!q.fee) {
    if (tokens[from] !== tokens[to] || from === to)
      throw Error("Invalid wrapping pair");
    return from === "ETH"
      ? {
          action: "Wrap",
          call: {
            to: weth,
            value,
            data: encodeFunctionData({ abi: IWETH9, functionName: "deposit" }),
          },
        }
      : {
          action: "Unwrap",
          call: {
            to: weth,
            value,
            data: encodeFunctionData({
              abi: IWETH9,
              functionName: "withdraw",
              args: [amount],
            }),
          },
        };
  }
  if (from !== "ETH" && allowance < amount) {
    const reset = allowance > zero;
    return {
      action: reset ? "Reset allowance" : "Approve " + from,
      call: {
        to: tokens[from],
        value: zero,
        data: encodeFunctionData({
          abi: erc20Abi,
          functionName: "approve",
          args: [router, reset ? zero : amount],
        }),
      },
    };
  }
  const calls: Hex[] = [
    encodeFunctionData({
      abi: SwapRouter02,
      functionName: "exactInputSingle",
      args: [
        {
          tokenIn: tokens[from],
          tokenOut: tokens[to],
          fee: q.fee,
          recipient: to === "ETH" ? router : owner,
          amountIn: amount,
          amountOutMinimum: q.min,
          sqrtPriceLimitX96: zero,
        },
      ],
    }),
  ];
  if (to === "ETH")
    calls.push(
      encodeFunctionData({
        abi: SwapRouter02,
        functionName: "unwrapWETH9",
        args: [q.min, owner],
      }),
    );
  if (from === "ETH")
    calls.push(
      encodeFunctionData({ abi: SwapRouter02, functionName: "refundETH" }),
    );
  return {
    action: "Swap",
    call: {
      to: router,
      value,
      data: encodeFunctionData({
        abi: SwapRouter02,
        functionName: "multicall",
        args: [q.deadline, calls],
      }),
    },
  };
}

export async function check(client: PublicClient, owner: Address, call: Call) {
  const request = { ...call, account: owner };
  const [simulation, gas, price, balance] = await Promise.all([
    client.call(request),
    client.estimateGas(request),
    client.getGasPrice(),
    client.getBalance({ address: owner }),
  ]);
  if (
    call.to === usdc ||
    (call.to === weth && call.data.startsWith("0x095ea7b3"))
  ) {
    if (!simulation.data || BigInt(simulation.data) !== BigInt(1))
      throw Error("Approval rejected");
  }
  if (balance < call.value + gas * price)
    throw Error("Insufficient ETH for gas");
  return gas * price;
}
