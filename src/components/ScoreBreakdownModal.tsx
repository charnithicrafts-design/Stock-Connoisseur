// src/components/ScoreBreakdownModal.tsx
import { useState, useMemo } from 'react';
import type { StockData } from '../api/yfinance';
import { 
  calculateDetailedScore, 
  METRIC_DEFINITIONS, 
  type TimeframeStrategy 
} from '../logic/intimator';
import { getSettings, updateSettings } from '../db/client';

interface ScoreBreakdownModalProps {
  symbol: string;
  name: string;
  stockData: StockData | null;
  onClose: () => void;
  onSavePreference?: () => void;
}

export default function ScoreBreakdownModal({
  symbol,
  name,
  stockData,
  onClose,
  onSavePreference
}: ScoreBreakdownModalProps) {
  const currentSettings = getSettings();
  
  const [timeframe, setTimeframe] = useState<TimeframeStrategy>(
    currentSettings.scoringTimeframe || 'weekly'
  );
  
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'TECHNICAL' | 'FUNDAMENTAL'>('ALL');
  
  const [enabledMetricIds, setEnabledMetricIds] = useState<string[]>(
    currentSettings.enabledMetricIds || METRIC_DEFINITIONS.map(m => m.id)
  );

  const [savedBanner, setSavedBanner] = useState(false);

  // Fallback default stock data if stock has not been synced yet
  const effectiveData: StockData = useMemo(() => {
    if (stockData) return stockData;
    return {
      price: 211,
      peRatio: 22.4,
      marketCap: 0,
      sma200: 215,
      sma50: 208,
      rsi: 38.5,
      macd: {
        macdLine: 1.2,
        signalLine: 0.8,
        histogram: 0.4
      },
      debtRatio: 0.55,
      industryPe: 26.5,
      eps: 14.2,
      analystRating: 'Buy'
    };
  }, [stockData]);

  // Compute detailed breakdown dynamically based on selected timeframe & metric toggles
  const detailedScore = useMemo(() => {
    return calculateDetailedScore(effectiveData, timeframe, enabledMetricIds);
  }, [effectiveData, timeframe, enabledMetricIds]);

  const filteredBreakdown = useMemo(() => {
    if (selectedCategory === 'ALL') return detailedScore.breakdown;
    return detailedScore.breakdown.filter(item => item.category === selectedCategory);
  }, [detailedScore.breakdown, selectedCategory]);

  const toggleMetric = (id: string) => {
    setEnabledMetricIds(prev => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev; // Keep at least one active
        return prev.filter(item => item !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleSaveDefault = async () => {
    await updateSettings({
      scoringTimeframe: timeframe,
      enabledMetricIds
    });
    setSavedBanner(true);
    if (onSavePreference) onSavePreference();
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const cleanSymbol = symbol.split('.')[0];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content score-breakdown-modal" onClick={e => e.stopPropagation()}>
        <div className="score-modal-header">
          <div>
            <h2>Intimator Score Breakdown</h2>
            <p className="score-modal-subtitle">
              <strong>{cleanSymbol}</strong> &bull; {name}
            </p>
          </div>
          <button className="btn-close-modal" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {/* Timeframe & Strategy Selector Dropdown */}
        <div className="strategy-picker-box">
          <label htmlFor="timeframe-select">Strategy Horizon / Investment Lens:</label>
          <div className="strategy-dropdown-wrapper">
            <select 
              id="timeframe-select"
              value={timeframe} 
              onChange={e => setTimeframe(e.target.value as TimeframeStrategy)}
              className="strategy-select"
            >
              <option value="daily">Daily (Intraday / Momentum - Heavy Technical)</option>
              <option value="weekly">Weekly (Swing Trading / Position - Balanced)</option>
              <option value="quarterly">Quarterly (Buffett-Style Long-Term - Heavy Fundamental)</option>
            </select>
          </div>
        </div>

        {/* Score Summary Display */}
        <div className="score-hero-card">
          <div className="score-hero-left">
            <span className="hero-score-number">{detailedScore.totalScore}</span>
            <span className="hero-score-max">/ 100</span>
          </div>
          <div className="score-hero-right">
            <div className="hero-rating-badge" style={{ backgroundColor: detailedScore.ratingColor }}>
              {detailedScore.rating}
            </div>
            <p className="hero-summary-text">{detailedScore.summary}</p>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="breakdown-category-tabs">
          <button 
            type="button"
            className={selectedCategory === 'ALL' ? 'active' : ''} 
            onClick={() => setSelectedCategory('ALL')}
          >
            All Metrics ({detailedScore.breakdown.length})
          </button>
          <button 
            type="button"
            className={selectedCategory === 'TECHNICAL' ? 'active' : ''} 
            onClick={() => setSelectedCategory('TECHNICAL')}
          >
            Technicals (RSI, MACD, SMA)
          </button>
          <button 
            type="button"
            className={selectedCategory === 'FUNDAMENTAL' ? 'active' : ''} 
            onClick={() => setSelectedCategory('FUNDAMENTAL')}
          >
            Fundamentals (Buffett Criteria)
          </button>
        </div>

        {/* Itemized Metric Breakdown List */}
        <div className="breakdown-list">
          {filteredBreakdown.map(item => {
            const isEnabled = enabledMetricIds.includes(item.id);
            return (
              <div 
                key={item.id} 
                className={`breakdown-item status-${item.status.toLowerCase()} ${!isEnabled ? 'item-disabled' : ''}`}
              >
                <div className="breakdown-item-top">
                  <div className="breakdown-title-group">
                    <input 
                      type="checkbox" 
                      checked={isEnabled} 
                      onChange={() => toggleMetric(item.id)}
                      title="Include this metric in composite score"
                    />
                    <span className="breakdown-name">{item.name}</span>
                    <span className={`pill-category pill-${item.category.toLowerCase()}`}>
                      {item.category}
                    </span>
                  </div>
                  <div className="breakdown-score-group">
                    <span className={`pill-status pill-${item.status.toLowerCase()}`}>
                      {item.status}
                    </span>
                    <span className="breakdown-score-val">
                      {item.score} / {item.maxScore} pts
                    </span>
                  </div>
                </div>

                <div className="breakdown-item-detail">
                  <div className="breakdown-current-metric">
                    <strong>Observed: </strong>{item.valueFormatted}
                  </div>
                  <p className="breakdown-rationale">{item.rationale}</p>
                </div>
              </div>
            );
          })}
        </div>

        {savedBanner && (
          <div className="score-saved-toast">
            ✓ Preferred {timeframe.toUpperCase()} strategy & active metrics saved!
          </div>
        )}

        <div className="modal-actions score-modal-actions">
          <button 
            type="button" 
            onClick={handleSaveDefault} 
            className="btn-secondary"
            title="Save chosen timeframe and metric selections as default across your portfolio"
          >
            💾 Save As Default Strategy
          </button>
          <button type="button" onClick={onClose} className="btn-primary">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
