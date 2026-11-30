// src/components/SettingsModal.tsx
import { useState } from 'react';
import { getSettings, updateSettings } from '../db/client';

interface SettingsModalProps {
  onClose: () => void;
}

export default function SettingsModal({ onClose }: SettingsModalProps) {
  const currentSettings = getSettings();
  const [apiKey, setApiKey] = useState(currentSettings.finnhubApiKey || '');
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = apiKey.trim();
    await updateSettings({
      finnhubApiKey: cleanKey || undefined,
      tier: cleanKey ? 'byok' : 'managed'
    });
    setSaved(true);
    setTimeout(() => {
      onClose();
    }, 600);
  };

  const handleClear = async () => {
    setApiKey('');
    await updateSettings({
      finnhubApiKey: undefined,
      tier: 'managed'
    });
    setSaved(true);
    setTimeout(() => {
      onClose();
    }, 600);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content settings-modal" onClick={e => e.stopPropagation()}>
        <h2>App & API Settings</h2>
        
        <div className="tier-info-banner">
          <strong>Current Mode: </strong>
          {apiKey.trim() ? (
            <span className="badge badge-byok">BYOK Tier (Personal Finnhub Key)</span>
          ) : (
            <span className="badge badge-managed">Managed Tier (Serverless Proxy)</span>
          )}
        </div>

        <form onSubmit={handleSave}>
          <div className="form-group">
            <label>Finnhub API Key (Optional BYOK)</label>
            <input 
              type="text"
              value={apiKey} 
              onChange={e => {
                setApiKey(e.target.value);
                setSaved(false);
              }}
              placeholder="e.g. c8abcdefg12345..." 
            />
            <small className="settings-help">
              Free users can supply their own free Finnhub key to direct earnings lookups directly from their personal quota. Leave blank to use our managed service.
              <br />
              <a href="https://finnhub.io/register" target="_blank" rel="noopener noreferrer">
                Get free Finnhub API Key &rarr;
              </a>
            </small>
          </div>

          {saved && <div className="settings-saved-banner">✓ Settings saved successfully!</div>}

          <div className="modal-actions">
            {apiKey.trim() && (
              <button type="button" onClick={handleClear} className="btn-secondary btn-danger-subtle">
                Clear Key
              </button>
            )}
            <button type="button" onClick={onClose} className="btn-secondary">Close</button>
            <button type="submit" className="btn-primary">Save Settings</button>
          </div>
        </form>
      </div>
    </div>
  );
}
