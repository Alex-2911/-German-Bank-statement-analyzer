const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const defaultData = {
  categories: [
    'Rent',
    'Groceries',
    'Utilities',
    'Transport',
    'Dining',
    'Shopping',
    'Household items',
    'Gifts',
    'Health',
    'Subscriptions',
    'Income',
    'Other',
    'Cash',
    'Insurance',
    'Real estate',
    'Saving',
    'Sport'
  ],
  categoryTags: {
    Rent: 'Fixed',
    Groceries: 'Variable',
    Utilities: 'Fixed',
    Transport: 'Variable',
    Dining: 'Variable',
    Shopping: 'Variable',
    'Household items': 'Variable',
    Gifts: 'Variable',
    Health: 'Fixed',
    Subscriptions: 'Fixed',
    Income: 'Variable',
    Other: 'Variable',
    Cash: 'Variable',
    Insurance: 'Fixed',
    'Real estate': 'Fixed',
    Saving: 'Saving',
    Sport: 'Fixed'
  },
  rules: [],
  tagRules: [],
  transactions: [],
  balances: [],
  summaries: [],
  lastImport: null
};

function dataPath() {
  const base = app.getPath('userData');
  return path.join(base, 'german-bank-statement-analyzer-data.json');
}

function load() {
  const file = dataPath();
  if (!fs.existsSync(file)) return { ...defaultData };
  try {
    const raw = fs.readFileSync(file, 'utf-8');
    const parsed = JSON.parse(raw);
    const data = {
      ...defaultData,
      ...parsed,
      categories: Array.isArray(parsed.categories) ? parsed.categories : defaultData.categories,
      rules: Array.isArray(parsed.rules) ? parsed.rules : [],
      tagRules: Array.isArray(parsed.tagRules) ? parsed.tagRules : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      balances: Array.isArray(parsed.balances) ? parsed.balances : [],
      summaries: Array.isArray(parsed.summaries) ? parsed.summaries : [],
      categoryTags: parsed.categoryTags && typeof parsed.categoryTags === 'object'
        ? { ...defaultData.categoryTags, ...parsed.categoryTags }
        : { ...defaultData.categoryTags }
    };
    const hasCustomTags = parsed.categoryTags && Object.keys(parsed.categoryTags || {}).length > 0;
    if (!hasCustomTags) {
      data.transactions.forEach((tx) => {
        if (tx && tx.category && data.categoryTags[tx.category]) {
          tx.tag = data.categoryTags[tx.category];
        }
      });
    }
    // Ensure categories include defaults and any categories already used by transactions.
    const mergedDefaults = [...defaultData.categories];
    data.categories.forEach((cat) => {
      if (!mergedDefaults.includes(cat)) mergedDefaults.push(cat);
    });
    data.categories = mergedDefaults;
    const used = new Set(data.transactions.map((t) => t.category).filter(Boolean));
    if (used.size) {
      const merged = [...data.categories];
      used.forEach((cat) => {
        if (!merged.includes(cat)) merged.push(cat);
      });
      data.categories = merged;
    }
    data.categories = [...new Set(data.categories)].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
    return data;
  } catch (err) {
    return { ...defaultData };
  }
}

function save(data) {
  const file = dataPath();
  const payload = {
    ...data,
    categories: Array.isArray(data.categories)
      ? [...new Set(data.categories)].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }))
      : []
  };
  fs.writeFileSync(file, JSON.stringify(payload, null, 2));
}

module.exports = {
  load,
  save
};
