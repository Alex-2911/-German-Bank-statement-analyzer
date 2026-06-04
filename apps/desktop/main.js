const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const path = require('path');
const { importFile } = require('./services/pdfParser');
const storage = require('./data/storage');

const isMac = process.platform === 'darwin';
const TAG_VALUES = new Set(['Fixed', 'Variable', 'Saving']);

function monthKeyFromDate(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split('.');
  if (parts.length !== 3) return null;
  const month = parts[1];
  const year = parts[2];
  return `${year}-${month}`;
}

function dateKey(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split('.');
  if (parts.length !== 3) return null;
  const [day, month, year] = parts;
  return Number(`${year}${month}${day}`);
}

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9äöüß\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function keywordFromDescription(description) {
  const normalized = normalizeText(description);
  if (!normalized) return '';
  const stopWords = new Set([
    'kartenzahlung', 'lastschrift', 'gutschrift', 'ueberw', 'überw', 'ueberweisung',
    'überweisung', 'dauerauftrag', 'buchung', 'frei', 'euro', 'wert', 'datum',
    'online', 'rechnung', 'sonstige', 'entgelte'
  ]);
  const tokens = normalized.split(' ').filter((t) => t && !stopWords.has(t));
  return tokens.slice(0, 3).join(' ');
}

function resolveTag(tx, data) {
  if (data.categoryTags && tx.category && TAG_VALUES.has(data.categoryTags[tx.category])) {
    return data.categoryTags[tx.category];
  }
  const description = normalizeText(tx.description);
  const tagRules = Array.isArray(data.tagRules) ? data.tagRules : [];
  for (const rule of tagRules) {
    if (!rule || !rule.keyword || !TAG_VALUES.has(rule.tag)) continue;
    const kw = normalizeText(rule.keyword);
    if (kw && description.includes(kw)) return rule.tag;
  }
  return 'Variable';
}

function upsertTagRule(data, tx, tag) {
  if (!TAG_VALUES.has(tag)) return;
  const keyword = keywordFromDescription(tx?.description);
  if (!keyword) return;
  data.tagRules = Array.isArray(data.tagRules) ? data.tagRules : [];
  const existing = data.tagRules.find((r) => normalizeText(r.keyword) === keyword);
  if (existing) {
    existing.tag = tag;
    existing.updatedAt = new Date().toISOString();
    existing.count = (existing.count || 0) + 1;
    return;
  }
  data.tagRules.push({
    keyword,
    tag,
    updatedAt: new Date().toISOString(),
    count: 1
  });
}

function createWindow() {
  const data = storage.load();
  const savedBounds = data.windowBounds || {};
  const win = new BrowserWindow({
    width: Number(savedBounds.width) || 1600,
    height: Number(savedBounds.height) || 900,
    x: Number.isFinite(savedBounds.x) ? savedBounds.x : undefined,
    y: Number.isFinite(savedBounds.y) ? savedBounds.y : undefined,
    minWidth: 1300,
    minHeight: 800,
    backgroundColor: '#0e0e10',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  const persistBounds = () => {
    const nextData = storage.load();
    nextData.windowBounds = win.getBounds();
    storage.save(nextData);
  };

  win.on('resize', persistBounds);
  win.on('move', persistBounds);

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (!isMac) app.quit();
});

ipcMain.handle('dialog:openPdf', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'PDF or CSV', extensions: ['pdf', 'csv'] }]
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths;
});

ipcMain.handle('data:load', async () => {
  const data = storage.load();
  let changed = false;
  data.transactions = (data.transactions || []).map((tx) => {
    const categoryTag = data.categoryTags && tx.category ? data.categoryTags[tx.category] : null;
    const nextTag = TAG_VALUES.has(categoryTag)
      ? categoryTag
      : (TAG_VALUES.has(tx.tag) ? tx.tag : resolveTag(tx, data));
    if (tx.tag !== nextTag) {
      changed = true;
      return { ...tx, tag: nextTag };
    }
    return tx;
  });
  if (changed) storage.save(data);
  return data;
});

ipcMain.handle('data:saveCategories', async (_event, categories) => {
  const data = storage.load();
  data.categories = categories;
  storage.save(data);
  return data;
});

ipcMain.handle('data:saveCategoryTags', async (_event, tags) => {
  const data = storage.load();
  data.categoryTags = tags || {};
  storage.save(data);
  return data;
});

ipcMain.handle('data:saveRules', async (_event, rules) => {
  const data = storage.load();
  data.rules = rules;
  storage.save(data);
  return data;
});

ipcMain.handle('data:assignCategory', async (_event, transactionId, category) => {
  const data = storage.load();
  const tx = data.transactions.find((t) => t.id === transactionId);
  if (tx) {
    tx.category = category;
    const categoryTag = data.categoryTags && category ? data.categoryTags[category] : null;
    if (TAG_VALUES.has(categoryTag)) tx.tag = categoryTag;
  }
  storage.save(data);
  return data;
});

ipcMain.handle('data:assignTag', async (_event, transactionId, tag) => {
  const data = storage.load();
  const tx = data.transactions.find((t) => t.id === transactionId);
  if (tx) {
    tx.tag = tag;
    upsertTagRule(data, tx, tag);
  }
  storage.save(data);
  return data;
});

ipcMain.handle('data:deleteTransaction', async (_event, transactionId) => {
  const data = storage.load();
  data.transactions = data.transactions.filter((t) => t.id !== transactionId);
  storage.save(data);
  return data;
});

ipcMain.handle('data:saveBalanceOverride', async (_event, account, monthKey, opening, closing) => {
  const data = storage.load();
  if (!account || !monthKey) return data;
  data.balances = data.balances || [];
  let entry = data.balances.find((b) => b.account === account && b.monthKey === monthKey);
  if (!entry) {
    entry = {
      account,
      monthKey,
      openingDate: null,
      openingBalance: null,
      closingDate: null,
      closingBalance: null
    };
    data.balances.push(entry);
  }
  entry.openingBalanceOverride = opening;
  entry.closingBalanceOverride = closing;
  storage.save(data);
  return data;
});

ipcMain.handle('data:assignUnknownAccount', async (_event, account) => {
  const data = storage.load();
  if (!account) return data;
  let updated = false;
  data.transactions = data.transactions.map((t) => {
    if (!t.account || t.account === 'unknown') {
      updated = true;
      return { ...t, account };
    }
    return t;
  });
  if (updated) storage.save(data);
  return data;
});

ipcMain.handle('import:pdf', async (_event, filePath, account) => {
  const data = storage.load();
  const result = await importFile(filePath, data.rules, data.categories);

  const imported = result.transactions.map((tx) => ({
    ...tx,
    tag: resolveTag(tx, data),
    sourceFile: filePath,
    account: account || 'unknown'
  }));

  const opening = result.balances?.opening || null;
  const closing = result.balances?.closing || null;
  const balanceMonthKey = result.monthKey || monthKeyFromDate(closing?.date || opening?.date);
  if (balanceMonthKey) {
    data.balances = data.balances || [];
    const accountKey = account || 'unknown';
    let existingBalance = data.balances.find(
      (b) => b.account === accountKey && b.monthKey === balanceMonthKey
    );
    if (!existingBalance || (result.summary && result.transactions.length === 0)) {
      data.balances = data.balances.filter(
        (b) => !(b.account === accountKey && b.monthKey === balanceMonthKey)
      );
      data.balances.push({
        account: accountKey,
        monthKey: balanceMonthKey,
        openingDate: opening?.date || null,
        openingBalance: opening?.amount ?? null,
        closingDate: closing?.date || null,
        closingBalance: closing?.amount ?? null,
        shares: result.position?.shares ?? null,
        pricePerShare: result.position?.pricePerShare ?? null
      });
    } else {
      const existingOpeningKey = dateKey(existingBalance.openingDate);
      const incomingOpeningKey = dateKey(opening?.date);
      if (incomingOpeningKey && (!existingOpeningKey || incomingOpeningKey < existingOpeningKey)) {
        existingBalance.openingDate = opening?.date || existingBalance.openingDate;
        existingBalance.openingBalance = opening?.amount ?? existingBalance.openingBalance;
      }
      const existingClosingKey = dateKey(existingBalance.closingDate);
      const incomingClosingKey = dateKey(closing?.date);
      if (incomingClosingKey && (!existingClosingKey || incomingClosingKey > existingClosingKey)) {
        existingBalance.closingDate = closing?.date || existingBalance.closingDate;
        existingBalance.closingBalance = closing?.amount ?? existingBalance.closingBalance;
      }
      if (result.position?.shares !== undefined && result.position?.shares !== null) {
        existingBalance.shares = result.position.shares;
      }
      if (result.position?.pricePerShare !== undefined && result.position?.pricePerShare !== null) {
        existingBalance.pricePerShare = result.position.pricePerShare;
      }
    }
  }

  if (result.summary && balanceMonthKey) {
    const accountKey = account || 'unknown';
    const incomingSummary = {
      account: accountKey,
      monthKey: balanceMonthKey,
      income: result.summary.income ?? 0,
      expense: result.summary.expense ?? 0,
      net: result.summary.net ?? 0,
      netPercent: result.summary.netPercent ?? null
    };

    const existingSummary = (data.summaries || []).find(
      (s) => s.account === accountKey && s.monthKey === balanceMonthKey
    );

    const incomingEmpty =
      Math.abs(incomingSummary.income) < 0.005 &&
      Math.abs(incomingSummary.expense) < 0.005 &&
      Math.abs(incomingSummary.net) < 0.005;

    const existingHasValues = existingSummary && (
      Math.abs(existingSummary.income || 0) >= 0.005 ||
      Math.abs(existingSummary.expense || 0) >= 0.005 ||
      Math.abs(existingSummary.net || 0) >= 0.005
    );

    const summaryToSave = incomingEmpty && existingHasValues
      ? { ...existingSummary }
      : incomingSummary;

    data.summaries = (data.summaries || []).filter(
      (s) => !(s.account === accountKey && s.monthKey === balanceMonthKey)
    );
    data.summaries.push(summaryToSave);
  }

  let existing = data.transactions;
  const isSameFileReimport = data.lastImport?.filePath === filePath;
  const hasSourceInfo = existing.some((t) => t.sourceFile);

  if (isSameFileReimport && !hasSourceInfo) {
    // First time we add sourceFile metadata: replace prior import data.
    existing = [];
  } else {
    existing = existing.filter((t) => t.sourceFile && t.sourceFile !== filePath);
  }

  data.transactions = [...imported, ...existing];
  data.lastImport = {
    filePath,
    importedAt: new Date().toISOString(),
    totals: result.totals
  };

  storage.save(data);
  return data;
});
