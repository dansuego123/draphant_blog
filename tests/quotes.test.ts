import test from "node:test";
import assert from "node:assert/strict";
import {
  applyLiveQuotes,
  naverSymbolsForHolding,
  normalizeNaverExchangeRates,
} from "../lib/portfolio-quotes.ts";
import type { Holding } from "../lib/portfolio.ts";

const snapshotHolding: Holding = {
  id: "capture-us-AAPL",
  market: "US",
  name: "애플",
  ticker: "AAPL",
  quantity: 18,
  currentPrice: 300,
  currency: "USD",
  exchangeRate: 1300,
  valueKrwOverride: 7_000_000,
};

test("시장별 티커를 네이버 증권 조회 심볼로 바꾼다", () => {
  assert.deepEqual(naverSymbolsForHolding({ market: "US", ticker: "AAPL" }), ["AAPL.O", "AAPL.N", "AAPL.K", "AAPL.A"]);
  assert.deepEqual(naverSymbolsForHolding({ market: "JP", ticker: "3659" }), ["3659.T"]);
  assert.deepEqual(naverSymbolsForHolding({ market: "CN", ticker: "600519" }), ["600519.SS"]);
  assert.deepEqual(naverSymbolsForHolding({ market: "CN", ticker: "000001" }), ["000001.SZ"]);
  assert.deepEqual(naverSymbolsForHolding({ market: "US", ticker: "SPACE-X" }), ["SPCX.O", "SPCX.N", "SPCX.K", "SPCX.A"]);
});

test("실시간 시세를 반영할 때 수량은 유지하고 캡처 평가금액 덮어쓰기를 제거한다", () => {
  const result = applyLiveQuotes(
    [snapshotHolding],
    [{ id: snapshotHolding.id, ticker: "AAPL", currentPrice: 349.46, exchangeRate: 1312.57 }]
  );

  assert.equal(result[0].quantity, 18);
  assert.equal(result[0].currentPrice, 349.46);
  assert.equal(result[0].exchangeRate, 1312.57);
  assert.equal(result[0].ticker, "AAPL");
  assert.equal(result[0].valueKrwOverride, undefined);
});

test("네이버 환율을 원화 환산 단위로 정규화한다", () => {
  assert.deepEqual(
    normalizeNaverExchangeRates([
      { exchangeCode: "USD", closePrice: "1,313.50" },
      { exchangeCode: "JPY", closePrice: "819.04" },
      { exchangeCode: "CNY", closePrice: "197.01" },
    ]),
    { KR: 1, US: 1313.5, JP: 8.1904, CN: 197.01 }
  );
});

test("조회되지 않은 종목은 기존 값을 그대로 유지한다", () => {
  const result = applyLiveQuotes([snapshotHolding], []);
  assert.deepEqual(result, [snapshotHolding]);
});
