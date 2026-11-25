# Bookkeeping MCP Server

A local-first MCP (Model Context Protocol) server for small-business bookkeeping. Track income, expenses, categories, and produce tax-ready summaries — all queryable by AI assistants over stdio. Your data lives in a local JSON file on your machine. No API keys, no accounts, no cloud.

Built and maintained by **Asdale Dynamics, LLC** (Indiana, formed October 2026) — beginner-friendly AI education, books, and practical tools you can use or sell. Learn more at dylanasdale.github.io and in _The Massive AI Manual_.

## What this is for

If you run a small business, publish books, resell on eBay/Amazon, or just want a dead-simple way to keep your money organized, this server lets an AI assistant read and write your bookkeeping records through a standard MCP interface. It's designed to be approachable: plain English, no jargon where we can avoid it, and fully local so your financial data never leaves your computer.

## Tools

The server exposes these tools over stdio:

### Adding transactions
| Tool | What it does |
|------|--------------|
| `add_income` | Record an income transaction (amount, date, category, description). |
| `add_expense` | Record an expense transaction (amount, date, category, description). |

### Updating & deleting transactions
| Tool | What it does |
|------|--------------|
| `update_income` | Change amount, date, category, or description of an existing income entry. |
| `delete_income` | Remove an income entry by ID. |
| `update_expense` | Change amount, date, category, or description of an existing expense entry. |
| `delete_expense` | Remove an expense entry by ID. |

### Listing & filtering
| Tool | What it does |
|------|--------------|
| `list_income` | List income transactions, with optional category and date-range filters. |
| `list_expenses` | List expense transactions, with optional category and date-range filters. |

### Categories
| Tool | What it does |
|------|--------------|
| `add_category` | Add a new income or expense category. |
| `update_category` | Rename a category or change its type (income/expense). |
| `delete_category` | Remove a category (only if not used by any transactions). |
| `list_categories` | List all bookkeeping categories. |

### Reports & backup
| Tool | What it does |
|------|--------------|
| `get_tax_summary` | Tax-ready summary: income and expenses grouped by category for a date range, with totals and net profit. |
| `export_data` | Export all bookkeeping data as JSON for backup or migration. |

Every tool returns JSON, so AI assistants can read and act on your records directly.

## Quick start

### 1. Install

```bash
npm install
```

### 2. Run the server

```bash
npm start
```

The server speaks MCP over stdio. Connect it to any MCP-compatible AI assistant or MCP client (for example, an MCP Inspector or an MCP-enabled editor).

### 3. Configure an MCP client

Add this server to your MCP client config. Example (paths depend on your client):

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

### 4. Data location

Your bookkeeping data is stored in `data/bookkeeping.json` (relative to where you run the server). You can move it elsewhere with the `BOOKKEEPING_DATA_DIR` environment variable:

```bash
BOOKKEEPING_DATA_DIR=/some/other/folder npm start
```

## Date formats

The server accepts flexible date formats:
- **ISO 8601**: `2026-03-15` (recommended)
- **Relative**: `today`, `yesterday`, `+7d` (7 days from now), `-1w` (1 week ago), `+1m` (1 month from now), `-1y` (1 year ago)
- If omitted, defaults to `today`

## Example session

With an MCP client connected, you can ask your assistant things like:

### Recording money
- "Add $1,200 of income from book sales on 2026-03-01, category Sales."
- "Record a $250 expense for office supplies yesterday, category Supplies."
- "I spent $50 on marketing last week, category Marketing."

### Fixing mistakes
- "Update income entry 3: change amount to 1500."
- "Delete expense entry 7 — that was a duplicate."

### Organizing categories
- "Add a new category called 'Royalties' for income."
- "Rename category 'Sales' to 'Book Sales'."
- "Delete the 'Old Category' (only works if nothing uses it)."

### Reviewing & reporting
- "What's my tax summary for March 2026?"
- "List my expenses in the Supplies category from last month."
- "Show me all income from the last 30 days."
- "Export all my data so I can back it up."

The assistant calls the tools for you and reads back the results.

## Tests

```bash
npm test
```

Tests cover:
- Tool schemas (names, descriptions, input schemas, required fields)
- End-to-end storage behavior: adding, updating, deleting income/expenses
- Listing and filtering by date and category
- Category management (add, update, delete, list)
- Tax summary computation
- Data export
- Validation (positive amounts, category existence, date parsing)

They run against a temporary data folder so your real data is never touched.

## Local-first, no keys

- Data is stored in a local JSON file — nothing is sent anywhere.
- No API keys, no sign-up, no external services required.
- No secrets or personal data are ever stored in this project.

## About

**Asdale Dynamics, LLC** is Dylan Asdale's Indiana LLC (formed October 2026), focused on beginner-friendly AI education, books and guides, and practical open-source tools. Dylan is a registered nurse turned AI author; his book _The Massive AI Manual_ and hub site dylanasdale.github.io explain AI "like a friend would": plain English, step by step, never condescending.

This project is published under the MIT License. See [LICENSE](./LICENSE).

Copyright (c) 2026 Asdale Dynamics, LLC