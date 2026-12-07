export type StockMarket = "KR" | "US" | "JP" | "CN";
export type Currency = "KRW" | "USD" | "JPY" | "CNY";

export type Holding = {
  id: string;
  market: StockMarket;
  name: string;
  ticker: string;
  quantity: number;
  currentPrice: number;
  currency: Currency;
  exchangeRate: number;
  /** 증권사 캡처가 수수료·환산 방식 등으로 단순 곱과 다를 때 쓰는 원화 평가금액 */
  valueKrwOverride?: number;
};

export function holdingValueKrw(holding: Holding): number {
  return holding.valueKrwOverride ?? holding.quantity * holding.currentPrice * holding.exchangeRate;
}


export type PortfolioPosition = {
  holding: Holding;
  valueLocal: number;
  valueKrw: number;
  weight: number;
};

export type PortfolioSummary = {
  totalValueKrw: number;
  marketTotals: Record<StockMarket, number>;
  marketWeights: Record<StockMarket, number>;
  positions: PortfolioPosition[];
};

export function summarizePortfolio(holdings: Holding[]): PortfolioSummary {
  const positions = holdings.map((holding) => ({
    holding,
    valueLocal: holding.quantity * holding.currentPrice,
    valueKrw: holdingValueKrw(holding),
    weight: 0,
  }));
  const totalValueKrw = positions.reduce((sum, position) => sum + position.valueKrw, 0);
  const marketTotals: Record<StockMarket, number> = { KR: 0, US: 0, JP: 0, CN: 0 };

  positions.forEach((position) => {
    marketTotals[position.holding.market] += position.valueKrw;
    position.weight = totalValueKrw ? (position.valueKrw / totalValueKrw) * 100 : 0;
  });
  positions.sort((a, b) => b.valueKrw - a.valueKrw);

  return {
    totalValueKrw,
    marketTotals,
    marketWeights: {
      KR: totalValueKrw ? (marketTotals.KR / totalValueKrw) * 100 : 0,
      US: totalValueKrw ? (marketTotals.US / totalValueKrw) * 100 : 0,
      JP: totalValueKrw ? (marketTotals.JP / totalValueKrw) * 100 : 0,
      CN: totalValueKrw ? (marketTotals.CN / totalValueKrw) * 100 : 0,
    },
    positions,
  };
}
