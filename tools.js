import { readStore, writeStore, nextId, nowIso } from "./storage.js";

const amountSchema = {
  type: "number",
  description: "Monetary amount. Positive number.",
};

const dateSchema = {
  type: "string",
  description: "Date in ISO 8601 format (YYYY-MM-DD). Defaults to today.",
};

const categorySchema = {
  type: "string",
  description: "Category name (must match an existing category).",
};

const descriptionSchema = {
  type: "string",
  description: "Description of the transaction.",
};

const optionalLimitSchema = {
  type: "number",
  description: "Maximum number of entries to return.",
  minimum: 1,
};

export const incomeTool = {
  name: "add_income",
  description: "Record an income transaction.",
  inputSchema: {
    type: "object",
    properties: {
      amount: amountSchema,
      date: dateSchema,
      category: categorySchema,
      description: descriptionSchema,
    },
    required: ["amount", "category"],
    additionalProperties: false,
  },
};

export const expenseTool = {
  name: "add_expense",
  description: "Record an expense transaction.",
  inputSchema: {
    type: "object",
    properties: {
      amount: amountSchema,
      date: dateSchema,
      category: categorySchema,
      description: descriptionSchema,
    },
    required: ["amount", "category"],
    additionalProperties: false,
  },
};

export function listTool(name, description) {
  return {
    name,
    description,
    inputSchema: {
      type: "object",
      properties: {
        category: categorySchema,
        from: dateSchema,
        to: dateSchema,
        limit: optionalLimitSchema,
      },
      additionalProperties: false,
    },
  };
}

export const categoryTool = {
  name: "add_category",
  description: "Add a new bookkeeping category.",
  inputSchema: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description: "Category name.",
      },
      type: {
        type: "string",
        enum: ["income", "expense"],
        description: "Whether the category is for income or expenses.",
      },
    },
    required: ["name", "type"],
    additionalProperties: false,
  },
};

export const taxSummaryTool = {
  name: "get_tax_summary",
  description: "Produce a tax-ready income/expense summary grouped by category for a date range.",
  inputSchema: {
    type: "object",
    properties: {
      from: dateSchema,
      to: dateSchema,
    },
    additionalProperties: false,
  },
};

export const toolDefinitions = [
  incomeTool,
  expenseTool,
  listTool("list_income", "List income transactions, with optional category/date filters."),
  listTool("list_expenses", "List expense transactions, with optional category/date filters."),
  categoryTool,
  {
    name: "list_categories",
    description: "List all bookkeeping categories.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  taxSummaryTool,
];

const toolNames = new Set(toolDefinitions.map((t) => t.name));

export function isKnownTool(name) {
  return toolNames.has(name);
}

function parseDate(value) {
  if (!value) return undefined;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${value}`);
  return d;
}

function inRange(date, from, to) {
  const d = new Date(date);
  if (from && d < from) return false;
  if (to && d > to) return false;
  return true;
}

function formatEntry(kind, entry) {
  return {
    id: entry.id,
    amount: Number(entry.amount),
    date: entry.date,
    category: entry.category,
    description: entry.description || "",
    created_at: entry.created_at,
    type: kind,
  };
}

export const handlers = {
  add_income: async (args) => {
    const store = await readStore();
    const date = args.date || nowIso().slice(0, 10);
    const id = nextId(store, "income");
    const entry = {
      id,
      amount: Number(args.amount),
      date,
      category: args.category,
      description: args.description || "",
      created_at: nowIso(),
    };
    store.income.push(entry);
    await writeStore(store);
    return {
      ok: true,
      id,
      entry: formatEntry("income", entry),
    };
  },
  add_expense: async (args) => {
    const store = await readStore();
    const date = args.date || nowIso().slice(0, 10);
    const id = nextId(store, "expenses");
    const entry = {
      id,
      amount: Number(args.amount),
      date,
      category: args.category,
      description: args.description || "",
      created_at: nowIso(),
    };
    store.expenses.push(entry);
    await writeStore(store);
    return {
      ok: true,
      id,
      entry: formatEntry("expense", entry),
    };
  },
  list_income: async (args) => handleList("income", args),
  list_expenses: async (args) => handleList("expenses", args),
  add_category: async (args) => {
    const store = await readStore();
    const exists = store.categories.some(
      (c) => c.name.toLowerCase() === args.name.toLowerCase()
    );
    if (exists) {
      return { ok: false, error: `Category "${args.name}" already exists.` };
    }
    const id = nextId(store, "categories");
    const category = {
      id,
      name: args.name,
      type: args.type,
      created_at: nowIso(),
    };
    store.categories.push(category);
    await writeStore(store);
    return { ok: true, category };
  },
  list_categories: async () => {
    const store = await readStore();
    return {
      ok: true,
      count: store.categories.length,
      categories: store.categories,
    };
  },
  get_tax_summary: async (args) => {
    const store = await readStore();
    const from = parseDate(args.from);
    const to = parseDate(args.to);

    const incomeByCategory = {};
    let incomeTotal = 0;
    for (const entry of store.income) {
      if (!inRange(entry.date, from, to)) continue;
      incomeByCategory[entry.category] =
        (incomeByCategory[entry.category] || 0) + Number(entry.amount);
      incomeTotal += Number(entry.amount);
    }

    const expenseByCategory = {};
    let expenseTotal = 0;
    for (const entry of store.expenses) {
      if (!inRange(entry.date, from, to)) continue;
      expenseByCategory[entry.category] =
        (expenseByCategory[entry.category] || 0) + Number(entry.amount);
      expenseTotal += Number(entry.amount);
    }

    const allCategories = new Set([
      ...Object.keys(incomeByCategory),
      ...Object.keys(expenseByCategory),
    ]);

    const rows = [];
    for (const cat of allCategories) {
      const income = incomeByCategory[cat] || 0;
      const expense = expenseByCategory[cat] || 0;
      rows.push({ category: cat, income, expense, net: income - expense });
    }
    rows.sort((a, b) => b.net - a.net);

    return {
      ok: true,
      from: args.from || null,
      to: args.to || null,
      income_total: incomeTotal,
      expense_total: expenseTotal,
      net_profit: incomeTotal - expenseTotal,
      by_category: rows,
    };
  },
};

async function handleList(kind, args) {
  const store = await readStore();
  const entries = kind === "income" ? store.income : store.expenses;
  const from = parseDate(args.from);
  const to = parseDate(args.to);
  let result = entries.filter((e) => {
    if (args.category && e.category !== args.category) return false;
    return inRange(e.date, from, to);
  });
  result = result.slice().sort((a, b) => new Date(b.date) - new Date(a.date));
  if (args.limit && Number.isFinite(Number(args.limit))) {
    result = result.slice(0, Number(args.limit));
  }
  return {
    ok: true,
    count: result.length,
    entries: result.map((e) => formatEntry(kind, e)),
  };
}
