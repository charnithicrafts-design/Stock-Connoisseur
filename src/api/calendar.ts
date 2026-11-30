// src/api/calendar.ts
import { getSettings } from '../db/client';

interface FinnhubEarningsEntry {
  date: string;
  symbol?: string;
  epsActual?: number | null;
  epsEstimate?: number | null;
}

export interface CalendarFetchResult {
  date: string | null;
  source: 'byok' | 'managed' | 'estimated' | 'none';
  message?: string;
}

/**
 * Projects a quarter date (~90 days in the future).
 */
export const projectNextQuarterDate = (fromDate?: string): string => {
  const base = fromDate ? new Date(fromDate) : new Date();
  const validBase = isNaN(base.getTime()) ? new Date() : base;
  const projected = new Date(validBase.getTime() + 90 * 24 * 60 * 60 * 1000);
  return projected.toISOString().split('T')[0];
};

/**
 * Fetches the next confirmed or announced report date using dual-tier routing:
 * 1. BYOK: User-provided Finnhub API key (Free tier BYOK)
 * 2. Managed: Serverless endpoint (/api/calendar) for new/managed users
 * 3. Graceful fallback when unannounced
 */
export const fetchNextReportDate = async (symbol: string): Promise<CalendarFetchResult> => {
  const cleanSymbol = symbol.trim().toUpperCase();
  const isIndian = cleanSymbol.endsWith('.NS') || cleanSymbol.endsWith('.BO');
  const targetSymbol = isIndian ? cleanSymbol : cleanSymbol.replace(/\.(NS|BO)$/, '');

  const settings = getSettings();
  const today = new Date().toISOString().split('T')[0];
  const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  // Tier 1: BYOK (User entered personal API key)
  if (settings.finnhubApiKey && settings.finnhubApiKey.trim()) {
    try {
      const url = `https://finnhub.io/api/v1/calendar/earnings?from=${today}&to=${nextYear}&symbol=${encodeURIComponent(targetSymbol)}&token=${settings.finnhubApiKey.trim()}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const earnings: FinnhubEarningsEntry[] = data.earningsCalendar || [];
        if (earnings.length > 0) {
          earnings.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
          const upcoming = earnings.find(e => e.date >= today);
          if (upcoming && upcoming.date) {
            return {
              date: upcoming.date,
              source: 'byok',
              message: 'Fetched using your personal Finnhub key'
            };
          }
        }
      }
    } catch (err) {
      console.warn('BYOK calendar fetch failed, falling back to managed tier:', err);
    }
  }

  // Tier 2: Managed Serverless Route (/api/calendar)
  try {
    const res = await fetch(`/api/calendar?symbol=${encodeURIComponent(cleanSymbol)}`);
    if (res.ok) {
      const data = await res.json();
      if (data.nextReportDate) {
        return {
          date: data.nextReportDate,
          source: 'managed',
          message: 'Fetched via managed serverless calendar'
        };
      }
    }
  } catch (err) {
    console.warn('Managed calendar route unavailable or unannounced:', err);
  }

  return {
    date: null,
    source: 'none',
    message: 'No announced date found. You can set it manually or project +90 days.'
  };
};
