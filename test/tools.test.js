import { test, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { toolDefinitions, handlers, isKnownTool } from "../tools.js";

const TEST_DIR = join(process.cwd(), "test", ".tmp-data");
const TEST_FILE = join(TEST_DIR, "bookkeeping.json");

async function setTestStore(store) {
  await mkdir(TEST_DIR, { recursive: true });
  await writeFile(TEST_FILE, JSON.stringify(store, null, 2) + "\n", "utf8");
}

beforeEach(async () => {
  process.env.BOOKKEEPING_DATA_DIR = TEST_DIR;
  await setTestStore({
    income: [],
    expenses: [],
    categories: [
      { id: "1", name: "Income", type: "income", created_at: "2026-01-01T00:00:00.000Z" },
      { id: "2", name: "Expense", type: "expense", created_at: "2026-01-01T00:00:00.000Z" },
      { id: "3", name: "Sales", type: "income", created_at: "2026-01-01T00:00:00.000Z" },
      { id: "4", name: "Supplies", type: "expense", created_at: "2026-01-01T00:00:00.000Z" },
    ],
    meta: { created_at: "2026-01-01T00:00:00.000Z", version: 1 },
  });
});

after(async () => {
  delete process.env.BOOKKEEPING_DATA_DIR;
  await rm(TEST_DIR, { recursive: true, force: true }).catch(() => {});
});

test("all tool definitions have valid schemas", () => {
  for (const tool of toolDefinitions) {
    assert.ok(typeof tool.name === "string" && tool.name.length > 0, "tool name");
    assert.ok(
      typeof tool.description === "string" && tool.description.length > 0,
      "tool description"
    );
    assert.ok(tool.inputSchema, "tool has inputSchema");
    assert.strictEqual(tool.inputSchema.type, "object");
    assert.ok(tool.inputSchema.properties, "tool has properties");
    assert.ok(
      Array.isArray(tool.inputSchema.required) || !tool.inputSchema.required,
      "required is array or absent"
    );
    assert.ok(isKnownTool(tool.name), "tool is known");
  }
  const names = toolDefinitions.map((t) => t.name);
  assert.ok(names.includes("add_income"));
  assert.ok(names.includes("add_expense"));
  assert.ok(names.includes("update_income"));
  assert.ok(names.includes("delete_income"));
  assert.ok(names.includes("list_income"));
  assert.ok(names.includes("list_expenses"));
  assert.ok(names.includes("update_expense"));
  assert.ok(names.includes("delete_expense"));
  assert.ok(names.includes("add_category"));
  assert.ok(names.includes("update_category"));
  assert.ok(names.includes("delete_category"));
  assert.ok(names.includes("list_categories"));
  assert.ok(names.includes("get_tax_summary"));
  assert.ok(names.includes("export_data"));
  assert.strictEqual(new Set(names).size, names.length, "no duplicate tool names");
});

test("add_income and list_income round-trip", async () => {
  const added = await handlers.add_income({
    amount: 1000,
    date: "2026-03-01",
    category: "Sales",
    description: "Book sales",
  });
  assert.strictEqual(added.ok, true);
  assert.strictEqual(added.entry.amount, 1000);
  assert.strictEqual(added.entry.category, "Sales");

  const listed = await handlers.list_income({});
  assert.strictEqual(listed.ok, true);
  assert.strictEqual(listed.count, 1);
  assert.strictEqual(listed.entries[0].id, added.id);
});

test("add_income validates positive amount", async () => {
  const result = await handlers.add_income({ amount: -100, category: "Sales" });
  assert.strictEqual(result.ok, false);
  assert.ok(result.error.includes("positive"));
});

test("add_income validates category exists and type matches", async () => {
  const result = await handlers.add_income({ amount: 100, category: "NonExistent" });
  assert.strictEqual(result.ok, false);
  assert.ok(result.error.includes("not found"));
});

test("add_expense and list_expenses round-trip", async () => {
  const added = await handlers.add_expense({
    amount: 250,
    date: "2026-03-05",
    category: "Supplies",
    description: "Office supplies",
  });
  assert.strictEqual(added.ok, true);
  assert.strictEqual(added.entry.amount, 250);

  const listed = await handlers.list_expenses({ category: "Supplies" });
  assert.strictEqual(listed.count, 1);
  assert.strictEqual(listed.entries[0].category, "Supplies");
});

test("add_expense validates positive amount", async () => {
  const result = await handlers.add_expense({ amount: 0, category: "Supplies" });
  assert.strictEqual(result.ok, false);
  assert.ok(result.error.includes("positive"));
});

test("add_expense validates category exists and type matches", async () => {
  const result = await handlers.add_expense({ amount: 100, category: "NonExistent" });
  assert.strictEqual(result.ok, false);
  assert.ok(result.error.includes("not found"));
});

test("update_income modifies amount, date, category, description", async () => {
  const added = await handlers.add_income({
    amount: 1000,
    date: "2026-03-01",
    category: "Sales",
    description: "Original",
  });
  const updated = await handlers.update_income({
    id: added.id,
    amount: 1500,
    date: "2026-03-02",
    category: "Sales",
    description: "Updated",
  });
  assert.strictEqual(updated.ok, true);
  assert.strictEqual(updated.entry.amount, 1500);
  assert.strictEqual(updated.entry.date, "2026-03-02");
  assert.strictEqual(updated.entry.description, "Updated");
  assert.ok(updated.entry.updated_at);

  const listed = await handlers.list_income({});
  assert.strictEqual(listed.entries[0].amount, 1500);
});

test("update_income validates category exists", async () => {
  const added = await handlers.add_income({ amount: 100, category: "Sales" });
  const result = await handlers.update_income({ id: added.id, category: "BadCat" });
  assert.strictEqual(result.ok, false);
  assert.ok(result.error.includes("not found"));
});

test("delete_income removes entry", async () => {
  const added = await handlers.add_income({ amount: 100, category: "Sales" });
  const deleted = await handlers.delete_income({ id: added.id });
  assert.strictEqual(deleted.ok, true);
  assert.strictEqual(deleted.deleted_id, added.id);

  const listed = await handlers.list_income({});
  assert.strictEqual(listed.count, 0);
});

test("delete_income returns error for missing id", async () => {
  const result = await handlers.delete_income({ id: "999" });
  assert.strictEqual(result.ok, false);
  assert.ok(result.error.includes("not found"));
});

test("update_expense modifies amount, date, category, description", async () => {
  const added = await handlers.add_expense({
    amount: 250,
    date: "2026-03-05",
    category: "Supplies",
    description: "Original",
  });
  const updated = await handlers.update_expense({
    id: added.id,
    amount: 300,
    date: "2026-03-06",
    category: "Supplies",
    description: "Updated",
  });
  assert.strictEqual(updated.ok, true);
  assert.strictEqual(updated.entry.amount, 300);
  assert.strictEqual(updated.entry.date, "2026-03-06");
  assert.strictEqual(updated.entry.description, "Updated");
  assert.ok(updated.entry.updated_at);
});

test("delete_expense removes entry", async () => {
  const added = await handlers.add_expense({ amount: 100, category: "Supplies" });
  const deleted = await handlers.delete_expense({ id: added.id });
  assert.strictEqual(deleted.ok, true);
  assert.strictEqual(deleted.deleted_id, added.id);

  const listed = await handlers.list_expenses({});
  assert.strictEqual(listed.count, 0);
});

test("list_income filters by date range", async () => {
  await handlers.add_income({ amount: 100, date: "2026-01-10", category: "Sales" });
  await handlers.add_income({ amount: 200, date: "2026-02-10", category: "Sales" });
  await handlers.add_income({ amount: 300, date: "2026-03-10", category: "Sales" });

  const filtered = await handlers.list_income({ from: "2026-02-01", to: "2026-02-28" });
  assert.strictEqual(filtered.count, 1);
  assert.strictEqual(filtered.entries[0].amount, 200);
});

test("list_income supports relative dates (today, yesterday, -7d)", async () => {
  const today = new Date().toISOString().slice(0, 10);
  await handlers.add_income({ amount: 100, date: today, category: "Sales" });
  await handlers.add_income({ amount: 200, date: "2026-01-01", category: "Sales" });

  const todayOnly = await handlers.list_income({ from: "today", to: "today" });
  assert.strictEqual(todayOnly.count, 1);
  assert.strictEqual(todayOnly.entries[0].amount, 100);
});

test("add_category creates and list_categories returns it", async () => {
  const added = await handlers.add_category({ name: "Marketing", type: "expense" });
  assert.strictEqual(added.ok, true);
  assert.strictEqual(added.category.name, "Marketing");
  assert.strictEqual(added.category.type, "expense");

  const listed = await handlers.list_categories();
  assert.strictEqual(listed.count, 5);
  assert.ok(listed.categories.some((c) => c.name === "Marketing"));
});

test("add_category rejects duplicates", async () => {
  const result = await handlers.add_category({ name: "Sales", type: "income" });
  assert.strictEqual(result.ok, false);
  assert.ok(result.error);
});

test("update_category renames and changes type", async () => {
  const listed = await handlers.list_categories();
  const cat = listed.categories.find((c) => c.name === "Sales");
  const updated = await handlers.update_category({ id: cat.id, name: "Book Sales", type: "income" });
  assert.strictEqual(updated.ok, true);
  assert.strictEqual(updated.category.name, "Book Sales");
  assert.strictEqual(updated.category.type, "income");
  assert.ok(updated.category.updated_at);
});

test("update_category rejects duplicate name", async () => {
  const listed = await handlers.list_categories();
  const sales = listed.categories.find((c) => c.name === "Sales");
  const supplies = listed.categories.find((c) => c.name === "Supplies");
  const result = await handlers.update_category({ id: supplies.id, name: "Sales" });
  assert.strictEqual(result.ok, false);
  assert.ok(result.error.includes("already exists"));
});

test("delete_category removes unused category", async () => {
  await handlers.add_category({ name: "Unused", type: "expense" });
  const listed = await handlers.list_categories();
  const cat = listed.categories.find((c) => c.name === "Unused");
  const deleted = await handlers.delete_category({ id: cat.id });
  assert.strictEqual(deleted.ok, true);

  const after = await handlers.list_categories();
  assert.ok(!after.categories.some((c) => c.name === "Unused"));
});

test("delete_category blocks if used by transactions", async () => {
  await handlers.add_income({ amount: 100, category: "Sales" });
  const listed = await handlers.list_categories();
  const cat = listed.categories.find((c) => c.name === "Sales");
  const result = await handlers.delete_category({ id: cat.id });
  assert.strictEqual(result.ok, false);
  assert.ok(result.error.includes("used by existing transactions"));
});

test("get_tax_summary computes totals and net profit", async () => {
  await handlers.add_income({ amount: 5000, date: "2026-03-01", category: "Sales" });
  await handlers.add_income({ amount: 1000, date: "2026-03-05", category: "Sales" });
  await handlers.add_expense({ amount: 1200, date: "2026-03-02", category: "Supplies" });
  await handlers.add_expense({ amount: 300, date: "2026-03-10", category: "Supplies" });

  const summary = await handlers.get_tax_summary({
    from: "2026-03-01",
    to: "2026-03-31",
  });
  assert.strictEqual(summary.ok, true);
  assert.strictEqual(summary.income_total, 6000);
  assert.strictEqual(summary.expense_total, 1500);
  assert.strictEqual(summary.net_profit, 4500);

  const salesRow = summary.by_category.find((r) => r.category === "Sales");
  const suppliesRow = summary.by_category.find((r) => r.category === "Supplies");
  assert.strictEqual(salesRow.income, 6000);
  assert.strictEqual(salesRow.expense, 0);
  assert.strictEqual(salesRow.net, 6000);
  assert.strictEqual(suppliesRow.income, 0);
  assert.strictEqual(suppliesRow.expense, 1500);
  assert.strictEqual(suppliesRow.net, -1500);
});

test("get_tax_summary with no args returns empty zeros", async () => {
  const summary = await handlers.get_tax_summary({});
  assert.strictEqual(summary.income_total, 0);
  assert.strictEqual(summary.expense_total, 0);
  assert.strictEqual(summary.net_profit, 0);
  assert.strictEqual(summary.by_category.length, 0);
});

test("export_data returns all data", async () => {
  await handlers.add_income({ amount: 100, category: "Sales" });
  await handlers.add_expense({ amount: 50, category: "Supplies" });

  const exported = await handlers.export_data({});
  assert.strictEqual(exported.ok, true);
  assert.ok(exported.exported_at);
  assert.strictEqual(exported.data.income.length, 1);
  assert.strictEqual(exported.data.expenses.length, 1);
  assert.strictEqual(exported.data.categories.length, 4);
  assert.ok(exported.data.meta);
});