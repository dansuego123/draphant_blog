import test from "node:test";
import assert from "node:assert/strict";
import { holdingValueKrw, summarizePortfolio } from "../lib/portfolio.ts";
import { CAPTURED_HOLDINGS, PORTFOLIO_SNAPSHOT } from "../lib/portfolio-data.ts";

const holdings = [
  {
    id: "cn-1",
    market: "CN" as const,
    name: "중국 예시 종목",
    ticker: "CN",
    quantity: 5,
    currentPrice: 20,
    currency: "CNY" as const,
    exchangeRate: 200,
  },
  {
    id: "kr-1",
    market: "KR" as const,
    name: "국내 예시 종목",
    ticker: "KR",
    quantity: 10,
    currentPrice: 10000,
    currency: "KRW" as const,
    exchangeRate: 1,
  },
  {
    id: "us-1",
    market: "US" as const,
    name: "미국 예시 종목",
    ticker: "US",
    quantity: 2,
    currentPrice: 100,
    currency: "USD" as const,
    exchangeRate: 1000,
  },
  {
    id: "jp-1",
    market: "JP" as const,
    name: "일본 예시 종목",
    ticker: "JP",
    quantity: 100,
    currentPrice: 10,
    currency: "JPY" as const,
    exchangeRate: 10,
  },
];

test("보유 수량·현재가·환율로 원화 평가금액을 계산한다", () => {
  assert.equal(
    holdingValueKrw({
      id: "us-1",
      market: "US",
      name: "미국 예시 종목",
      ticker: "US",
      quantity: 2,
      currentPrice: 100,
      currency: "USD",
      exchangeRate: 1350,
    }),
    270000
  );
});

test("각 종목의 환산 전 현지 통화 금액과 원화 금액을 함께 계산한다", () => {
  const summary = summarizePortfolio([
    {
      id: "jp-amounts",
      market: "JP",
      name: "일본 종목",
      ticker: "1234",
      quantity: 3,
      currentPrice: 2500,
      currency: "JPY",
      exchangeRate: 8.2,
    },
  ]);

  assert.equal(summary.positions[0].valueLocal, 7500);
  assert.ok(Math.abs(summary.positions[0].valueKrw - 61500) < 1e-9);
});

test("전체 평가금액과 국가별·종목별 비중을 계산한다", () => {
  const summary = summarizePortfolio(holdings);

  assert.equal(summary.totalValueKrw, 330000);
  assert.deepEqual(summary.marketTotals, { KR: 100000, US: 200000, JP: 10000, CN: 20000 });
  assert.equal(summary.marketWeights.KR, 100000 / 330000 * 100);
  assert.equal(summary.marketWeights.US, 200000 / 330000 * 100);
  assert.equal(summary.marketWeights.JP, 10000 / 330000 * 100);
  assert.equal(summary.marketWeights.CN, 20000 / 330000 * 100);
  assert.equal(summary.positions[0].holding.ticker, "US");
  assert.equal(summary.positions[0].weight, 200000 / 330000 * 100);
});

test("제공된 4장의 캡처 잔고를 국가별 수량과 평가금액으로 반영한다", () => {
  const summary = summarizePortfolio(CAPTURED_HOLDINGS);

  assert.equal(CAPTURED_HOLDINGS.length, 17);
  assert.deepEqual(
    Object.fromEntries(
      (["KR", "US", "JP"] as const).map((market) => [
        market,
        CAPTURED_HOLDINGS.filter((holding) => holding.market === market).length,
      ])
    ),
    { KR: 9, US: 7, JP: 1 }
  );
  assert.equal(Math.round(summary.marketTotals.KR), 76_116_680);
  assert.equal(Math.round(summary.marketTotals.US), 37_925_732);
  assert.equal(Math.round(summary.marketTotals.JP), 3_012_498);
  assert.equal(Math.round(summary.totalValueKrw), 117_054_910);
  assert.equal(PORTFOLIO_SNAPSHOT.domesticCashKrw, 91_049);
});
