import { test, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { readStore, writeStore, emptyStore, nextId } from "../storage.js";

const TEST_DIR = join(process.cwd(), "test", ".tmp-data-storage");
const TEST_FILE = join(TEST_DIR, "bookkeeping.json");

async function setTestStore(store) {
  await mkdir(TEST_DIR, { recursive: true });
  await writeFile(TEST_FILE, JSON.stringify(store, null, 2) + "\n", "utf8");
}

beforeEach(async () => {
  process.env.BOOKKEEPING_DATA_DIR = TEST_DIR;
  await setTestStore(emptyStore());
});

after(async () => {
  delete process.env.BOOKKEEPING_DATA_DIR;
  await rm(TEST_DIR, { recursive: true, force: true }).catch(() => {});
});

test("storage round-trips an empty store", async () => {
  const store = await readStore();
  assert.ok(Array.isArray(store.income));
  assert.ok(Array.isArray(store.expenses));
  assert.ok(Array.isArray(store.categories));
  assert.ok(store.categories.length > 0);
});

test("nextId increments correctly", async () => {
  const store = emptyStore();
  assert.strictEqual(nextId(store, "income"), "1");
  store.income.push({ id: "1" });
  store.income.push({ id: "3" });
  assert.strictEqual(nextId(store, "income"), "4");
});

test("default categories include income and expense types", async () => {
  const store = await readStore();
  const types = new Set(store.categories.map((c) => c.type));
  assert.ok(types.has("income"));
  assert.ok(types.has("expense"));
  const names = store.categories.map((c) => c.name);
  assert.ok(names.includes("Income"));
  assert.ok(names.includes("Expense"));
});
