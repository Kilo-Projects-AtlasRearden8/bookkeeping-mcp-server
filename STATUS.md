# STATUS

## What was built

A local-first MCP (Model Context Protocol) server for small-business bookkeeping, written in Node.js (ESM). It exposes **13 tools** over stdio that AI assistants can call to:

### Transaction management
1. **add_income** — Record income (amount, date, category, description)
2. **add_expense** — Record expenses (amount, date, category, description)
3. **update_income** — Modify amount, date, category, or description of existing income
4. **delete_income** — Remove an income entry by ID
5. **update_expense** — Modify amount, date, category, or description of existing expense
6. **delete_expense** — Remove an expense entry by ID

### Listing & filtering
7. **list_income** — List income with optional category/date filters
8. **list_expenses** — List expenses with optional category/date filters

### Category management
9. **add_category** — Create new income or expense categories
10. **update_category** — Rename a category or change its type (income/expense)
11. **delete_category** — Remove a category (only if not used by transactions)
12. **list_categories** — List all categories

### Reports & backup
13. **get_tax_summary** — Tax-ready summary: income/expenses by category for a date range, with totals and net profit
14. **export_data** — Export all bookkeeping data as JSON for backup or migration

Data is stored in a local JSON file (`data/bookkeeping.json`). No API keys, no cloud, no external services. The server is configurable via `BOOKKEEPING_DATA_DIR` environment variable.

**Validation & UX improvements:**
- Positive amount enforcement (rejects zero/negative)
- Category existence validation with helpful error messages
- Flexible date parsing: ISO 8601 (`2026-03-15`), relative (`today`, `yesterday`, `-7d`, `+1w`, `-1m`, `+1y`)
- Atomic file writes with temp-file pattern
- Updated timestamps on modifications

Project structure:
- `server.js` — MCP server entry point, stdio transport
- `tools.js` — Tool definitions (schemas) and handler functions
- `storage.js` — JSON file storage layer (read/write with atomic tmp-file writes)
- `test/storage.test.js` — Storage unit tests (3 tests)
- `test/tools.test.js` — End-to-end tool schema and handler tests (24 tests)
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

- **All 27 tests pass** (storage round-trip, nextId, default categories, tool schema validation for all 13 tools, add/update/delete income, add/update/delete expenses, date-range filtering with relative dates, add/update/delete categories, duplicate rejection, tax summary computation, data export, validation for amounts and categories)
- **Server initializes correctly** over stdio: responds to `initialize` and `tools/list` MCP requests
- **All 13 tools respond correctly** to valid inputs and return structured JSON
- **Error handling** works: validation errors return `{ok: false, error: "..."}`, unknown tools return proper error, duplicate category/name rejected
- **MCP protocol compliance** verified with stdio transport
- **No lint/typecheck commands** configured (project uses only Node built-in test runner and MCP SDK; no TypeScript or ESLint setup)

## Known gaps (reduced from 10 to 6)

1. **No persistent server mode** — Server runs once per stdio session. For long-running use with an MCP client that manages lifecycle, this works; for ad-hoc use, the server exits when stdin closes.
2. **Concurrency** — The atomic write uses a temp file but there is no file locking; concurrent writes from multiple processes could race.
3. **No authentication/authorization** — Local-first design means anyone with file access can read/modify data. No user separation.
4. **No CI/CD** — No GitHub Actions or other CI configured (per requirements).
5. **No TypeScript** — Written in plain JavaScript (ESM); no static type checking.
6. **No import tool** — Export exists but no corresponding import/restore tool.

**Gaps addressed since initial version:**
- ✅ Added update/delete tools for income, expenses, categories
- ✅ Added category validation with helpful errors
- ✅ Added positive amount validation
- ✅ Added flexible date parsing (relative dates, natural language)
- ✅ Added export_data tool for backup/migration

The server is functional, well-tested, and ready for local use with MCP clients.

---

Built for Asdale Dynamics, LLC (Indiana, formed October 2026) — beginner-friendly AI education and practical tools.