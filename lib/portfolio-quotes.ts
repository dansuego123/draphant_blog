import type { Holding, StockMarket } from "./portfolio.ts";

export type LiveQuote = {
  id: string;
  ticker?: string;
  currentPrice: number;
  exchangeRate: number;
  source?: "NAVER" | "YAHOO";
  asOf?: string;
};

export type QuoteLookupHolding = Pick<Holding, "id" | "market" | "ticker" | "currency">;
export type ExchangeRates = Record<StockMarket, number | null>;

function positiveNumber(value: unknown): number | null {
  const parsed = Number(String(value ?? "").replace(/,/g, ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function normalizeNaverExchangeRates(
  rows: Array<{ exchangeCode?: unknown; closePrice?: unknown }>
): ExchangeRates {
  const rate = (code: string) => positiveNumber(
    rows.find((row) => row.exchangeCode === code)?.closePrice
  );
  const jpyPerHundred = rate("JPY");
  return {
    KR: 1,
    US: rate("USD"),
    JP: jpyPerHundred ? jpyPerHundred / 100 : null,
    CN: rate("CNY"),
  };
}

export function naverSymbolsForHolding(
  holding: Pick<Holding, "market" | "ticker">
): string[] {
  const rawTicker = holding.ticker.trim().toUpperCase();
  const ticker = rawTicker === "SPACE-X" || rawTicker === "SPACEX" ? "SPCX" : rawTicker;
  if (holding.market === "US") {
    if (ticker.includes(".")) return [ticker];
    return [`${ticker}.O`, `${ticker}.N`, `${ticker}.K`, `${ticker}.A`];
  }
  if (holding.market === "JP") return [ticker.endsWith(".T") ? ticker : `${ticker}.T`];
  if (holding.market === "CN") {
    if (/\.(SS|SZ|HK)$/.test(ticker)) return [ticker];
    return [ticker.startsWith("6") ? `${ticker}.SS` : `${ticker}.SZ`];
  }
  return [ticker];
}

export function applyLiveQuotes(holdings: Holding[], quotes: LiveQuote[]): Holding[] {
  const quoteById = new Map(quotes.map((quote) => [quote.id, quote]));

  return holdings.map((holding) => {
    const quote = quoteById.get(holding.id);
    if (!quote) return holding;

    const { valueKrwOverride: _snapshotValue, ...liveHolding } = holding;
    return {
      ...liveHolding,
      ticker: quote.ticker ?? liveHolding.ticker,
      currentPrice: quote.currentPrice,
      exchangeRate: quote.exchangeRate,
    };
  });
}

export function exchangeCodeForMarket(market: StockMarket): "USD" | "JPY" | "CNY" | null {
  if (market === "US") return "USD";
  if (market === "JP") return "JPY";
  if (market === "CN") return "CNY";
  return null;
}
