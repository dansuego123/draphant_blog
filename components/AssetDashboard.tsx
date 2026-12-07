"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Currency,
  Holding,
  StockMarket,
  summarizePortfolio,
} from "@/lib/portfolio";
import { CAPTURED_HOLDINGS, PORTFOLIO_SNAPSHOT } from "@/lib/portfolio-data";
import { applyLiveQuotes, ExchangeRates, LiveQuote } from "@/lib/portfolio-quotes";
import { uid, useLocalRows } from "@/lib/storage";

const MARKET_META: Record<StockMarket, { label: string; flag: string; color: string; currency: Currency }> = {
  KR: { label: "국내주식", flag: "🇰🇷", color: "#e6533f", currency: "KRW" },
  US: { label: "미국주식", flag: "🇺🇸", color: "#2463eb", currency: "USD" },
  JP: { label: "일본주식", flag: "🇯🇵", color: "#7c5ce7", currency: "JPY" },
  CN: { label: "중국주식", flag: "🇨🇳", color: "#de2910", currency: "CNY" },
};

const POSITION_COLORS = ["#2463eb", "#e6533f", "#7c5ce7", "#12a594", "#e79b32", "#d4579b", "#55717c"];
const money = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 4 });
const localMoney = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

function positionGradient(positions: ReturnType<typeof summarizePortfolio>["positions"]) {
  if (!positions.length) return "conic-gradient(#e5e0d8 0 100%)";
  let cursor = 0;
  const stops = positions.map((position, index) => {
    const start = cursor;
    cursor += position.weight;
    return `${POSITION_COLORS[index % POSITION_COLORS.length]} ${start}% ${cursor}%`;
  });
  return `conic-gradient(${stops.join(", ")})`;
}

export default function AssetDashboard() {
  const { rows: holdings, setRows: setHoldings, ready } = useLocalRows<Holding>(
    "akopapa.portfolio.capture-2026-12-08",
    CAPTURED_HOLDINGS
  );
  const [message, setMessage] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [exchangeRates, setExchangeRates] = useState<ExchangeRates>({ KR: 1, US: null, JP: null, CN: null });
  const initialRefreshDone = useRef(false);
  const summary = useMemo(() => summarizePortfolio(holdings), [holdings]);

  const refreshQuotes = useCallback(async () => {
    if (!holdings.length || isRefreshing) return;
    setIsRefreshing(true);
    setMessage("현재가를 불러오는 중이에요.");
    try {
      const response = await fetch("/api/portfolio-quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          holdings: holdings.map(({ id, market, ticker, currency }) => ({
            id,
            market,
            ticker,
            currency,
          })),
        }),
      });
      if (!response.ok) throw new Error("시세 조회 실패");
      const data = (await response.json()) as {
        quotes: LiveQuote[];
        failedIds: string[];
        exchangeRates: ExchangeRates;
        updatedAt: string;
      };
      setHoldings((rows) => applyLiveQuotes(rows, data.quotes));
      setExchangeRates(data.exchangeRates);
      setUpdatedAt(data.updatedAt);
      setMessage(
        data.failedIds.length
          ? `${data.quotes.length}개 종목은 최신 시세로 갱신했고, ${data.failedIds.length}개 종목은 기존 값을 유지했어요.`
          : `${data.quotes.length}개 종목의 현재가와 환율을 갱신했어요.`
      );
    } catch {
      setMessage("현재가를 불러오지 못했어요. 잠시 후 다시 눌러 주세요.");
    } finally {
      setIsRefreshing(false);
    }
  }, [holdings, isRefreshing, setHoldings]);

  useEffect(() => {
    if (!ready || initialRefreshDone.current) return;
    initialRefreshDone.current = true;
    void refreshQuotes();
  }, [ready, refreshQuotes]);


  const addHolding = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const market = String(form.get("market")) as StockMarket;
    const quantity = Number(form.get("quantity"));
    const currentPrice = Number(form.get("currentPrice"));
    const exchangeRate = market === "KR" ? 1 : Number(form.get("exchangeRate"));
    if (![quantity, currentPrice, exchangeRate].every(Number.isFinite)) return;

    setHoldings((rows) => [
      ...rows,
      {
        id: uid("stock"),
        market,
        name: String(form.get("name") ?? "").trim(),
        ticker: String(form.get("ticker") ?? "").trim().toUpperCase(),
        quantity,
        currentPrice,
        currency: MARKET_META[market].currency,
        exchangeRate,
      },
    ]);
    event.currentTarget.reset();
    setMessage("종목을 추가했어요.");
  };

  return (
    <div className="asset-shell">
      <section className="asset-hero">
        <div>
          <span className="section-eyebrow">WEALTH · 한눈에 보는 자산</span>
          <h2>내 주식 자산 지도</h2>
          <p>한국·미국·일본·중국 주식을 같은 원화 기준으로 비교하고, 종목별 비중까지 확인합니다.</p>
        </div>
        <div className="asset-total">
          <span>총 주식 평가금액</span>
          <strong>{money.format(summary.totalValueKrw)}원</strong>
          <small>{holdings.length ? `${holdings.length}개 종목 · 보유 수량 기준` : "잔고 캡처 반영 대기"}</small>
          <button className="quote-refresh" type="button" onClick={() => void refreshQuotes()} disabled={isRefreshing || !holdings.length}>
            {isRefreshing ? "현재가 갱신 중…" : "현재가 새로고침"}
          </button>
          <small>{updatedAt ? `${new Date(updatedAt).toLocaleString("ko-KR")} 갱신` : "화면을 열면 현재가가 자동 반영됩니다."}</small>
        </div>
      </section>

      <section className="fx-strip" aria-label="국가별 원화 환율">
        {(Object.keys(MARKET_META) as StockMarket[]).map((market) => {
          const meta = MARKET_META[market];
          const rate = exchangeRates[market];
          const unit = market === "JP" ? 100 : 1;
          const displayedRate = rate ? rate * unit : null;
          return (
            <div key={market}>
              <span>{meta.flag} {meta.currency}</span>
              <b>{displayedRate ? `${localMoney.format(displayedRate)}원` : "조회 대기"}</b>
              <small>{unit} {meta.currency} 기준</small>
            </div>
          );
        })}
        <small className="fx-source">네이버 증권 환율 · JPY는 100엔 기준</small>
      </section>

      <section className="snapshot-strip" aria-label="캡처 잔고 요약">
        <div><span>주식 평가금액</span><b>{money.format(summary.totalValueKrw)}원</b></div>
        <div><span>국내 예수금</span><b>{money.format(PORTFOLIO_SNAPSHOT.domesticCashKrw)}원</b></div>
        <div><span>주식 + 예수금</span><b>{money.format(summary.totalValueKrw + PORTFOLIO_SNAPSHOT.domesticCashKrw)}원</b></div>
        <small>현재가와 환율이 조회된 종목은 실시간 데이터로 평가금액과 비중을 다시 계산합니다.</small>
      </section>

      {message && <p className="quote-message" role="status">{message}</p>}

      <section className="market-grid" aria-label="국가별 주식 비중">
        {(Object.keys(MARKET_META) as StockMarket[]).map((market) => {
          const meta = MARKET_META[market];
          return (
            <article className="market-card" key={market} style={{ "--market-color": meta.color } as React.CSSProperties}>
              <div className="market-title"><span>{meta.flag}</span><b>{meta.label}</b></div>
              <strong>{summary.marketWeights[market].toFixed(1)}%</strong>
              <span>{money.format(summary.marketTotals[market])}원</span>
              <div className="weight-track"><i style={{ width: `${summary.marketWeights[market]}%` }} /></div>
            </article>
          );
        })}
      </section>

      <section className="portfolio-grid">
        <article className="card allocation-card">
          <div className="section-heading">
            <div><span className="section-eyebrow">ALLOCATION</span><h3>종목별 비중</h3></div>
            <span className="privacy-chip">이 브라우저에만 저장</span>
          </div>
          <div className="allocation-visual">
            <div className="donut" style={{ background: positionGradient(summary.positions) }}>
              <div><b>{holdings.length}</b><span>종목</span></div>
            </div>
            <div className="allocation-legend">
              {summary.positions.length ? summary.positions.map((position, index) => (
                <div className="legend-row" key={position.holding.id}>
                  <i style={{ background: POSITION_COLORS[index % POSITION_COLORS.length] }} />
                  <span><b>{position.holding.name}</b><small>{MARKET_META[position.holding.market].label}</small></span>
                  <strong>{position.weight.toFixed(1)}%</strong>
                </div>
              )) : <p className="empty-copy">잔고 캡처를 보내주면 종목별 비중이 여기에 표시돼요.</p>}
            </div>
          </div>
        </article>

      </section>

      <section className="card holdings-card">
        <div className="section-heading">
          <div><span className="section-eyebrow">HOLDINGS</span><h3>보유 종목 상세</h3></div>
          <div className="holding-actions">
            <button className="text-action" onClick={() => setHoldings(CAPTURED_HOLDINGS)}>캡처 잔고로 복원</button>
            {holdings.length > 0 && <button className="text-action danger" onClick={() => setHoldings([])}>전체 삭제</button>}
          </div>
        </div>
        {holdings.length ? (
          <div className="table-scroll">
            <table className="holdings-table">
              <thead><tr><th>시장</th><th>종목</th><th>수량</th><th>현재가</th><th>환산 전 금액</th><th>원화 환산 금액</th><th>비중</th><th /></tr></thead>
              <tbody>{summary.positions.map((position) => {
                const { holding } = position;
                return (
                  <tr key={holding.id}>
                    <td><span className="market-pill" data-market={holding.market}>{MARKET_META[holding.market].flag} {holding.market}</span></td>
                    <td><b>{holding.name}</b><small>{holding.ticker}</small></td>
                    <td>{decimal.format(holding.quantity)}주</td>
                    <td>{decimal.format(holding.currentPrice)} {holding.currency}</td>
                    <td><b>{localMoney.format(position.valueLocal)} {holding.currency}</b></td>
                    <td><b>{money.format(position.valueKrw)}원</b></td>
                    <td>{position.weight.toFixed(1)}%</td>
                    <td><button className="row-delete" aria-label={`${holding.name} 삭제`} onClick={() => setHoldings((rows) => rows.filter((row) => row.id !== holding.id))}>×</button></td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        ) : <div className="empty-state"><span>◎</span><b>아직 등록된 주식이 없어요</b><p>주식 잔고 캡처를 보내주면 바로 반영할 수 있게 정리해 드릴게요.</p></div>}

        <details className="manual-entry">
          <summary>종목 한 개 직접 추가하기</summary>
          <form onSubmit={addHolding}>
            <label>시장<select className="field" name="market" defaultValue="KR"><option value="KR">국내 KR</option><option value="US">미국 US</option><option value="JP">일본 JP</option><option value="CN">중국 CN</option></select></label>
            <label>종목명<input className="field" name="name" required placeholder="종목명" /></label>
            <label>티커<input className="field" name="ticker" required placeholder="AAPL / 005930" /></label>
            <label>수량<input className="field" name="quantity" required type="number" min="0" step="any" /></label>
            <label>현재가<input className="field" name="currentPrice" required type="number" min="0" step="any" /></label>
            <label>환율<input className="field" name="exchangeRate" type="number" min="0" step="any" defaultValue="1" /><small>국내는 1</small></label>
            <button className="primary-action" type="submit">추가</button>
          </form>
        </details>
      </section>
    </div>
  );
}
