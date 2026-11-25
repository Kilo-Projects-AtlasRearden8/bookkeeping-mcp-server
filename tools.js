import { readStore, writeStore, nextId, nowIso } from "./storage.js";

const amountSchema = {
  type: "number",
  description: "Monetary amount. Must be positive.",
  minimum: 0.01,
};

const dateSchema = {
  type: "string",
  description: "Date in ISO 8601 format (YYYY-MM-DD) or relative like 'today', 'yesterday', '-7d'. Defaults to today.",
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

const idSchema = {
  type: "string",
  description: "Entry ID to update or delete.",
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

export const updateIncomeTool = {
  name: "update_income",
  description: "Update an existing income transaction.",
  inputSchema: {
    type: "object",
    properties: {
      id: idSchema,
      amount: amountSchema,
      date: dateSchema,
      category: categorySchema,
      description: descriptionSchema,
    },
    required: ["id"],
    additionalProperties: false,
  },
};

export const deleteIncomeTool = {
  name: "delete_income",
  description: "Delete an income transaction.",
  inputSchema: {
    type: "object",
    properties: {
      id: idSchema,
    },
    required: ["id"],
    additionalProperties: false,
  },
};

export const updateExpenseTool = {
  name: "update_expense",
  description: "Update an existing expense transaction.",
  inputSchema: {
    type: "object",
    properties: {
      id: idSchema,
      amount: amountSchema,
      date: dateSchema,
      category: categorySchema,
      description: descriptionSchema,
    },
    required: ["id"],
    additionalProperties: false,
  },
};

export const deleteExpenseTool = {
  name: "delete_expense",
  description: "Delete an expense transaction.",
  inputSchema: {
    type: "object",
    properties: {
      id: idSchema,
    },
    required: ["id"],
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

export const updateCategoryTool = {
  name: "update_category",
  description: "Update an existing category name or type.",
  inputSchema: {
    type: "object",
    properties: {
      id: idSchema,
      name: {
        type: "string",
        description: "New category name.",
      },
      type: {
        type: "string",
        enum: ["income", "expense"],
        description: "New category type (income or expense).",
      },
    },
    required: ["id"],
    additionalProperties: false,
  },
};

export const deleteCategoryTool = {
  name: "delete_category",
  description: "Delete a category (only if not used by any transactions).",
  inputSchema: {
    type: "object",
    properties: {
      id: idSchema,
    },
    required: ["id"],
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

export const exportTool = {
  name: "export_data",
  description: "Export all bookkeeping data as JSON for backup or migration.",
  inputSchema: {
    type: "object",
    properties: {},
    additionalProperties: false,
  },
};

export const toolDefinitions = [
  incomeTool,
  expenseTool,
  updateIncomeTool,
  deleteIncomeTool,
  listTool("list_income", "List income transactions, with optional category/date filters."),
  listTool("list_expenses", "List expense transactions, with optional category/date filters."),
  updateExpenseTool,
  deleteExpenseTool,
  categoryTool,
  updateCategoryTool,
  deleteCategoryTool,
  {
    name: "list_categories",
    description: "List all bookkeeping categories.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  taxSummaryTool,
  exportTool,
];

const toolNames = new Set(toolDefinitions.map((t) => t.name));

export function isKnownTool(name) {
  return toolNames.has(name);
}

function parseFlexibleDate(value) {
  if (!value) return undefined;
  const lower = value.toLowerCase().trim();
  const now = new Date();
  if (lower === "today") return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (lower === "yesterday") {
    const d = new Date(now);
    d.setDate(d.getDate() - 1);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  const relMatch = lower.match(/^([+-])(\d+)([dwmy])$/);
  if (relMatch) {
    const sign = relMatch[1] === "+" ? 1 : -1;
    const num = parseInt(relMatch[2], 10);
    const unit = relMatch[3];
    const d = new Date(now);
    if (unit === "d") d.setDate(d.getDate() + sign * num);
    else if (unit === "w") d.setDate(d.getDate() + sign * num * 7);
    else if (unit === "m") d.setMonth(d.getMonth() + sign * num);
    else if (unit === "y") d.setFullYear(d.getFullYear() + sign * num);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${value}`);
  return d;
}

function parseDate(value) {
  if (!value) return undefined;
  const d = parseFlexibleDate(value);
  return d.toISOString().slice(0, 10);
}

function inRange(date, from, to) {
  if (from && date < from) return false;
  if (to && date > to) return false;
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
    updated_at: entry.updated_at || null,
    type: kind,
  };
}

function validateAmount(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) {
    return { ok: false, error: "Amount must be a positive number" };
  }
  return { ok: true, value: n };
}

function validateCategoryExists(store, category, type) {
  const cat = store.categories.find(
    (c) => c.name.toLowerCase() === category.toLowerCase()
  );
  if (!cat) {
    return {
      ok: false,
      error: `Category "${category}" not found. Use list_categories to see available categories.`,
    };
  }
  if (type && cat.type !== type) {
    return {
      ok: false,
      error: `Category "${category}" is for ${cat.type}, not ${type}.`,
    };
  }
  return { ok: true, value: cat };
}

export const handlers = {
  add_income: async (args) => {
    const store = await readStore();
    const amountResult = validateAmount(args.amount);
    if (!amountResult.ok) return amountResult;
    const catResult = validateCategoryExists(store, args.category, "income");
    if (!catResult.ok) return catResult;
    const date = args.date ? parseFlexibleDate(args.date).toISOString().slice(0, 10) : nowIso().slice(0, 10);
    const id = nextId(store, "income");
    const entry = {
      id,
      amount: amountResult.value,
      date,
      category: args.category,
      description: args.description || "",
      created_at: nowIso(),
    };
    store.income.push(entry);
    await writeStore(store);
    return { ok: true, id, entry: formatEntry("income", entry) };
  },

  add_expense: async (args) => {
    const store = await readStore();
    const amountResult = validateAmount(args.amount);
    if (!amountResult.ok) return amountResult;
    const catResult = validateCategoryExists(store, args.category, "expense");
    if (!catResult.ok) return catResult;
    const date = args.date ? parseFlexibleDate(args.date).toISOString().slice(0, 10) : nowIso().slice(0, 10);
    const id = nextId(store, "expenses");
    const entry = {
      id,
      amount: amountResult.value,
      date,
      category: args.category,
      description: args.description || "",
      created_at: nowIso(),
    };
    store.expenses.push(entry);
    await writeStore(store);
    return { ok: true, id, entry: formatEntry("expense", entry) };
  },

  update_income: async (args) => {
    const store = await readStore();
    const idx = store.income.findIndex((e) => e.id === args.id);
    if (idx === -1) return { ok: false, error: `Income entry ${args.id} not found` };
    if (args.amount !== undefined) {
      const amountResult = validateAmount(args.amount);
      if (!amountResult.ok) return amountResult;
      store.income[idx].amount = amountResult.value;
    }
    if (args.date !== undefined) {
      store.income[idx].date = parseFlexibleDate(args.date).toISOString().slice(0, 10);
    }
    if (args.category !== undefined) {
      const catResult = validateCategoryExists(store, args.category, "income");
      if (!catResult.ok) return catResult;
      store.income[idx].category = args.category;
    }
    if (args.description !== undefined) {
      store.income[idx].description = args.description || "";
    }
    store.income[idx].updated_at = nowIso();
    await writeStore(store);
    return { ok: true, entry: formatEntry("income", store.income[idx]) };
  },

  delete_income: async (args) => {
    const store = await readStore();
    const idx = store.income.findIndex((e) => e.id === args.id);
    if (idx === -1) return { ok: false, error: `Income entry ${args.id} not found` };
    store.income.splice(idx, 1);
    await writeStore(store);
    return { ok: true, deleted_id: args.id };
  },

  list_income: async (args) => handleList("income", args),
  list_expenses: async (args) => handleList("expenses", args),

  update_expense: async (args) => {
    const store = await readStore();
    const idx = store.expenses.findIndex((e) => e.id === args.id);
    if (idx === -1) return { ok: false, error: `Expense entry ${args.id} not found` };
    if (args.amount !== undefined) {
      const amountResult = validateAmount(args.amount);
      if (!amountResult.ok) return amountResult;
      store.expenses[idx].amount = amountResult.value;
    }
    if (args.date !== undefined) {
      store.expenses[idx].date = parseFlexibleDate(args.date).toISOString().slice(0, 10);
    }
    if (args.category !== undefined) {
      const catResult = validateCategoryExists(store, args.category, "expense");
      if (!catResult.ok) return catResult;
      store.expenses[idx].category = args.category;
    }
    if (args.description !== undefined) {
      store.expenses[idx].description = args.description || "";
    }
    store.expenses[idx].updated_at = nowIso();
    await writeStore(store);
    return { ok: true, entry: formatEntry("expense", store.expenses[idx]) };
  },

  delete_expense: async (args) => {
    const store = await readStore();
    const idx = store.expenses.findIndex((e) => e.id === args.id);
    if (idx === -1) return { ok: false, error: `Expense entry ${args.id} not found` };
    store.expenses.splice(idx, 1);
    await writeStore(store);
    return { ok: true, deleted_id: args.id };
  },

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

  update_category: async (args) => {
    const store = await readStore();
    const idx = store.categories.findIndex((c) => c.id === args.id);
    if (idx === -1) return { ok: false, error: `Category ${args.id} not found` };
    if (args.name !== undefined) {
      const exists = store.categories.some(
        (c, i) => i !== idx && c.name.toLowerCase() === args.name.toLowerCase()
      );
      if (exists) return { ok: false, error: `Category "${args.name}" already exists` };
      store.categories[idx].name = args.name;
    }
    if (args.type !== undefined) {
      store.categories[idx].type = args.type;
    }
    store.categories[idx].updated_at = nowIso();
    await writeStore(store);
    return { ok: true, category: store.categories[idx] };
  },

  delete_category: async (args) => {
    const store = await readStore();
    const idx = store.categories.findIndex((c) => c.id === args.id);
    if (idx === -1) return { ok: false, error: `Category ${args.id} not found` };
    const cat = store.categories[idx];
    const usedInIncome = store.income.some((e) => e.category === cat.name);
    const usedInExpenses = store.expenses.some((e) => e.category === cat.name);
    if (usedInIncome || usedInExpenses) {
      return {
        ok: false,
        error: `Category "${cat.name}" is used by existing transactions. Reassign them first.`,
      };
    }
    store.categories.splice(idx, 1);
    await writeStore(store);
    return { ok: true, deleted_id: args.id };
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

  export_data: async () => {
    const store = await readStore();
    return {
      ok: true,
      exported_at: nowIso(),
      data: {
        income: store.income,
        expenses: store.expenses,
        categories: store.categories,
        meta: store.meta,
      },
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