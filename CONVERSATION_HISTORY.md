# Stock Connoisseur - Project & Conversation History

This document preserves the creation history, architectural foundations, session logs, and milestones for **Stock Connoisseur**.

---

## 1. Project Purpose & Vision

**Stock Connoisseur** is a privacy-first, zero-cost, local-first Progressive Web Application (PWA) built to empower investors with:
1. **Stock Picking Intimator Engine**: Evaluates stocks across US (NASDAQ/NYSE in USD) and Indian (NSE/BSE in INR) markets using a composite 0–100 scoring model:
   - **Fundamentals (60%)**: P/E Ratio, EPS Growth, Debt-to-Equity.
   - **Technicals (40%)**: Distance from 200-day Simple Moving Average (SMA 200), Relative Strength Index (RSI).
2. **Interactive Reporting Calendar**:
   - Keeps track of corporate reporting events (Quarterly Earnings and Annual Reports).
   - Monthly grid with visual status dots for companies reporting on each day.
   - Per-stock personal note-taking to record thesis, entry, and exit plans.
3. **Local-First & Offline Architecture**:
   - Zero cloud database dependency; runs entirely inside the client browser.
   - Client persistence using a hybrid IndexedDB (`JsStorageDb`) strategy.
   - Real-time market snapshots fetched via Yahoo Finance API through a resilient CORS proxy (`allorigins.win`).
4. **Current In-Progress Initiative**:
   - **App Data Portability**: Complete JSON Export / Import functionality to ensure wishlists, notes, and historical snapshots can be safely backed up and transferred across devices.

---

## 2. Chronological Session History

### Session 1: Specification & Brainstorming
- **Date**: May 23, 2026 (05:49 UTC / 11:19 IST)
- **Session File**: `history/chats/session-2026-05-23T05-45-746873b5.jsonl`
- **Session ID**: `746873b5-0332-4263-837f-02e895a2487d`
- **Initial User Prompt**:
  > *"i want to create a stock connoisseur application which serves as a stock picking intimator based on performance of the stock ( company ). we need to have a calendar view, so that we should be updated and notified on each stock companies report ( quarlerly/annual ). we should have a wishlist for us and indian stocks. basic free api only one or two update for a day is enought for price movement"*
- **Key Decisions**:
  - Selected stack: React + Vite + TypeScript PWA with local database persistence.
  - Formulated scoring algorithm (60% Fundamentals / 40% Technicals).
  - Drafted architecture and UI specifications in [docs/superpowers/specs/2026-05-23-stock-connoisseur-design.md](docs/superpowers/specs/2026-05-23-stock-connoisseur-design.md).
  - Outlined step-by-step TDD implementation plan in [docs/superpowers/plans/2026-05-23-stock-connoisseur-mvp.md](docs/superpowers/plans/2026-05-23-stock-connoisseur-mvp.md).

---

### Session 2: Implementation & MVP Delivery
- **Date**: May 24, 2026 (10:48 UTC / 16:18 IST)
- **Session File**: `history/chats/session-2026-05-24T10-48-2926d15c.jsonl`
- **Session ID**: `2926d15c`
- **Total Commits**: 22 commits (`4f8f51c` through `5531509`)
- **Key Milestones & Iterations**:
  1. **Scaffolding & DB Worker**: Initial Vite + PWA setup; setup SQLite WASM worker.
  2. **API & Scoring**: Yahoo Finance integration and Intimator scoring logic.
  3. **UI & Wishlist**: Market tabs (US / IN), wishlist cards, snapshot sync engine.
  4. **Indian Market Support**: Automatically appended `.NS` suffix to Indian tickers for seamless Yahoo Finance lookups while cleanly masking it in the UI.
  5. **Custom Edit Modal**: Replaced browser prompt dialogues with a custom responsive modal to edit symbol and company name.
  6. **Interactive Calendar**: Implemented month navigation, reporting dots, and stock investment notes.
  7. **Persistence Overhaul**: Discovered browser OPFS instability with SQLite WASM on reload; refactored storage to a resilient IndexedDB / LocalStorage backing model (`JsStorageDb`).
  8. **Vercel Production Deployment**: Deployed to Vercel and fixed Yahoo Finance 403 Forbidden errors by routing API calls through the `allorigins.win` proxy.

---

### Session 3: Data Portability (Pending Execution)
- **Date**: May 26, 2026 (05:09 UTC / 10:39 IST)
- **Session File**: `history/chats/session-2026-05-26T05-08-c28a19dc.jsonl`
- **Session ID**: `c28a19dc`
- **User Request**:
  > *"i want an complete app data import/export feature so that the app data can be portable and more reliable"*
- **Status**: Brainstormed and queued for implementation in the active development branch.

---

### Session 4: Permissions Hardening & Dual-Tier Earnings Calendar
- **Date**: December 01, 2026
- **Key Milestones & Iterations**:
  1. **Notification Permission Hardening**: Removed top-level `Notification.requestPermission()` from `src/main.tsx` that violated browser transient user activation rules; integrated an explicit `🔔 Notifications` button in header.
  2. **Freemium & Resource-Optimized Architecture**:
     - Managed Serverless Route (`api/calendar.ts`) to serve default/new users via Vercel edge.
     - BYOK (Bring Your Own Key) tier stored securely in local IndexedDB (`AppSettings`), enabling free users to query Finnhub directly without server burden.
  3. **Auto-Fetch & Projection**:
     - Automated calendar discovery upon adding a stock and inside `EditModal`.
     - Added `🔄 Sync Date` and `+90d Project` quarterly estimation buttons.
  4. **Settings Modal**: Created `SettingsModal.tsx` for tier status inspection and personal API key management.

---

### Session 5: Clickable Score & Multi-Horizon Intimator Engine
- **Date**: December 01, 2026
- **Key Milestones & Iterations**:
  1. **Clickable Score UI**: Enhanced `StockCard.tsx` with interactive score badge, hover micro-interactions, and modal opener.
  2. **Multi-Horizon Strategy Engine (`intimator.ts`)**:
     - **Daily (Intraday)**: Heavy technical momentum lens (RSI 14, MACD crossover, SMA 50).
     - **Weekly (Swing)**: Balanced trend and technical entry model.
     - **Quarterly (Buffett-style Fundamental)**: Value-focused lens prioritizing Debt-to-Equity (< 1.0), Industry P/E discount, positive EPS quality, and analyst ratings.
  3. **Interactive Score Breakdown Modal (`ScoreBreakdownModal.tsx`)**:
     - Strategy dropdown selector (`Daily`, `Weekly`, `Quarterly`).
     - Real-time score recalculation and rating status badge (Strong Buy, Accumulate, Hold, Underperform).
     - Individual metric cards with category pills, observed metrics, points earned, and plain-English rationale.
     - Metric customization toggles with 1-click "Save As Default Strategy" persistence in IndexedDB.

---

### Session 6: Settings Screen UI/UX Modernization
- **Date**: December 01, 2026
- **Key Milestones & Iterations**:
  1. **Interactive Tier Comparison**: Built visual routing cards for Managed Cloud Route vs. BYOK (Finnhub API) with radio activation.
  2. **Real-Time Key Testing**: Implemented a "⚡ Test Key" tool verifying tokens against live Finnhub endpoints with clear feedback banners.
  3. **Security Masking**: Added password masking and reveal toggles (`👁️`/`🔒`) for sensitive API credentials.
  4. **Diagnostic Dashboard**: Added local storage diagnostics telemetry tracking stock count, event count, and notification permission state.

---

## 3. Repository & Deployment Details

- **Local Working Copy**: `~/Projects/suites/Stock-Connoisseur`
- **Remote Git Repository**: `https://github.com/charles-prof/Stock-Connoisseur.git` (branch `master`)
- **Production URL**: `https://stock-connoisseur.vercel.app`
- **Vercel Config**: `vercel.json`
- **Archived Raw Chat Sessions**: `history/chats/`
