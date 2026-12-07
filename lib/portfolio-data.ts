import type { Holding } from "./portfolio.ts";

const USD_KRW_AT_CAPTURE = 37_925_732 / 28_227.4;
const JPY_KRW_AT_CAPTURE = 3_012_498 / 325_384;

export const PORTFOLIO_SNAPSHOT = {
  label: "2026.12.08 제공 캡처 기준",
  domesticCashKrw: 91_049,
  domesticStockValueKrw: 76_116_680,
  usStockValueKrw: 37_925_732,
  jpStockValueKrw: 3_012_498,
} as const;

export const CAPTURED_HOLDINGS: Holding[] = [
  { id: "capture-kr-000660", market: "KR", name: "SK하이닉스", ticker: "000660", quantity: 10, currentPrice: 1_226_000, currency: "KRW", exchangeRate: 1, valueKrwOverride: 12_233_641 },
  { id: "capture-kr-003380", market: "KR", name: "하림지주", ticker: "003380", quantity: 2_500, currentPrice: 12_870, currency: "KRW", exchangeRate: 1, valueKrwOverride: 32_105_824 },
  { id: "capture-kr-005930", market: "KR", name: "삼성전자", ticker: "005930", quantity: 5, currentPrice: 186_100, currency: "KRW", exchangeRate: 1, valueKrwOverride: 928_500 },
  { id: "capture-kr-0204D0", market: "KR", name: "KODEX 현대차로보틱스밸류체인TOP3플러스", ticker: "0204D0", quantity: 403, currentPrice: 4_870, currency: "KRW", exchangeRate: 1, valueKrwOverride: 1_962_316 },
  { id: "capture-kr-035420", market: "KR", name: "NAVER", ticker: "035420", quantity: 22, currentPrice: 161_900, currency: "KRW", exchangeRate: 1, valueKrwOverride: 3_554_143 },
  { id: "capture-kr-035900", market: "KR", name: "JYP Ent.", ticker: "035900", quantity: 140, currentPrice: 48_100, currency: "KRW", exchangeRate: 1, valueKrwOverride: 6_719_522 },
  { id: "capture-kr-136480", market: "KR", name: "하림", ticker: "136480", quantity: 3_017, currentPrice: 2_610, currency: "KRW", exchangeRate: 1, valueKrwOverride: 7_857_441 },
  { id: "capture-kr-352820", market: "KR", name: "하이브", ticker: "352820", quantity: 62, currentPrice: 173_400, currency: "KRW", exchangeRate: 1, valueKrwOverride: 10_727_687 },
  { id: "capture-kr-487240", market: "KR", name: "KODEX AI전력핵심설비", ticker: "487240", quantity: 1, currentPrice: 27_610, currency: "KRW", exchangeRate: 1, valueKrwOverride: 27_606 },

  { id: "capture-us-GOOGL", market: "US", name: "알파벳 A", ticker: "GOOGL", quantity: 33, currentPrice: 9_541.42 / 33, currency: "USD", exchangeRate: USD_KRW_AT_CAPTURE },
  { id: "capture-us-TSLA", market: "US", name: "테슬라", ticker: "TSLA", quantity: 18, currentPrice: 6_601.96 / 18, currency: "USD", exchangeRate: USD_KRW_AT_CAPTURE },
  { id: "capture-us-AAPL", market: "US", name: "애플", ticker: "AAPL", quantity: 18, currentPrice: 6_239.06 / 18, currency: "USD", exchangeRate: USD_KRW_AT_CAPTURE },
  { id: "capture-us-NVDA", market: "US", name: "엔비디아", ticker: "NVDA", quantity: 19, currentPrice: 2_484.08 / 19, currency: "USD", exchangeRate: USD_KRW_AT_CAPTURE },
  { id: "capture-us-TSLL", market: "US", name: "TSLL", ticker: "TSLL", quantity: 218, currentPrice: 1_911.02 / 218, currency: "USD", exchangeRate: USD_KRW_AT_CAPTURE },
  { id: "capture-us-PLTR", market: "US", name: "팔란티어", ticker: "PLTR", quantity: 6, currentPrice: 1_057.9 / 6, currency: "USD", exchangeRate: USD_KRW_AT_CAPTURE },
  { id: "capture-us-SPACEX", market: "US", name: "스페이스X", ticker: "SPCX", quantity: 3, currentPrice: 391.96 / 3, currency: "USD", exchangeRate: USD_KRW_AT_CAPTURE },

  { id: "capture-jp-3659", market: "JP", name: "넥슨 재팬", ticker: "3659", quantity: 100, currentPrice: 325_384 / 100, currency: "JPY", exchangeRate: JPY_KRW_AT_CAPTURE },
];
