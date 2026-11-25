import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const DEFAULT_DATA_DIR = join(process.cwd(), "data");

function dataDir() {
  return process.env.BOOKKEEPING_DATA_DIR || DEFAULT_DATA_DIR;
}

function dataFile() {
  return join(dataDir(), "bookkeeping.json");
}

const DEFAULT_CATEGORIES = [
  { id: "cat-income", name: "Income", type: "income" },
  { id: "cat-expense", name: "Expense", type: "expense" },
  { id: "cat-sales", name: "Sales", type: "income" },
  { id: "cat-supplies", name: "Supplies", type: "expense" },
  { id: "cat-marketing", name: "Marketing", type: "expense" },
  { id: "cat-software", name: "Software & Subscriptions", type: "expense" },
  { id: "cat-professional-services", name: "Professional Services", type: "expense" },
];

function nowIso() {
  return new Date().toISOString();
}

function emptyStore() {
  return {
    income: [],
    expenses: [],
    categories: [...DEFAULT_CATEGORIES],
    meta: { created_at: nowIso(), version: 1 },
  };
}

async function ensureDataDir() {
  await mkdir(dataDir(), { recursive: true });
}

async function readStore() {
  try {
    const raw = await readFile(dataFile(), "utf8");
    const store = JSON.parse(raw);
    if (!store || Array.isArray(store)) return emptyStore();
    store.categories = store.categories || [...DEFAULT_CATEGORIES];
    store.income = Array.isArray(store.income) ? store.income : [];
    store.expenses = Array.isArray(store.expenses) ? store.expenses : [];
    return store;
  } catch (err) {
    if (err && err.code === "ENOENT") return emptyStore();
    throw err;
  }
}

async function writeStore(store) {
  await ensureDataDir();
  const file = dataFile();
  const tmp = file + ".tmp";
  await writeFile(tmp, JSON.stringify(store, null, 2) + "\n", "utf8");
  await writeFile(file, JSON.stringify(store, null, 2) + "\n", "utf8");
  try {
    await writeFile(tmp, "", "utf8");
  } catch {}
  return store;
}

function nextId(store, kind) {
  const entries = store[kind] || [];
  let max = 0;
  for (const entry of entries) {
    const n = Number(entry.id);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return String(max + 1);
}

export { dataDir, dataFile, readStore, writeStore, emptyStore, nextId, DEFAULT_CATEGORIES, nowIso };
