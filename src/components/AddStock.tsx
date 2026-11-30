// src/components/AddStock.tsx
import React, { useState } from 'react';
import { addStock, updateEvent } from '../db/client';
import { fetchNextReportDate } from '../api/calendar';

export default function AddStock({ market, onAdd }: { market: string, onAdd: () => void }) {
  const [symbol, setSymbol] = useState('');
  const [name, setName] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currency = market === 'US' ? 'USD' : 'INR';
    
    let normalizedSymbol = symbol.toUpperCase().trim();
    if (market === 'IN' && !normalizedSymbol.includes('.')) {
      normalizedSymbol += '.NS';
    }

    await addStock({ 
        symbol: normalizedSymbol, 
        name, 
        market, 
        currency, 
        notes: '', 
        added_at: new Date().toISOString() 
    });

    // Auto-fetch upcoming report date in background
    fetchNextReportDate(normalizedSymbol).then(result => {
      if (result.date) {
        updateEvent(normalizedSymbol, result.date);
      }
    }).catch(err => {
      console.warn('Auto calendar sync after add skipped:', err);
    });

    setSymbol('');
    setName('');
    onAdd();
  };

  return (
    <form onSubmit={handleSubmit} className="add-stock-form">
      <input value={symbol} onChange={e => setSymbol(e.target.value)} placeholder="Symbol (e.g. AAPL)" required />
      <input value={name} onChange={e => setName(e.target.value)} placeholder="Name (e.g. Apple Inc.)" required />
      <button type="submit">Add Stock</button>
    </form>
  );
}
