// api/calendar.ts
// Vercel Serverless Function: Fetches next report / earnings date
export default async function handler(req: any, res: any) {
  // Set CORS and caching headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { symbol } = req.query;
  if (!symbol || typeof symbol !== 'string') {
    return res.status(400).json({ error: 'Missing symbol query parameter' });
  }

  const cleanSymbol = symbol.trim().toUpperCase();
  const baseSymbol = cleanSymbol.replace(/\.(NS|BO)$/, '');
  const isIndian = cleanSymbol.endsWith('.NS') || cleanSymbol.endsWith('.BO');

  const apiKey = process.env.FINNHUB_API_KEY;

  const today = new Date().toISOString().split('T')[0];
  const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  try {
    // 1. If server has Finnhub token, query Finnhub Earnings Calendar
    if (apiKey) {
      // Finnhub covers US directly and select international
      const targetSymbol = isIndian ? cleanSymbol : baseSymbol;
      const finnhubUrl = `https://finnhub.io/api/v1/calendar/earnings?from=${today}&to=${nextYear}&symbol=${encodeURIComponent(targetSymbol)}&token=${apiKey}`;
      const response = await fetch(finnhubUrl);
      if (response.ok) {
        const data = await response.json();
        const earnings = data.earningsCalendar || [];
        if (earnings.length > 0) {
          // Sort ascending to get earliest upcoming date
          earnings.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
          const upcoming = earnings.find((e: any) => e.date >= today);
          if (upcoming && upcoming.date) {
            return res.status(200).json({
              symbol: cleanSymbol,
              nextReportDate: upcoming.date,
              source: 'finnhub',
              tier: 'managed'
            });
          }
        }
      }
    }

    // 2. Fallback: Return unannounced status so client can prompt or use projection
    return res.status(200).json({
      symbol: cleanSymbol,
      nextReportDate: null,
      source: 'unannounced',
      tier: 'managed'
    });
  } catch (error: any) {
    console.error('Error fetching calendar in serverless route:', error);
    return res.status(200).json({
      symbol: cleanSymbol,
      nextReportDate: null,
      error: error.message || 'Failed to fetch calendar date',
      tier: 'managed'
    });
  }
}
