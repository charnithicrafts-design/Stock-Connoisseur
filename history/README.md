# Stock Connoisseur - Session History & Conversation Archive

This directory stores the preserved session records, chat logs, and architectural roadmaps for **Stock Connoisseur**.

## Available Archives

- **[CONVERSATION_HISTORY.md](../CONVERSATION_HISTORY.md)**: Master project history document with full overview of architecture, purpose, decisions, and development sessions.
- **[Design Document](../docs/superpowers/specs/2026-05-23-stock-connoisseur-design.md)**: Core functional and technical specification.
- **[Implementation Plan](../docs/superpowers/plans/2026-05-23-stock-connoisseur-mvp.md)**: 9-task development plan with TDD execution steps.
- **[TODO.md](../TODO.md)**: Progress tracking checklist.

### Raw Chat Transcripts (`history/chats/`)

| Date | File | Session ID | Topic / Focus |
|---|---|---|---|
| May 23, 2026 | `session-2026-05-23T05-45-746873b5.jsonl` | `746873b5` | Initial prompt, brainstorming, scoring formula, specs |
| May 24, 2026 | `session-2026-05-24T10-48-2926d15c.jsonl` | `2926d15c` | Complete implementation (22 commits), calendar, OPFS -> IndexedDB fix, Vercel CORS proxy |
| May 26, 2026 | `session-2026-05-26T05-08-c28a19dc.jsonl` | `c28a19dc` | User request for full JSON app data Import/Export portability |

---

## Bootstrapping a Context-Aware Antigravity CLI Session

When launching `agy` inside `Stock-Connoisseur`, use the following bootstrap prompt to acknowledge and resume full context:

```text
This conversation is imported from our original Stock Connoisseur development sessions (CONVERSATION_HISTORY.md / session-2026-05-24T10-48-2926d15c). All 22 git commits, React PWA, IndexedDB storage, Intimator scoring engine, reporting calendar, and Vercel configs are intact. Our last request in that session was: 'i want an complete app data import/export feature so that the app data can be portable and more reliable'. Acknowledge that the project context is restored and ready to continue.
```
