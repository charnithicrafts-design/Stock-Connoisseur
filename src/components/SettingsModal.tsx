// src/components/SettingsModal.tsx
import { useState, useMemo } from 'react';
import { getSettings, updateSettings, getStocks, getEvents } from '../db/client';
import type { TimeframeStrategy } from '../logic/intimator';

interface SettingsModalProps {
  onClose: () => void;
  onSettingsSaved?: () => void;
}

export default function SettingsModal({ onClose, onSettingsSaved }: SettingsModalProps) {
  const currentSettings = getSettings();
  
  const [tier, setTier] = useState<'managed' | 'byok'>(
    currentSettings.tier || (currentSettings.finnhubApiKey ? 'byok' : 'managed')
  );
  const [apiKey, setApiKey] = useState(currentSettings.finnhubApiKey || '');
  const [showKey, setShowKey] = useState(false);
  
  const [defaultStrategy, setDefaultStrategy] = useState<TimeframeStrategy>(
    currentSettings.scoringTimeframe || 'weekly'
  );

  const [testStatus, setTestStatus] = useState<{
    loading: boolean;
    success?: boolean;
    message?: string;
  }>({ loading: false });

  const [savedBanner, setSavedBanner] = useState(false);

  // Local storage telemetry
  const stocksCount = useMemo(() => getStocks().length, []);
  const eventsCount = useMemo(() => getEvents().length, []);
  const notifGranted = typeof Notification !== 'undefined' && Notification.permission === 'granted';

  const handleTestKey = async () => {
    const cleanKey = apiKey.trim();
    if (!cleanKey) {
      setTestStatus({
        loading: false,
        success: false,
        message: 'Please paste a Finnhub API key to test.'
      });
      return;
    }

    setTestStatus({ loading: true });
    try {
      const res = await fetch(`https://finnhub.io/api/v1/quote?symbol=AAPL&token=${cleanKey}`);
      if (res.ok) {
        const data = await res.json();
        if (typeof data.c === 'number') {
          setTestStatus({
            loading: false,
            success: true,
            message: '✓ Key verified! Connected to Finnhub Free Tier (60 calls/min).'
          });
          return;
        }
      }
      if (res.status === 401 || res.status === 403) {
        setTestStatus({
          loading: false,
          success: false,
          message: '✕ Authentication failed: Invalid or expired Finnhub token.'
        });
      } else {
        setTestStatus({
          loading: false,
          success: false,
          message: `✕ Unexpected response from Finnhub (HTTP ${res.status}).`
        });
      }
    } catch {
      setTestStatus({
        loading: false,
        success: false,
        message: '✕ Network check failed. Ensure your connection allows outgoing requests.'
      });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = apiKey.trim();
    const effectiveTier = tier === 'byok' && cleanKey ? 'byok' : 'managed';

    await updateSettings({
      finnhubApiKey: cleanKey || undefined,
      tier: effectiveTier,
      scoringTimeframe: defaultStrategy
    });

    setSavedBanner(true);
    if (onSettingsSaved) onSettingsSaved();
    setTimeout(() => {
      onClose();
    }, 700);
  };

  const handleClearKey = async () => {
    setApiKey('');
    setTier('managed');
    setTestStatus({ loading: false });
    await updateSettings({
      finnhubApiKey: undefined,
      tier: 'managed'
    });
    setSavedBanner(true);
    if (onSettingsSaved) onSettingsSaved();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content settings-modal-upgraded" onClick={e => e.stopPropagation()}>
        <div className="settings-header">
          <div>
            <h2>App & API Settings</h2>
            <p className="settings-subtitle">Configure data routing, API quotas, and investment preferences</p>
          </div>
          <button className="btn-close-modal" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <form onSubmit={handleSave}>
          {/* Section 1: Tier Selection Cards */}
          <div className="settings-section">
            <label className="section-label">Data Routing & Calendar Tier</label>
            <div className="tier-cards-grid">
              <div 
                className={`tier-card ${tier === 'managed' ? 'tier-card-active' : ''}`}
                onClick={() => setTier('managed')}
              >
                <div className="tier-card-radio">
                  <input 
                    type="radio" 
                    name="tier" 
                    checked={tier === 'managed'} 
                    onChange={() => setTier('managed')} 
                  />
                </div>
                <div className="tier-card-content">
                  <div className="tier-card-title">
                    <span>🌐 Managed Cloud Route</span>
                    <span className="tier-badge-pill pill-managed">Default</span>
                  </div>
                  <p className="tier-card-desc">
                    Zero setup required. Earnings dates route through our high-speed Vercel Edge serverless proxy with shared caching.
                  </p>
                </div>
              </div>

              <div 
                className={`tier-card ${tier === 'byok' ? 'tier-card-active' : ''}`}
                onClick={() => setTier('byok')}
              >
                <div className="tier-card-radio">
                  <input 
                    type="radio" 
                    name="tier" 
                    checked={tier === 'byok'} 
                    onChange={() => setTier('byok')} 
                  />
                </div>
                <div className="tier-card-content">
                  <div className="tier-card-title">
                    <span>⚡ BYOK (Finnhub API)</span>
                    <span className="tier-badge-pill pill-byok">Power User</span>
                  </div>
                  <p className="tier-card-desc">
                    Use your personal free Finnhub token. Direct browser-to-API requests with your own 60 calls/min quota.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: BYOK Configuration (visible when BYOK is active or has key) */}
          {tier === 'byok' && (
            <div className="settings-section byok-config-panel">
              <label className="section-label">Finnhub API Key</label>
              <div className="api-key-input-row">
                <div className="api-key-field">
                  <input 
                    type={showKey ? 'text' : 'password'}
                    value={apiKey} 
                    onChange={e => {
                      setApiKey(e.target.value);
                      setTestStatus({ loading: false });
                    }}
                    placeholder="Enter your Finnhub token (e.g. c8abcdefg...)" 
                  />
                  <button 
                    type="button" 
                    className="btn-toggle-mask"
                    onClick={() => setShowKey(!showKey)}
                    title={showKey ? 'Hide key' : 'Show key'}
                  >
                    {showKey ? '🔒' : '👁️'}
                  </button>
                </div>

                <button 
                  type="button" 
                  className="btn-test-key"
                  onClick={handleTestKey}
                  disabled={testStatus.loading || !apiKey.trim()}
                >
                  {testStatus.loading ? 'Verifying...' : '⚡ Test Key'}
                </button>
              </div>

              {testStatus.message && (
                <div className={`key-test-feedback ${testStatus.success ? 'feedback-success' : 'feedback-error'}`}>
                  {testStatus.message}
                </div>
              )}

              <small className="settings-help">
                Keys are stored 100% locally in your browser's encrypted IndexedDB and never sent to our servers.
                {' '}
                <a href="https://finnhub.io/register" target="_blank" rel="noopener noreferrer">
                  Get a free Finnhub API Key &rarr;
                </a>
              </small>
            </div>
          )}

          {/* Section 3: Default Scoring Strategy */}
          <div className="settings-section">
            <label className="section-label">Default Intimator Scoring Lens</label>
            <div className="strategy-select-wrapper">
              <select 
                value={defaultStrategy} 
                onChange={e => setDefaultStrategy(e.target.value as TimeframeStrategy)}
                className="settings-select"
              >
                <option value="daily">📊 Daily (Intraday Momentum - RSI 14, MACD, Fast SMA)</option>
                <option value="weekly">⚖️ Weekly (Swing Trading - Balanced Technical & Trend)</option>
                <option value="quarterly">💎 Quarterly (Buffett-Style Value - Low Debt, P/E Discount, EPS Quality)</option>
              </select>
            </div>
            <small className="settings-help">
              This sets the default strategy calculation across your wishlist cards. You can still inspect any stock's detailed breakdown at any time.
            </small>
          </div>

          {/* Section 4: Local Storage & Health Diagnostic */}
          <div className="settings-section storage-health-panel">
            <label className="section-label">Local Data & System Diagnostics</label>
            <div className="diagnostics-grid">
              <div className="diag-item">
                <span className="diag-label">Storage Engine</span>
                <span className="diag-value">IndexedDB (JsStorageDb)</span>
              </div>
              <div className="diag-item">
                <span className="diag-label">Tracked Stocks</span>
                <span className="diag-value">{stocksCount} items</span>
              </div>
              <div className="diag-item">
                <span className="diag-label">Scheduled Events</span>
                <span className="diag-value">{eventsCount} dates</span>
              </div>
              <div className="diag-item">
                <span className="diag-label">Desktop Alerts</span>
                <span className={`diag-value ${notifGranted ? 'text-green' : 'text-amber'}`}>
                  {notifGranted ? '✓ Enabled' : '○ Not Enabled'}
                </span>
              </div>
            </div>
          </div>

          {savedBanner && (
            <div className="settings-saved-toast">
              ✓ Preferences saved successfully!
            </div>
          )}

          <div className="modal-actions settings-modal-actions">
            {apiKey.trim() && (
              <button 
                type="button" 
                onClick={handleClearKey} 
                className="btn-secondary btn-danger-subtle"
              >
                Reset To Managed
              </button>
            )}
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Preferences
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
