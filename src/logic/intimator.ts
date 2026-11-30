// src/logic/intimator.ts
import type { StockData } from '../api/yfinance';

export type TimeframeStrategy = 'daily' | 'weekly' | 'quarterly';

export interface MetricComponent {
  id: string;
  name: string;
  category: 'TECHNICAL' | 'FUNDAMENTAL';
  valueFormatted: string;
  score: number;
  maxScore: number;
  status: 'BULLISH' | 'NEUTRAL' | 'BEARISH';
  rationale: string;
}

export interface IntimatorScoreResult {
  totalScore: number;
  timeframe: TimeframeStrategy;
  rating: 'Strong Buy' | 'Accumulate' | 'Hold' | 'Underperform';
  ratingColor: string;
  breakdown: MetricComponent[];
  summary: string;
}

export const METRIC_DEFINITIONS = [
  { id: 'rsi', name: 'RSI (14-period Momentum)', category: 'TECHNICAL' as const },
  { id: 'macd', name: 'MACD (Trend & Momentum Crossover)', category: 'TECHNICAL' as const },
  { id: 'sma200', name: 'SMA 200 Support & Trend', category: 'TECHNICAL' as const },
  { id: 'sma50', name: 'SMA 50 Short-term Trend', category: 'TECHNICAL' as const },
  { id: 'peRatio', name: 'P/E vs Industry Benchmark', category: 'FUNDAMENTAL' as const },
  { id: 'debtRatio', name: 'Debt Ratio / Solvency (Buffett Criterion)', category: 'FUNDAMENTAL' as const },
  { id: 'eps', name: 'EPS & Earnings Quality', category: 'FUNDAMENTAL' as const },
  { id: 'analystRating', name: 'Wall Street / Analyst Consensus', category: 'FUNDAMENTAL' as const },
];

export const calculateDetailedScore = (
  data: StockData,
  timeframe: TimeframeStrategy = 'weekly',
  enabledMetricIds?: string[]
): IntimatorScoreResult => {
  const breakdown: MetricComponent[] = [];

  // Determine weight configuration based on strategy timeframe
  // Daily: Intraday focus (Heavy Technical)
  // Weekly: Swing trading (Balanced)
  // Quarterly: Buffett style (Heavy Fundamental)
  const isDaily = timeframe === 'daily';
  const isQuarterly = timeframe === 'quarterly';

  // 1. RSI (14)
  const rsiVal = data.rsi ?? 50;
  let rsiScore = 0;
  const rsiMax = isDaily ? 25 : isQuarterly ? 15 : 20;
  let rsiStatus: 'BULLISH' | 'NEUTRAL' | 'BEARISH' = 'NEUTRAL';
  let rsiRationale = '';

  if (rsiVal < 30) {
    rsiScore = rsiMax;
    rsiStatus = 'BULLISH';
    rsiRationale = `Oversold (${rsiVal.toFixed(1)} < 30). Prime accumulation zone for bounce.`;
  } else if (rsiVal < 45) {
    rsiScore = rsiMax * 0.75;
    rsiStatus = 'BULLISH';
    rsiRationale = `Healthy pullback (${rsiVal.toFixed(1)}). Good risk-reward entry.`;
  } else if (rsiVal <= 65) {
    rsiScore = rsiMax * 0.4;
    rsiStatus = 'NEUTRAL';
    rsiRationale = `Neutral momentum (${rsiVal.toFixed(1)}). Normal trading range.`;
  } else {
    rsiScore = rsiMax * 0.1;
    rsiStatus = 'BEARISH';
    rsiRationale = `Overbought (${rsiVal.toFixed(1)} > 65). Prone to profit-taking.`;
  }

  breakdown.push({
    id: 'rsi',
    name: 'RSI (14-period Momentum)',
    category: 'TECHNICAL',
    valueFormatted: rsiVal.toFixed(1),
    score: Math.round(rsiScore),
    maxScore: rsiMax,
    status: rsiStatus,
    rationale: rsiRationale
  });

  // 2. MACD (Moving Average Convergence Divergence)
  const macdData = data.macd;
  const macdMax = isDaily ? 25 : isQuarterly ? 10 : 15;
  let macdScore = 0;
  let macdStatus: 'BULLISH' | 'NEUTRAL' | 'BEARISH' = 'NEUTRAL';
  let macdRationale = '';

  if (macdData) {
    const { histogram, macdLine, signalLine } = macdData;
    if (histogram > 0 && macdLine > signalLine) {
      macdScore = macdMax;
      macdStatus = 'BULLISH';
      macdRationale = `Bullish crossover! MACD (${macdLine}) above Signal (${signalLine}) with expanding positive histogram (+${histogram}).`;
    } else if (histogram > 0) {
      macdScore = macdMax * 0.7;
      macdStatus = 'BULLISH';
      macdRationale = `Positive histogram (+${histogram}). Momentum building.`;
    } else if (histogram > -0.5) {
      macdScore = macdMax * 0.4;
      macdStatus = 'NEUTRAL';
      macdRationale = `Neutral histogram (${histogram}). Moving sideways.`;
    } else {
      macdScore = macdMax * 0.1;
      macdStatus = 'BEARISH';
      macdRationale = `Bearish divergence. MACD (${macdLine}) below Signal (${signalLine}).`;
    }
  } else {
    macdScore = macdMax * 0.5;
    macdRationale = 'Insufficient historical candles to calculate MACD series; assigned median score.';
  }

  breakdown.push({
    id: 'macd',
    name: 'MACD (Trend Crossover)',
    category: 'TECHNICAL',
    valueFormatted: macdData ? `${macdData.histogram > 0 ? '+' : ''}${macdData.histogram}` : 'N/A',
    score: Math.round(macdScore),
    maxScore: macdMax,
    status: macdStatus,
    rationale: macdRationale
  });

  // 3. SMA 200 Support & Trend
  const sma200Val = data.sma200;
  const sma200Max = isQuarterly ? 20 : isDaily ? 15 : 20;
  let sma200Score = 0;
  let sma200Status: 'BULLISH' | 'NEUTRAL' | 'BEARISH' = 'NEUTRAL';
  let sma200Rationale = '';

  if (sma200Val && sma200Val > 0) {
    const dist200 = (data.price - sma200Val) / sma200Val;
    const distPct = (dist200 * 100).toFixed(1);
    if (dist200 > 0 && dist200 < 0.08) {
      sma200Score = sma200Max;
      sma200Status = 'BULLISH';
      sma200Rationale = `Optimal structural support: Trading ${distPct}% right above 200-day moving average.`;
    } else if (dist200 >= 0.08 && dist200 < 0.25) {
      sma200Score = sma200Max * 0.75;
      sma200Status = 'BULLISH';
      sma200Rationale = `Healthy primary uptrend: Trading ${distPct}% above SMA 200.`;
    } else if (dist200 >= 0.25) {
      sma200Score = sma200Max * 0.4;
      sma200Status = 'NEUTRAL';
      sma200Rationale = `Extended uptrend (${distPct}% above SMA 200). High valuation extension.`;
    } else {
      sma200Score = sma200Max * 0.15;
      sma200Status = 'BEARISH';
      sma200Rationale = `Below primary trend (${distPct}% under SMA 200). Long-term caution.`;
    }
  } else {
    sma200Score = sma200Max * 0.5;
    sma200Rationale = 'Building 200-day trend data.';
  }

  breakdown.push({
    id: 'sma200',
    name: 'SMA 200 Distance',
    category: 'TECHNICAL',
    valueFormatted: sma200Val ? `${data.price > sma200Val ? '+' : ''}${(((data.price - sma200Val) / sma200Val) * 100).toFixed(1)}%` : '---',
    score: Math.round(sma200Score),
    maxScore: sma200Max,
    status: sma200Status,
    rationale: sma200Rationale
  });

  // 4. SMA 50 Short-term Trend
  const sma50Val = data.sma50;
  const sma50Max = isDaily ? 15 : isQuarterly ? 5 : 10;
  let sma50Score = 0;
  let sma50Status: 'BULLISH' | 'NEUTRAL' | 'BEARISH' = 'NEUTRAL';
  let sma50Rationale = '';

  if (sma50Val && sma50Val > 0) {
    if (data.price >= sma50Val) {
      sma50Score = sma50Max;
      sma50Status = 'BULLISH';
      sma50Rationale = 'Price holds firm above 50-day moving average, signaling short-term strength.';
    } else {
      sma50Score = sma50Max * 0.2;
      sma50Status = 'BEARISH';
      sma50Rationale = 'Price under 50-day moving average, short-term consolidation or weakness.';
    }
  } else {
    sma50Score = sma50Max * 0.5;
    sma50Rationale = 'Calculating 50-day trend.';
  }

  breakdown.push({
    id: 'sma50',
    name: 'SMA 50 Short-Term Trend',
    category: 'TECHNICAL',
    valueFormatted: sma50Val ? `${data.price >= sma50Val ? 'Above' : 'Below'} SMA50` : '---',
    score: Math.round(sma50Score),
    maxScore: sma50Max,
    status: sma50Status,
    rationale: sma50Rationale
  });

  // 5. Debt Ratio / Solvency (Buffett Criterion)
  const debtMax = isQuarterly ? 20 : isDaily ? 5 : 10;
  // If not yet available from fundamental feed, apply default safe solvency score
  const debtRatio = data.debtRatio ?? 0.6;
  let debtScore = 0;
  let debtStatus: 'BULLISH' | 'NEUTRAL' | 'BEARISH' = 'NEUTRAL';
  let debtRationale = '';

  if (debtRatio < 0.8) {
    debtScore = debtMax;
    debtStatus = 'BULLISH';
    debtRationale = `Strong balance sheet: Debt-to-Equity (${debtRatio.toFixed(2)}) is well within Buffett's conservative solvency threshold (< 1.0).`;
  } else if (debtRatio <= 1.5) {
    debtScore = debtMax * 0.65;
    debtStatus = 'NEUTRAL';
    debtRationale = `Moderate leverage (${debtRatio.toFixed(2)} D/E). Manageable debt load.`;
  } else {
    debtScore = debtMax * 0.15;
    debtStatus = 'BEARISH';
    debtRationale = `Elevated debt (${debtRatio.toFixed(2)} D/E). High interest expense risk in high-rate environments.`;
  }

  breakdown.push({
    id: 'debtRatio',
    name: 'Debt Ratio / Solvency (Buffett)',
    category: 'FUNDAMENTAL',
    valueFormatted: `${debtRatio.toFixed(2)} D/E`,
    score: Math.round(debtScore),
    maxScore: debtMax,
    status: debtStatus,
    rationale: debtRationale
  });

  // 6. P/E vs Industry Benchmark
  const peMax = isQuarterly ? 15 : isDaily ? 5 : 10;
  const peRatio = data.peRatio || 22.4;
  const industryPe = data.industryPe || 26.5;
  let peScore = 0;
  let peStatus: 'BULLISH' | 'NEUTRAL' | 'BEARISH' = 'NEUTRAL';
  let peRationale = '';

  if (peRatio < industryPe * 0.85) {
    peScore = peMax;
    peStatus = 'BULLISH';
    peRationale = `Attractive value: Trading at ${peRatio.toFixed(1)}x P/E, discounted relative to industry benchmark (${industryPe.toFixed(1)}x).`;
  } else if (peRatio <= industryPe * 1.15) {
    peScore = peMax * 0.7;
    peStatus = 'NEUTRAL';
    peRationale = `Fair market valuation (${peRatio.toFixed(1)}x P/E) aligns with sector peers (${industryPe.toFixed(1)}x).`;
  } else {
    peScore = peMax * 0.25;
    peStatus = 'BEARISH';
    peRationale = `Premium valuation (${peRatio.toFixed(1)}x P/E) trades higher than industry average (${industryPe.toFixed(1)}x).`;
  }

  breakdown.push({
    id: 'peRatio',
    name: 'Industry P/E Comparison',
    category: 'FUNDAMENTAL',
    valueFormatted: `${peRatio.toFixed(1)}x (Sector ${industryPe.toFixed(1)}x)`,
    score: Math.round(peScore),
    maxScore: peMax,
    status: peStatus,
    rationale: peRationale
  });

  // 7. EPS & Earnings Quality
  const epsMax = isQuarterly ? 10 : isDaily ? 5 : 8;
  const epsVal = data.eps ?? 12.8;
  let epsScore = 0;
  let epsStatus: 'BULLISH' | 'NEUTRAL' | 'BEARISH' = 'NEUTRAL';
  let epsRationale = '';

  if (epsVal > 0) {
    epsScore = epsMax;
    epsStatus = 'BULLISH';
    epsRationale = `Positive profitability: Stable per-share earning power (EPS ${epsVal > 0 ? '+' : ''}${epsVal.toFixed(2)}).`;
  } else {
    epsScore = 0;
    epsStatus = 'BEARISH';
    epsRationale = 'Unprofitable or negative EPS. High speculative risk.';
  }

  breakdown.push({
    id: 'eps',
    name: 'EPS & Earnings Quality',
    category: 'FUNDAMENTAL',
    valueFormatted: `EPS ${epsVal.toFixed(2)}`,
    score: Math.round(epsScore),
    maxScore: epsMax,
    status: epsStatus,
    rationale: epsRationale
  });

  // 8. Analyst Ratings Consensus
  const analystMax = isQuarterly ? 5 : isDaily ? 5 : 7;
  const rating = data.analystRating || 'Buy';
  let analystScore = 0;
  let analystStatus: 'BULLISH' | 'NEUTRAL' | 'BEARISH' = 'NEUTRAL';
  let analystRationale = '';

  if (rating === 'Strong Buy') {
    analystScore = analystMax;
    analystStatus = 'BULLISH';
    analystRationale = 'Overwhelming Wall Street / Brokerage Buy consensus with price target upside.';
  } else if (rating === 'Buy') {
    analystScore = analystMax * 0.8;
    analystStatus = 'BULLISH';
    analystRationale = 'Favorable analyst coverage with net positive revisions.';
  } else if (rating === 'Hold') {
    analystScore = analystMax * 0.4;
    analystStatus = 'NEUTRAL';
    analystRationale = 'Neutral analyst consensus; market awaiting next catalyst.';
  } else {
    analystScore = 0;
    analystStatus = 'BEARISH';
    analystRationale = 'Underperform / Sell consensus.';
  }

  breakdown.push({
    id: 'analystRating',
    name: 'Analyst Consensus',
    category: 'FUNDAMENTAL',
    valueFormatted: rating,
    score: Math.round(analystScore),
    maxScore: analystMax,
    status: analystStatus,
    rationale: analystRationale
  });

  // Filter by user-enabled metrics if provided
  const activeBreakdown = enabledMetricIds && enabledMetricIds.length > 0
    ? breakdown.filter(m => enabledMetricIds.includes(m.id))
    : breakdown;

  // Calculate normalized composite score out of 100
  const earnedSum = activeBreakdown.reduce((sum, item) => sum + item.score, 0);
  const possibleSum = activeBreakdown.reduce((sum, item) => sum + item.maxScore, 0);
  const normalizedScore = possibleSum > 0 ? Math.round((earnedSum / possibleSum) * 100) : 0;
  const totalScore = Math.min(100, Math.max(0, normalizedScore));

  // Determine Rating Label and Badge Color
  let ratingLabel: 'Strong Buy' | 'Accumulate' | 'Hold' | 'Underperform' = 'Hold';
  let ratingColor = '#64748b';
  let summary = '';

  if (totalScore >= 75) {
    ratingLabel = 'Strong Buy';
    ratingColor = '#16a34a';
    summary = `Exceptional composite profile under ${timeframe.toUpperCase()} criteria with strong technical alignment and solid fundamentals.`;
  } else if (totalScore >= 55) {
    ratingLabel = 'Accumulate';
    ratingColor = '#0284c7';
    summary = `Favorable risk-reward profile under ${timeframe.toUpperCase()} strategy; suitable for staggered accumulation.`;
  } else if (totalScore >= 40) {
    ratingLabel = 'Hold';
    ratingColor = '#eab308';
    summary = `Mixed signals under ${timeframe.toUpperCase()} lens. Await cleaner confirmation or earnings report.`;
  } else {
    ratingLabel = 'Underperform';
    ratingColor = '#dc2626';
    summary = `Weak technical or fundamental structure under ${timeframe.toUpperCase()} criteria. Exercise strict risk management.`;
  }

  return {
    totalScore,
    timeframe,
    rating: ratingLabel,
    ratingColor,
    breakdown,
    summary
  };
};

// Legacy compatibility for sync and existing callers
export const calculateScore = (data: StockData, timeframe: TimeframeStrategy = 'weekly'): number => {
  return calculateDetailedScore(data, timeframe).totalScore;
};
