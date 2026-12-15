"use strict";

/* Expense Tracker BD — income/expense tracker with localStorage persistence. */

const CATEGORIES = {
  expense: ["বাজার · Groceries", "খাবার · Food", "যাতায়াত · Transport", "বাসা ভাড়া · Rent",
            "বিল · Bills", "শিক্ষা · Education", "চিকিৎসা · Medical", "কেনাকাটা · Shopping", "অন্যান্য · Other"],
  income: ["বেতন · Salary", "ব্যবসা · Business", "ফ্রিল্যান্সিং · Freelancing", "অন্যান্য · Other"],
};
const STORAGE_KEY = "expense-tracker-bd-v1";
const MONTHS = ["জানু", "ফেব্রু", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টে", "অক্টো", "নভে", "ডিসে"];

const $ = (id) => document.getElementById(id);
const fmt = (n) => "৳" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });

let transactions = load();

function load() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions)); }

function fillCategories() {
  const type = $("type").value;
  $("category").innerHTML = CATEGORIES[type].map((c) => `<option>${c}</option>`).join("");
}

function totals() {
  let income = 0, expense = 0;
  for (const t of transactions) {
    if (t.type === "income") income += t.amount; else expense += t.amount;
  }
  return { income, expense, balance: income - expense };
}

function renderSummary() {
  const { income, expense, balance } = totals();
  $("balance").textContent = fmt(balance);
  $("totalIncome").textContent = fmt(income);
  $("totalExpense").textContent = fmt(expense);
}

function renderChart() {
  const now = new Date();
  const buckets = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({ year: d.getFullYear(), month: d.getMonth(), total: 0 });
  }
  for (const t of transactions) {
    if (t.type !== "expense") continue;
    const d = new Date(t.date + "T00:00:00");
    const b = buckets.find((x) => x.year === d.getFullYear() && x.month === d.getMonth());
    if (b) b.total += t.amount;
  }
  const max = Math.max(...buckets.map((b) => b.total), 1);
  $("chart").innerHTML = buckets.map((b) => `
    <div class="bar-wrap" title="${fmt(b.total)}">
      <small>${b.total ? fmt(b.total) : ""}</small>
      <div class="bar" style="height:${Math.max((b.total / max) * 100, 2)}%"></div>
      <small>${MONTHS[b.month]}</small>
    </div>`).join("");
}

function renderList() {
  const filter = $("filter").value;
  const items = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
    .filter((t) => filter === "all" || t.type === filter);
  $("empty").style.display = items.length ? "none" : "block";
  $("txList").innerHTML = items.map((t) => `
    <li class="tx ${t.type}">
      <div class="meta">
        <strong>${escapeHtml(t.title)}</strong>
        <small>${escapeHtml(t.category)} · ${t.date}</small>
      </div>
      <span class="amt">${t.type === "income" ? "+" : "−"}${fmt(t.amount)}</span>
      <button class="del" data-id="${t.id}" title="Delete">✕</button>
    </li>`).join("");
  document.querySelectorAll(".del").forEach((btn) =>
    btn.addEventListener("click", () => {
      transactions = transactions.filter((t) => t.id !== Number(btn.dataset.id));
      save(); render();
    }));
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function render() { renderSummary(); renderChart(); renderList(); }

$("type").addEventListener("change", fillCategories);
$("filter").addEventListener("change", renderList);
$("txForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const amount = parseFloat($("amount").value);
  if (!amount || amount <= 0) return;
  transactions.push({
    id: Date.now(),
    title: $("title").value.trim(),
    amount,
    type: $("type").value,
    category: $("category").value,
    date: $("date").value,
  });
  save(); render();
  e.target.reset();
  $("date").valueAsDate = new Date();
  fillCategories();
});

$("date").valueAsDate = new Date();
fillCategories();
render();
