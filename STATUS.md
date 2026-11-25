# STATUS

## What was built

A local-first MCP (Model Context Protocol) server for small-business bookkeeping, written in Node.js (ESM). It exposes 7 tools over stdio that AI assistants can call to:

1. **add_income** — Record income (amount, date, category, description)
2. **add_expense** — Record expenses (amount, date, category, description)
3. **list_income** — List income with optional category/date filters
4. **list_expenses** — List expenses with optional category/date filters
5. **add_category** — Create new income or expense categories
6. **list_categories** — List all categories
7. **get_tax_summary** — Tax-ready summary: income and expenses grouped by category for a date range, with totals and net profit

Data is stored in a local JSON file (`data/bookkeeping.json`). No API keys, no cloud, no external services. The server is configurable via `BOOKKEEPING_DATA_DIR` environment variable.

Project structure:
- `server.js` — MCP server entry point, stdio transport
- `tools.js` — Tool definitions (schemas) and handler functions
- `storage.js` — JSON file storage layer (read/write with atomic tmp-file writes)
- `test/storage.test.js` — Storage unit tests (3 tests)
- `test/tools.test.js` — End-to-end tool schema and handler tests (8 tests)
- `package.json` — ESM package with @modelcontextprotocol/sdk dependency
- `LICENSE` — MIT License with exact copyright: "Copyright (c) 2026 Asdale Dynamics, LLC"
- `README.md` — Beginner-friendly docs crediting Asdale Dynamics, LLC
- `.gitignore` — Excludes node_modules, data/, test temp dirs

## How to run it

```bash
# Install dependencies
npm install

# Run the MCP server (speaks MCP over stdio)
npm start
```

Configure an MCP client to connect to this server. Example for an MCP client config:

```json
{
  "mcpServers": {
    "bookkeeping": {
      "command": "node",
      "args": ["/absolute/path/to/bookkeeping-mcp-server/server.js"]
    }
  }
}
```

Or with a custom data directory:

```bash
BOOKKEEPING_DATA_DIR=/path/to/data npm start
```

## Verification results

- **All 11 tests pass** (storage round-trip, nextId, default categories, tool schema validation, add/list income, add/list expenses, date-range filtering, add/list categories, duplicate category rejection, tax summary with data, tax summary empty)
- **Server initializes correctly** over stdio: responds to `initialize` and `tools/list` MCP requests
- **Tools respond correctly** to valid inputs and return structured JSON
- **Error handling** works: unknown tools return proper error, duplicate category rejected
- **No lint/typecheck commands** configured (project uses only Node built-in test runner and MCP SDK; no TypeScript or ESLint setup)

## Known gaps

1. **No update/delete tools** — Only create (add) and read (list) operations exist. Updating or deleting existing income/expense/category entries is not supported.
2. **No category validation on add_income/add_expense** — The server accepts any category string; it does not enforce that the category exists in the categories list. (This is by design for flexibility, but could be added.)
3. **No amount validation** — Negative amounts or zero are accepted; no minimum/maximum enforcement.
4. **No persistent server mode** — Server runs once per stdio session. For long-running use with an MCP client that manages lifecycle, this works; for ad-hoc use, the server exits when stdin closes.
5. **No backup/export tooling** — JSON file can be copied manually; no built-in export/import commands.
6. **No date parsing leniency** — Only ISO 8601 dates (YYYY-MM-DD) are accepted; no natural language or alternative formats.
7. **Concurrency** — The atomic write uses a temp file but there is no file locking; concurrent writes from multiple processes could race.
8. **No authentication/authorization** — Local-first design means anyone with file access can read/modify data. No user separation.
9. **No CI/CD** — No GitHub Actions or other CI configured (per requirements).
10. **No TypeScript** — Written in plain JavaScript (ESM); no static type checking.

These gaps are intentional for a minimal, beginner-friendly MVP. The server is functional, tested, and ready for local use with MCP clients.

---

Built for Asdale Dynamics, LLC (Indiana, formed October 2026) — beginner-friendly AI education and practical tools.