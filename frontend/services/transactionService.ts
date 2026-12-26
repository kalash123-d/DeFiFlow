
export type TransactionStatus = "Confirmed" | "Pending" | "Failed";

export interface WalletTransaction {
  id: string;
  hash: string;
  type: "Sent" | "Received";
  asset: string;
  symbol: string;
  amount: string;
  date: string;
  timestamp: number;
  status: TransactionStatus;
  explorerUrl: string;

  // Additional transaction details
  from: string;
  to: string;
  chainId: number;
  network: string;
  contractAddress?: string;
  blockNumber?: string;
  gas?: string;
  gasPrice?: string;
  gasUsed?: string;
  isTokenTransfer: boolean;
}

interface EtherscanTransaction {
  hash: string;
  from: string;
  to: string;
  value: string;
  timeStamp: string;
  confirmations?: string;
  isError?: string;
  txreceipt_status?: string;

  tokenName?: string;
  tokenSymbol?: string;
  tokenDecimal?: string;
  contractAddress?: string;
  logIndex?: string;

  blockNumber?: string;
  gas?: string;
  gasPrice?: string;
  gasUsed?: string;
}

interface TransactionsApiResponse {
  success: boolean;
  wallet_address: string;
  chain_id: number;
  network: string;
  normal_transactions: EtherscanTransaction[];
  token_transfers: EtherscanTransaction[];
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

function formatTokenAmount(
  value: string,
  decimals: number
): string {
  try {
    const raw = BigInt(value);
    const divisor = BigInt(10) ** BigInt(decimals);

    const whole = raw / divisor;
    const fraction = raw % divisor;

    const fractionString = fraction
      .toString()
      .padStart(decimals, "0")
      .replace(/0+$/, "");

    return fractionString
      ? `${whole.toString()}.${fractionString}`
      : whole.toString();
  } catch {
    return "0";
  }
}

function getTransactionStatus(
  tx: EtherscanTransaction
): TransactionStatus {
  if (tx.isError === "1" || tx.txreceipt_status === "0") {
    return "Failed";
  }

  if (tx.confirmations === "0") {
    return "Pending";
  }

  return "Confirmed";
}

function formatTransactionDate(timestamp: string): {
  date: string;
  timestamp: number;
} {
  const seconds = Number(timestamp);
  const date = new Date(seconds * 1000);

  return {
    date:
      Number.isFinite(seconds) && seconds > 0
        ? date.toLocaleString()
        : "Unknown date",
    timestamp:
      Number.isFinite(seconds) && seconds > 0 ? seconds : 0,
  };
}

function normalizeTransaction(
  tx: EtherscanTransaction,
  walletAddress: string,
  chainId: number,
  isTokenTransfer: boolean,
  id = tx.hash
): WalletTransaction {
  const isIncoming =
    tx.to?.toLowerCase() === walletAddress.toLowerCase();

  const type = isIncoming ? "Received" : "Sent";

  const symbol = isTokenTransfer
    ? tx.tokenSymbol || "TOKEN"
    : "ETH";

  const asset = isTokenTransfer
    ? tx.tokenName || symbol
    : "Ethereum";

  const decimals = isTokenTransfer
    ? Number(tx.tokenDecimal ?? 18)
    : 18;

  const safeDecimals =
    Number.isInteger(decimals) && decimals >= 0 && decimals <= 255
      ? decimals
      : 18;

  const formattedAmount = formatTokenAmount(
    tx.value,
    safeDecimals
  );

  const dateInfo = formatTransactionDate(tx.timeStamp);

  const network =
    chainId === 11155111
      ? "Sepolia Testnet"
      : "Ethereum Mainnet";

  const explorerBase =
    chainId === 11155111
      ? "https://sepolia.etherscan.io/tx/"
      : "https://etherscan.io/tx/";

  return {
    id,

    hash: tx.hash,
    type,
    asset,
    symbol,

    amount: `${isIncoming ? "+" : "-"}${formattedAmount} ${symbol}`,

    date: dateInfo.date,
    timestamp: dateInfo.timestamp,

    status: getTransactionStatus(tx),

    explorerUrl: `${explorerBase}${tx.hash}`,

    // Additional transaction details
    from: tx.from,
    to: tx.to || "Contract creation",
    chainId,
    network,

    contractAddress: tx.contractAddress,
    blockNumber: tx.blockNumber,
    gas: tx.gas,
    gasPrice: tx.gasPrice,
    gasUsed: tx.gasUsed,

    isTokenTransfer,
  };
}

export async function getWalletTransactions(
  walletAddress: string,
  chainId: number
): Promise<WalletTransaction[]> {
  if (![1, 11155111].includes(chainId)) {
    throw new Error(
      "Unsupported network. Use Ethereum Mainnet or Sepolia."
    );
  }

  const response = await fetch(
    `${API_BASE_URL}/api/transactions/${walletAddress}?chain_id=${chainId}&page=1&offset=100`,
    {
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.detail || "Unable to load wallet transactions."
    );
  }

  const data: TransactionsApiResponse = await response.json();

  if (!data.success) {
    throw new Error("Transaction request was unsuccessful.");
  }

  const normalTransactions = data.normal_transactions.map((tx) =>
    normalizeTransaction(tx, walletAddress, chainId, false)
  );

  // Etherscan can omit logIndex. Count identical events before filtering
  // so changing the UI filter or inserting unrelated rows keeps IDs stable.
  const occurrences = new Map<string, number>();
  const tokenTransfers = data.token_transfers.map((tx) => {
    const event = tx.logIndex == null || tx.logIndex === ""
      ? [tx.contractAddress, tx.from, tx.to, tx.value].join(":")
      : tx.logIndex;
    const base = `${chainId}:${tx.hash}:token:${event}`;
    const occurrence = occurrences.get(base) ?? 0;
    occurrences.set(base, occurrence + 1);

    return normalizeTransaction(
      tx, walletAddress, chainId, true, `${base}:${occurrence}`
    );
  });

  return [...normalTransactions, ...tokenTransfers].sort(
    (a, b) => b.timestamp - a.timestamp
  );
}
