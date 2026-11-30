// src/components/EditModal.tsx
import { useState, useEffect } from 'react';
import { fetchNextReportDate, projectNextQuarterDate } from '../api/calendar';

interface EditModalProps {
  symbol: string;
  name: string;
  notes: string;
  reportDate: string;
  onSave: (newSymbol: string, newName: string, newNotes: string, newReportDate: string) => void;
  onClose: () => void;
}

export default function EditModal({ symbol, name, notes, reportDate, onSave, onClose }: EditModalProps) {
  const [editSymbol, setEditSymbol] = useState(symbol);
  const [editName, setEditName] = useState(name);
  const [editNotes, setEditNotes] = useState(notes || '');
  const [editReportDate, setEditReportDate] = useState(reportDate || '');
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  // Auto-fetch report date on modal open if not already set
  useEffect(() => {
    if (!reportDate && symbol) {
      handleSyncDate(symbol, false);
    }
  }, [symbol, reportDate]);

  const handleSyncDate = async (targetSymbol = editSymbol, isManualClick = true) => {
    if (!targetSymbol) return;
    setSyncing(true);
    setSyncStatus(null);
    try {
      const result = await fetchNextReportDate(targetSymbol);
      if (result.date) {
        setEditReportDate(result.date);
        setSyncStatus(`✓ Date synced via ${result.source.toUpperCase()}`);
      } else {
        if (isManualClick) {
          setSyncStatus('No official date announced. Use +90d or enter manually.');
        }
      }
    } catch {
      if (isManualClick) {
        setSyncStatus('Failed to check calendar. Please enter date manually.');
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleProjectQuarter = () => {
    const projected = projectNextQuarterDate(editReportDate);
    setEditReportDate(projected);
    setSyncStatus('✓ Projected +90 days ahead');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editSymbol.trim() && editName.trim()) {
      onSave(editSymbol.trim(), editName.trim(), editNotes.trim(), editReportDate);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <h2>Edit Stock Details</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Symbol</label>
            <input 
              value={editSymbol} 
              onChange={e => setEditSymbol(e.target.value)} 
              placeholder="Symbol" 
              required 
            />
          </div>
          <div className="form-group">
            <label>Name</label>
            <input 
              value={editName} 
              onChange={e => setEditName(e.target.value)} 
              placeholder="Name" 
              required 
            />
          </div>
          <div className="form-group">
            <div className="label-with-actions">
              <label>Next Report Date</label>
              <div className="quick-actions">
                <button
                  type="button"
                  className="btn-quick-action"
                  onClick={() => handleSyncDate(editSymbol, true)}
                  disabled={syncing}
                  title="Auto-fetch official upcoming earnings date"
                >
                  {syncing ? '🔄 Syncing...' : '🔄 Sync Date'}
                </button>
                <button
                  type="button"
                  className="btn-quick-action"
                  onClick={handleProjectQuarter}
                  title="Project +90 days into next fiscal quarter"
                >
                  +90d Project
                </button>
              </div>
            </div>
            <input 
              type="date"
              value={editReportDate} 
              onChange={e => {
                setEditReportDate(e.target.value);
                setSyncStatus(null);
              }} 
            />
            {syncStatus && <small className="sync-status-msg">{syncStatus}</small>}
          </div>
          <div className="form-group">
            <label>Performance Notes / Entry-Exit Strategy</label>
            <textarea 
              value={editNotes} 
              onChange={e => setEditNotes(e.target.value)} 
              placeholder="Take notes on performance, entry and exit positions..." 
              rows={4}
            />
          </div>
          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  );
}
