import { NextRequest, NextResponse } from "next/server";
import {
  naverSymbolsForHolding,
  normalizeNaverExchangeRates,
  QuoteLookupHolding,
} from "@/lib/portfolio-quotes";
import type { Currency, StockMarket } from "@/lib/portfolio";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",
  Referer: "https://m.stock.naver.com/",
  Accept: "application/json, text/plain, */*",
};
const MARKETS = new Set<StockMarket>(["KR", "US", "JP", "CN"]);
const CURRENCIES = new Set<Currency>(["KRW", "USD", "JPY", "CNY"]);

function numberFrom(value: unknown): number | null {
  const parsed = Number(String(value ?? "").replace(/,/g, ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

async function fetchJson(url: string): Promise<any> {
  const response = await fetch(url, { headers: HEADERS, cache: "no-store" });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
}

async function fetchNaverDomesticPrice(ticker: string) {
  const data = await fetchJson(
    `https://m.stock.naver.com/api/stock/${encodeURIComponent(ticker)}/basic`
  );
  const price = numberFrom(data?.closePrice);
  if (!price) throw new Error(`네이버 국내 현재가 없음: ${ticker}`);
  return { price, ticker, asOf: String(data?.localTradedAt ?? new Date().toISOString()) };
}

async function fetchNaverForeignPrice(holding: QuoteLookupHolding) {
  for (const symbol of naverSymbolsForHolding(holding)) {
    try {
      const data = await fetchJson(
        `https://api.stock.naver.com/stock/${encodeURIComponent(symbol)}/basic`
      );
      const price = numberFrom(data?.closePrice);
      if (price) {
        return {
          price,
          ticker: String(data?.symbolCode ?? holding.ticker).toUpperCase(),
          asOf: String(data?.localTradedAt ?? new Date().toISOString()),
        };
      }
    } catch {
      // 미국 거래소 접미사를 순서대로 시도합니다.
    }
  }
  throw new Error(`네이버 해외 현재가 없음: ${holding.ticker}`);
}

async function fetchNaverExchangeRates() {
  const data = await fetchJson("https://m.stock.naver.com/front-api/marketIndex/majors");
  const rows = Array.isArray(data?.result?.exchange) ? data.result.exchange : [];
  return normalizeNaverExchangeRates(rows);
}

function isLookupHolding(value: unknown): value is QuoteLookupHolding {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.ticker === "string" &&
    MARKETS.has(item.market as StockMarket) &&
    CURRENCIES.has(item.currency as Currency)
  );
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  const rawHoldings = (body as { holdings?: unknown })?.holdings;
  if (!Array.isArray(rawHoldings) || rawHoldings.length > 100) {
    return NextResponse.json({ error: "보유 종목 목록을 확인해 주세요." }, { status: 400 });
  }
  const holdings = rawHoldings.filter(isLookupHolding);
  if (holdings.length !== rawHoldings.length) {
    return NextResponse.json({ error: "보유 종목 형식이 올바르지 않습니다." }, { status: 400 });
  }

  let exchangeRates: Record<StockMarket, number | null>;
  try {
    exchangeRates = await fetchNaverExchangeRates();
  } catch {
    exchangeRates = { KR: 1, US: null, JP: null, CN: null };
  }

  const results = await Promise.all(
    holdings.map(async (holding) => {
      const exchangeRate = exchangeRates[holding.market];
      if (!exchangeRate) return { id: holding.id, ok: false as const };
      try {
        const { price, ticker, asOf } =
          holding.market === "KR"
            ? await fetchNaverDomesticPrice(holding.ticker)
            : await fetchNaverForeignPrice(holding);
        return {
          id: holding.id,
          ok: true as const,
          ticker,
          currentPrice: price,
          exchangeRate,
          source: "NAVER" as const,
          asOf,
        };
      } catch {
        return { id: holding.id, ok: false as const };
      }
    })
  );

  const quotes = results
    .filter((result) => result.ok)
    .map(({ ok: _ok, ...quote }) => quote);
  const failedIds = results.filter((result) => !result.ok).map((result) => result.id);

  return NextResponse.json(
    { quotes, failedIds, exchangeRates, updatedAt: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } }
  );
}
