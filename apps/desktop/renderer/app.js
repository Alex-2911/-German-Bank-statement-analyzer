const formatCurrency = (value) => {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value || 0);
  return `${sign}€${abs.toFixed(2).replace('.', ',')}`;
};

const formatWholeCurrency = (value) => {
  const rounded = Math.round(value || 0);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}€${Math.abs(rounded).toLocaleString('de-DE')}`;
};

const EXPENSE_TAG_COLORS = {
  Fixed: '#d97b5d',
  Variable: '#a84f57',
  Saving: '#6b6e76'
};

const state = {
  data: null,
  search: '',
  sortOrder: 'newest',
  monthFilter: 'all',
  monthTabsYear: null,
  yearFilter: 'all',
  yearCompareA: null,
  yearCompareB: null,
  currentAccount: null,
  view: 'transactions',
  categoryDraft: null,
  ruleDraft: null,
  focusCategoryDraft: false,
  focusRuleDraft: false
};

const elements = {
  importBtn: document.getElementById('importBtn'),
  lastImport: document.getElementById('lastImport'),
  incomeTotal: document.getElementById('incomeTotal'),
  expenseTotal: document.getElementById('expenseTotal'),
  netTotal: document.getElementById('netTotal'),
  openingBalance: document.getElementById('openingBalance'),
  closingBalance: document.getElementById('closingBalance'),
  closingBalanceProjection: document.getElementById('closingBalanceProjection'),
  summaryMonth: document.getElementById('summaryMonth'),
  summaryMonthTabs: document.getElementById('summaryMonthTabs'),
  categoriesSection: document.getElementById('categoriesSection'),
  categoryList: document.getElementById('categoryList'),
  addCategory: document.getElementById('addCategory'),
  ruleList: document.getElementById('ruleList'),
  addRule: document.getElementById('addRule'),
  expenseRows: document.getElementById('expenseRows'),
  incomeRows: document.getElementById('incomeRows'),
  expenseTotalColumn: document.getElementById('expenseTotalColumn'),
  incomeTotalColumn: document.getElementById('incomeTotalColumn'),
  editBalances: document.getElementById('editBalances'),
  search: document.getElementById('search'),
  sortFilter: document.getElementById('sortFilter'),
  tagFilter: document.getElementById('tagFilter'),
  monthTabs: document.getElementById('monthTabs'),
  analysisView: document.getElementById('analysisView'),
  yearAnalysisView: document.getElementById('yearAnalysisView'),
  transactionsTitle: document.getElementById('transactionsTitle'),
  yearTabs: document.getElementById('yearTabs'),
  yearSummary: document.getElementById('yearSummary'),
  yearExpenseTotal: document.getElementById('yearExpenseTotal'),
  yearExpensePie: document.getElementById('yearExpensePie'),
  yearExpenseLegend: document.getElementById('yearExpenseLegend'),
  yearCategoryBars: document.getElementById('yearCategoryBars'),
  yearTrend: document.getElementById('yearTrend'),
  yearNetList: document.getElementById('yearNetList'),
  yearNetTotal: document.getElementById('yearNetTotal'),
  yearClosingBalances: document.getElementById('yearClosingBalances'),
  yearClosingBalanceList: document.getElementById('yearClosingBalanceList'),
  yearClosingBalanceTotal: document.getElementById('yearClosingBalanceTotal'),
  yearCompareA: document.getElementById('yearCompareA'),
  yearCompareB: document.getElementById('yearCompareB'),
  yearTagCompare: document.getElementById('yearTagCompare'),
  yearTagCompareLegend: document.getElementById('yearTagCompareLegend'),
  yearCompareInsight: document.getElementById('yearCompareInsight'),
  transactionsView: document.getElementById('transactionsView'),
  analysisTotal: document.getElementById('analysisTotal'),
  analysisCard1Title: document.getElementById('analysisCard1Title'),
  analysisCard1Subtitle: document.getElementById('analysisCard1Subtitle'),
  analysisCard2Title: document.getElementById('analysisCard2Title'),
  analysisCard2Subtitle: document.getElementById('analysisCard2Subtitle'),
  analysisCard3Title: document.getElementById('analysisCard3Title'),
  analysisCard3Subtitle: document.getElementById('analysisCard3Subtitle'),
  analysisCard4Title: document.getElementById('analysisCard4Title'),
  analysisCard4Subtitle: document.getElementById('analysisCard4Subtitle'),
  analysisCard5Title: document.getElementById('analysisCard5Title'),
  analysisCard5Subtitle: document.getElementById('analysisCard5Subtitle'),
  analysisCard6Title: document.getElementById('analysisCard6Title'),
  analysisCard6Subtitle: document.getElementById('analysisCard6Subtitle'),
  expensePie: document.getElementById('expensePie'),
  expenseLegend: document.getElementById('expenseLegend'),
  incomeOutcomeBars: document.getElementById('incomeOutcomeBars'),
  barLegend: document.getElementById('barLegend'),
  categoryBars: document.getElementById('categoryBars'),
  netTrend: document.getElementById('netTrend'),
  topExpenses: document.getElementById('topExpenses'),
  topIncome: document.getElementById('topIncome'),
  transactionsSection: document.getElementById('transactionsSection'),
  accountView: document.getElementById('accountView'),
  accountGrid: document.getElementById('accountGrid'),
  mainView: document.getElementById('mainView'),
  activeAccount: document.getElementById('activeAccount'),
  changeAccount: document.getElementById('changeAccount')
  ,
  quickAccounts: document.getElementById('quickAccounts')
};

const ACCOUNTS = [
  { id: 'primary-giro', name: 'Primary Giro', subtitle: 'Giro account' },
  { id: 'primary-depot', name: 'Primary Depot', subtitle: 'Investments' },
  { id: 'secondary-giro', name: 'Secondary Giro', subtitle: 'Giro account' },
  { id: 'secondary-depot', name: 'Secondary Depot', subtitle: 'Investments' }
];

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DEFAULT_START_ACCOUNT = 'primary-giro';
const DEFAULT_START_VIEW = 'year-analysis';

function formatMonthLabelFromKey(key, short = false) {
  if (!key) return '';
  const [year, month] = key.split('-');
  const monthIndex = Number(month) - 1;
  if (monthIndex < 0 || monthIndex > 11) return key;
  const monthLabel = short ? MONTHS[monthIndex].slice(0, 3) : MONTHS[monthIndex];
  return `${monthLabel} ${year}`;
}

function getMonthKey(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split('.');
  if (parts.length !== 3) return null;
  const month = Number(parts[1]);
  const year = parts[2];
  if (!month || !year) return null;
  return `${year}-${String(month).padStart(2, '0')}`;
}

function averageForMonths(total, months) {
  if (!months) return 0;
  return total / months;
}

function dateKeyFromDateStr(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split('.');
  if (parts.length !== 3) return null;
  const [day, month, year] = parts;
  if (!day || !month || !year) return null;
  return Number(`${year}${month}${day}`);
}

function formatPercent(value) {
  if (value === null || value === undefined) return null;
  const fixed = Number(value).toFixed(2).replace('.', ',');
  return `${fixed}%`;
}

function formatSignedCurrency(value) {
  const abs = formatCurrency(Math.abs(value));
  if (Math.abs(value) < 0.005) return `±${abs}`;
  return `${value > 0 ? '+' : '-'}${abs}`;
}

function formatAxisCurrency(value) {
  const rounded = Math.round(value || 0);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);
  if (abs >= 1000) {
    const compact = (abs / 1000).toFixed(abs % 1000 === 0 ? 0 : 1).replace('.', ',');
    return `${sign}€${compact}k`;
  }
  return `${sign}€${abs}`;
}

function niceAxisStep(maxAbs, intervalsPerSide = 2) {
  const roughStep = Math.max(maxAbs / intervalsPerSide, 1);
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalized = roughStep / magnitude;
  const niceNormalized = [1, 1.5, 2, 2.5, 5, 10].find((candidate) => candidate >= normalized) || 10;
  return niceNormalized * magnitude;
}

function setSvgMarkup(svg, markup) {
  if (!svg) return;
  try {
    svg.innerHTML = markup;
  } catch (err) {
    console.error('SVG render failed', err);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', '12');
    text.setAttribute('y', '24');
    text.setAttribute('font-size', '12');
    text.setAttribute('fill', '#b03a2e');
    text.textContent = 'Chart render failed';
    svg.appendChild(text);
  }
}

function renderExpenseTagOverview(pieElement, legendElement, totalElement, totals) {
  if (!pieElement || !legendElement) return;
  const entries = Object.entries(totals).filter(([, value]) => value > 0);
  const sum = entries.reduce((total, [, value]) => total + value, 0);
  if (totalElement) totalElement.textContent = formatWholeCurrency(sum);

  let angle = 0;
  const slices = entries.map(([label, value]) => {
    const a0 = angle;
    const a1 = angle + (value / sum) * Math.PI * 2;
    angle = a1;
    const x0 = 100 + 90 * Math.cos(a0);
    const y0 = 100 + 90 * Math.sin(a0);
    const x1 = 100 + 90 * Math.cos(a1);
    const y1 = 100 + 90 * Math.sin(a1);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `<path d="M100,100 L${x0.toFixed(2)},${y0.toFixed(2)} A90,90 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z" fill="${EXPENSE_TAG_COLORS[label] || '#ccc'}"></path>`;
  });
  setSvgMarkup(pieElement, slices.join(''));
  legendElement.innerHTML = entries
    .map(([label, value]) => {
      const pct = sum ? ((value / sum) * 100).toFixed(1) : '0.0';
      return `<div class="legend-item"><span class="legend-swatch" style="background:${EXPENSE_TAG_COLORS[label] || '#ccc'}"></span>${label} · ${formatWholeCurrency(value)} (${pct}%)</div>`;
    })
    .join('');
}

function renderExpenseCategoryOverview(chartElement, rows) {
  if (!chartElement) return;
  const categoryTotals = {};
  rows.forEach((tx) => {
    if (tx.amount >= 0) return;
    const category = tx.category || 'Other';
    categoryTotals[category] = (categoryTotals[category] || 0) + Math.abs(tx.amount);
  });
  const top = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const maxVal = Math.max(...top.map(([, value]) => value), 1);
  const barW = 300;
  const startX = 100;
  const startY = 20;
  const rowH = 28;
  setSvgMarkup(chartElement, top
    .map(([label, value], index) => {
      const width = (value / maxVal) * barW;
      const y = startY + index * rowH;
      return `
        <text x="0" y="${y + 12}" font-size="12" fill="#6b6e76">${label}</text>
        <rect x="${startX}" y="${y}" width="${width}" height="16" rx="6" fill="#1f4b3f"></rect>
        <text x="${startX + width + 6}" y="${y + 12}" font-size="12" fill="#1a1b1e">${formatWholeCurrency(value)}</text>
      `;
    })
    .join(''));
}

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function collectMonths() {
  const months = new Map();
  state.data.transactions.forEach((tx) => {
    if (state.currentAccount && tx.account !== state.currentAccount) return;
    const key = getMonthKey(tx.bookingDate);
    if (key) months.set(key, true);
  });
  (state.data.balances || []).forEach((b) => {
    if (state.currentAccount && b.account !== state.currentAccount) return;
    if (b.monthKey) months.set(b.monthKey, true);
  });
  (state.data.summaries || []).forEach((s) => {
    if (state.currentAccount && s.account !== state.currentAccount) return;
    if (s.monthKey) months.set(s.monthKey, true);
  });
  return Array.from(months.keys()).sort();
}

function getActiveTabsYear() {
  const months = collectMonths();
  const years = Array.from(new Set(months.map((m) => m.split('-')[0]))).sort();
  const fallbackYear = String(new Date().getFullYear());
  const latestYear = years.length ? years[years.length - 1] : fallbackYear;
  if (!state.monthTabsYear || (years.length > 0 && !years.includes(state.monthTabsYear))) {
    state.monthTabsYear = latestYear;
  }
  return state.monthTabsYear || latestYear;
}

function txMatchesActiveMonthScope(tx) {
  const key = getMonthKey(tx.bookingDate);
  if (!key) return false;
  if (state.monthFilter !== 'all') return key === state.monthFilter;
  const year = getActiveTabsYear();
  return key.startsWith(`${year}-`);
}

function pickPreferredMonth(account) {
  const months = collectMonths();
  if (months.length === 0) return 'all';
  if (account === 'secondary-giro') {
    const years = months.map((m) => Number(m.split('-')[0])).filter(Boolean);
    const latestYear = years.length ? Math.max(...years) : null;
    if (latestYear) {
      const janKey = `${latestYear}-01`;
      if (months.includes(janKey)) return janKey;
    }
  }
  return months[months.length - 1];
}

function prevMonthKey(monthKey) {
  if (!monthKey) return null;
  const [yearStr, monthStr] = monthKey.split('-');
  let year = Number(yearStr);
  let month = Number(monthStr);
  if (!year || !month) return null;
  month -= 1;
  if (month === 0) {
    month = 12;
    year -= 1;
  }
  return `${year}-${String(month).padStart(2, '0')}`;
}

function getBalanceValue(balance, side) {
  if (!balance) return null;
  if (side === 'opening') return balance.openingBalanceOverride ?? balance.openingBalance ?? null;
  if (side === 'closing') return balance.closingBalanceOverride ?? balance.closingBalance ?? null;
  return null;
}

function findBalanceForMonth(account, monthKey, balancesList = []) {
  return (balancesList || []).find((balance) => balance.account === account && balance.monthKey === monthKey) || null;
}

function getEffectiveOpeningBalance(account, monthKey, balancesList = []) {
  const monthBalance = findBalanceForMonth(account, monthKey, balancesList);
  const opening = getBalanceValue(monthBalance, 'opening');
  const prevKey = prevMonthKey(monthKey);
  const prevBalance = prevKey ? findBalanceForMonth(account, prevKey, balancesList) : null;
  const prevClosing = getBalanceValue(prevBalance, 'closing');
  return prevClosing ?? opening;
}

function getAccountMonthTotalsByMonth(account) {
  const totals = new Map();
  (state.data.transactions || []).forEach((tx) => {
    if (tx.account !== account) return;
    const monthKey = getMonthKey(tx.bookingDate);
    if (!monthKey) return;
    const bucket = totals.get(monthKey) || { income: 0, expense: 0, latestTxDateKey: null };
    if (tx.amount >= 0) bucket.income += tx.amount;
    else bucket.expense += Math.abs(tx.amount);
    const dk = dateKeyFromDateStr(tx.bookingDate);
    if (dk && (!bucket.latestTxDateKey || dk > bucket.latestTxDateKey)) {
      bucket.latestTxDateKey = dk;
    }
    totals.set(monthKey, bucket);
  });
  return totals;
}

function getAccountMonthDisplayMetrics(account, monthKey, balancesList = [], monthTotalsByMonth = null, cache = new Map()) {
  if (!account || !monthKey) return { opening: null, closing: null };
  const cacheKey = `${account}|${monthKey}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  const totalsByMonth = monthTotalsByMonth || getAccountMonthTotalsByMonth(account);
  const bucket = totalsByMonth.get(monthKey) || { income: 0, expense: 0, latestTxDateKey: null };
  const monthBalance = findBalanceForMonth(account, monthKey, balancesList);
  let opening = getBalanceValue(monthBalance, 'opening');

  const prevKey = prevMonthKey(monthKey);
  const hasPrevData = prevKey && (
    findBalanceForMonth(account, prevKey, balancesList) ||
    totalsByMonth.has(prevKey)
  );
  if (hasPrevData) {
    const prevMetrics = getAccountMonthDisplayMetrics(account, prevKey, balancesList, totalsByMonth, cache);
    if (prevMetrics.closing !== null && prevMetrics.closing !== undefined) {
      opening = prevMetrics.closing;
    }
  }

  let closing = getBalanceValue(monthBalance, 'closing');
  const closingDateKey = dateKeyFromDateStr(monthBalance?.closingDate);
  if (opening !== null && opening !== undefined) {
    if (
      closing === null ||
      closing === undefined ||
      (closingDateKey && bucket.latestTxDateKey && closingDateKey < bucket.latestTxDateKey)
    ) {
      closing = opening + ((bucket.income || 0) - (bucket.expense || 0));
    }
  }

  const result = { opening, closing };
  cache.set(cacheKey, result);
  return result;
}

function getDepotMonthMetrics(account, monthKey, balancesList = [], summariesList = []) {
  const summary = (summariesList || []).find((item) => item.account === account && item.monthKey === monthKey) || null;
  const balance = findBalanceForMonth(account, monthKey, balancesList);
  const opening = getEffectiveOpeningBalance(account, monthKey, balancesList);
  const closing = getBalanceValue(balance, 'closing');
  const income = summary?.income || 0;
  const expense = summary?.expense || 0;
  const net = opening !== null && opening !== undefined && closing !== null && closing !== undefined
    ? closing - opening
    : (summary?.net || 0);
  const netPercent = opening ? (net / opening) * 100 : null;
  return {
    income,
    expense,
    net,
    opening,
    closing,
    netPercent,
    shares: balance?.shares ?? null,
    pricePerShare: balance?.pricePerShare ?? null
  };
}

function renderMonthTabs() {
  let sorted = collectMonths();
  elements.monthTabs.innerHTML = '';
  if (elements.summaryMonthTabs) elements.summaryMonthTabs.innerHTML = '';

  if (elements.summaryMonthTabs) {
    elements.summaryMonthTabs.classList.add('hidden');
  }

  const tabYear = getActiveTabsYear();
  const monthsWithData = new Set(sorted.filter((key) => key.startsWith(`${tabYear}-`)));
  const topRow = document.createElement('div');
  topRow.className = 'month-tabs-row';

  const allTab = document.createElement('button');
  allTab.className = `tab year-tab ${state.monthFilter === 'all' && state.view !== 'analysis' && state.view !== 'year-analysis' ? 'active' : ''}`;
  allTab.textContent = 'Year Transactions';
  allTab.addEventListener('click', () => {
    state.monthFilter = 'all';
    setActiveView('transactions');
    renderAll();
  });
  const yearAnalysisTab = document.createElement('button');
  yearAnalysisTab.className = `tab year-analysis-tab ${state.monthFilter === 'all' && (state.view === 'analysis' || state.view === 'year-analysis') ? 'active' : ''}`;
  yearAnalysisTab.textContent = 'Year Analysis';
  yearAnalysisTab.addEventListener('click', () => {
    state.monthFilter = 'all';
    setActiveView('year-analysis');
    renderAll();
  });

  const yearStack = document.createElement('div');
  yearStack.className = 'month-tab-stack year-tab-stack';
  yearStack.appendChild(yearAnalysisTab);
  yearStack.appendChild(allTab);
  topRow.appendChild(yearStack);

  for (let i = 1; i <= 12; i += 1) {
    const month = String(i).padStart(2, '0');
    const key = `${tabYear}-${month}`;
    const label = `${MONTHS[i - 1]}`;
    const hasData = monthsWithData.has(key);

    const stack = document.createElement('div');
    stack.className = `month-tab-stack${hasData ? '' : ' placeholder'}`;

    const tab = document.createElement('button');
    tab.className = `tab multi-line ${state.monthFilter === key && state.view !== 'analysis' && state.view !== 'year-analysis' ? 'active' : ''}${hasData ? '' : ' placeholder'}`;
    tab.innerHTML = `<span class="tab-main">${label}</span><span class="tab-sub">Transactions</span>`;
    tab.addEventListener('click', () => {
      state.monthFilter = key;
      setActiveView('transactions');
      renderAll();
    });

    const analysisBtn = document.createElement('button');
    analysisBtn.className = `month-analysis-tab ${state.view === 'analysis' && state.monthFilter === key ? 'active' : ''}${hasData ? '' : ' placeholder'}`;
    analysisBtn.innerHTML = `<span class="tab-main">${MONTHS[i - 1]}</span><span class="tab-sub">Analysis</span>`;
    analysisBtn.addEventListener('click', () => {
      state.monthFilter = key;
      setActiveView('analysis');
      renderAll();
    });

    stack.appendChild(analysisBtn);
    stack.appendChild(tab);
    topRow.appendChild(stack);
  }

  elements.monthTabs.appendChild(topRow);
}

function renderLastImport() {
  const info = state.data.lastImport;
  if (!info) {
    elements.lastImport.textContent = 'No imports yet.';
    return;
  }
  const date = new Date(info.importedAt).toLocaleString();
  elements.lastImport.textContent = `Last import: ${date}`;
}

function renderAccounts() {
  elements.accountGrid.innerHTML = '';
  ACCOUNTS.forEach((account) => {
    const card = document.createElement('button');
    card.className = 'account-card';
    card.innerHTML = `<strong>${account.name}</strong><span>${account.subtitle}</span>`;
    card.addEventListener('click', () => {
      state.currentAccount = account.id;
      localStorage.setItem('alexbank:account', account.id);
      showMainView({ preserveSelection: true });
    });
    elements.accountGrid.appendChild(card);
  });
}

function renderQuickAccounts() {
  if (!elements.quickAccounts) return;
  elements.quickAccounts.innerHTML = '';
  ACCOUNTS.forEach((account) => {
    const btn = document.createElement('button');
    btn.className = `tab ${state.currentAccount === account.id ? 'active' : ''}`;
    btn.textContent = account.name;
    btn.addEventListener('click', () => {
      state.currentAccount = account.id;
      localStorage.setItem('alexbank:account', account.id);
      showMainView({ preserveSelection: true });
    });
    elements.quickAccounts.appendChild(btn);
  });
}

function showAccountView() {
  elements.accountView.classList.remove('hidden');
  elements.mainView.classList.add('hidden');
}

function showMainView({ preserveSelection = false } = {}) {
  elements.accountView.classList.add('hidden');
  elements.mainView.classList.remove('hidden');
  const account = ACCOUNTS.find((a) => a.id === state.currentAccount);
  elements.activeAccount.textContent = account ? `Account: ${account.name}` : '';
  const isDepot = state.currentAccount?.includes('depot');
  if (elements.transactionsSection) {
    elements.transactionsSection.classList.toggle('hidden', false);
  }
  if (elements.categoriesSection) {
    elements.categoriesSection.classList.toggle('hidden', isDepot);
    elements.categoriesSection.style.display = isDepot ? 'none' : '';
  }
  if (elements.summaryMonth) {
    elements.summaryMonth.classList.toggle('hidden', isDepot);
  }
  if (preserveSelection) {
    state.monthTabsYear = state.monthFilter !== 'all'
      ? state.monthFilter.split('-')[0]
      : null;
  } else {
    state.monthTabsYear = null;
    if (isDepot) {
      state.monthFilter = 'all';
      state.view = 'year-analysis';
    } else {
      state.monthFilter = 'all';
    }
  }
  renderQuickAccounts();
  renderAll();
}

function renderSummary() {
  const activeYear = getActiveTabsYear();
  const scopedTransactions = state.data.transactions.filter((tx) => {
    if (state.currentAccount && tx.account !== state.currentAccount) return false;
    return txMatchesActiveMonthScope(tx);
  });

  const totals = scopedTransactions.reduce(
    (acc, tx) => {
      if (tx.amount >= 0) acc.income += tx.amount;
      else acc.expense += Math.abs(tx.amount);
      return acc;
    },
    { income: 0, expense: 0 }
  );

  const latestTxDateKey = scopedTransactions.reduce((latest, tx) => {
    const dk = dateKeyFromDateStr(tx.bookingDate);
    if (!dk) return latest;
    return latest && latest > dk ? latest : dk;
  }, null);
  const accountMonthTotals = getAccountMonthTotalsByMonth(state.currentAccount);
  const accountMonthMetricsCache = new Map();

  const activeMonth = state.monthFilter;
  const summaries = state.data.summaries || [];
  const summary = activeMonth !== 'all'
    ? summaries.find((s) => s.account === state.currentAccount && s.monthKey === activeMonth)
    : null;

  let income = summary ? summary.income : totals.income;
  let expense = summary ? summary.expense : totals.expense;
  let net = summary ? summary.net : (totals.income - totals.expense);

  const balances = state.data.balances || [];
  let depotDisplayMetrics = null;
  if (state.currentAccount?.includes('depot')) {
    const depotSummaries = summaries.filter((s) => s.account === state.currentAccount);
    if (activeMonth === 'all') {
      const activeYearSummaries = depotSummaries.filter((s) => String(s.monthKey || '').startsWith(`${activeYear}-`));
      income = activeYearSummaries.reduce((acc, s) => acc + (s.income || 0), 0);
      expense = activeYearSummaries.reduce((acc, s) => acc + (s.expense || 0), 0);
      net = activeYearSummaries.reduce((acc, s) => acc + (s.net || 0), 0);
    } else {
      income = summary?.income || 0;
      expense = summary?.expense || 0;
      if (summary) net = summary.net || 0;
    }
    depotDisplayMetrics = activeMonth !== 'all'
      ? getDepotMonthMetrics(state.currentAccount, activeMonth, balances, summaries)
      : null;
  }
  const yearBalances = balances
    .filter((b) => b.account === state.currentAccount && String(b.monthKey || '').startsWith(`${activeYear}-`))
    .sort((a, b) => String(a.monthKey).localeCompare(String(b.monthKey)));

  const monthBalance = activeMonth === 'all'
    ? null
    : balances.find((b) => b.account === state.currentAccount && b.monthKey === activeMonth);

  const yearMonthCount = activeMonth === 'all'
    ? collectMonths().filter((monthKey) => monthKey.startsWith(`${activeYear}-`)).length
    : 0;

  let openingValue = null;
  let closingValue = null;

  if (activeMonth === 'all') {
    const first = yearBalances[0];
    const last = yearBalances[yearBalances.length - 1];
    if (first) {
      openingValue = getBalanceValue(first, 'opening');
      if (state.currentAccount?.includes('depot')) {
        const prevKey = prevMonthKey(first.monthKey);
        const prevBalance = prevKey ? balances.find((b) => b.account === state.currentAccount && b.monthKey === prevKey) : null;
        const prevClosing = getBalanceValue(prevBalance, 'closing');
        openingValue = prevClosing ?? openingValue;
      }
    }
    if (last) closingValue = getBalanceValue(last, 'closing');
    if (
      state.currentAccount?.includes('depot') &&
      openingValue !== null && openingValue !== undefined &&
      closingValue !== null && closingValue !== undefined
    ) {
      net = closingValue - openingValue;
    }
  } else {
    const displayMetrics = getAccountMonthDisplayMetrics(
      state.currentAccount,
      activeMonth,
      balances,
      accountMonthTotals,
      accountMonthMetricsCache
    );
    openingValue = displayMetrics.opening;
    closingValue = displayMetrics.closing;

    if (!summary && openingValue !== null && openingValue !== undefined && closingValue !== null && closingValue !== undefined) {
      const balanceNet = closingValue - openingValue;
      const delta = Math.abs((income - expense) - balanceNet);
      if (delta > 0.01) {
        net = balanceNet;
        expense = Math.max(0, income - balanceNet);
      }
    }
  }

  if (state.currentAccount?.includes('depot') &&
    openingValue !== null && openingValue !== undefined &&
    closingValue !== null && closingValue !== undefined) {
    net = closingValue - openingValue;
  }

  elements.incomeTotal.textContent = formatCurrency(income);
  elements.expenseTotal.textContent = formatCurrency(expense);
  let netPercent = summary ? formatPercent(summary.netPercent) : null;
  if (state.currentAccount?.includes('depot') &&
    openingValue !== null && openingValue !== undefined &&
    closingValue !== null && closingValue !== undefined) {
    const depotPercent = openingValue ? ((closingValue - openingValue) / openingValue) * 100 : null;
    netPercent = depotPercent !== null ? `${depotPercent.toFixed(2).replace('.', ',')}%` : null;
  }
  elements.netTotal.textContent = netPercent
    ? `${formatCurrency(net)} (${netPercent})`
    : formatCurrency(net);

  const incomeMeta = document.getElementById('incomeMeta');
  const expenseMeta = document.getElementById('expenseMeta');
  const netMeta = document.getElementById('netMeta');
  const renderAverageProjection = (element, value) => {
    if (!element) return;
    if (!yearMonthCount) {
      element.textContent = '';
      return;
    }
    const average = averageForMonths(value, yearMonthCount);
    element.innerHTML = `<span>avg ${formatWholeCurrency(average)}</span><span class="summary-meta-divider">/</span><span>proj ${formatWholeCurrency(average * 12)}</span>`;
  };
  renderAverageProjection(incomeMeta, income);
  renderAverageProjection(expenseMeta, expense);
  if (netMeta) {
    renderAverageProjection(netMeta, net);
  }

  elements.openingBalance.textContent = openingValue !== null && openingValue !== undefined
    ? formatCurrency(openingValue)
    : '—';
  elements.closingBalance.textContent = closingValue !== null && closingValue !== undefined
    ? formatCurrency(closingValue)
    : '—';
  if (elements.closingBalanceProjection) {
    const projectedNet = yearMonthCount ? averageForMonths(net, yearMonthCount) * 12 : null;
    const projectedClosing = projectedNet !== null && openingValue !== null && openingValue !== undefined
      ? openingValue + projectedNet
      : null;
    elements.closingBalanceProjection.textContent = projectedClosing !== null
      ? `proj ${formatWholeCurrency(projectedClosing)}`
      : '';
  }

  const openingCard = elements.openingBalance?.closest('.summary-card');
  const closingCard = elements.closingBalance?.closest('.summary-card');
  if (openingCard) {
    let meta = openingCard.querySelector('.depot-balance-meta');
    if (!meta) {
      meta = document.createElement('small');
      meta.className = 'summary-meta depot-balance-meta';
      openingCard.appendChild(meta);
    }
    meta.textContent = state.currentAccount?.includes('depot') && depotDisplayMetrics?.shares !== null && depotDisplayMetrics?.shares !== undefined
      ? `Shares ${String(Number(depotDisplayMetrics.shares.toFixed ? depotDisplayMetrics.shares.toFixed(4) : depotDisplayMetrics.shares)).replace('.', ',')}`
      : '';
  }
  if (closingCard) {
    let meta = closingCard.querySelector('.depot-balance-meta');
    if (!meta) {
      meta = document.createElement('small');
      meta.className = 'summary-meta depot-balance-meta';
      closingCard.appendChild(meta);
    }
    meta.textContent = state.currentAccount?.includes('depot') && depotDisplayMetrics?.pricePerShare !== null && depotDisplayMetrics?.pricePerShare !== undefined
      ? `Price/share ${formatCurrency(depotDisplayMetrics.pricePerShare)}`
      : '';
  }

  if (
    !state.currentAccount?.includes('depot') &&
    summary &&
    Math.abs(summary.income || 0) < 0.005 &&
    Math.abs(summary.expense || 0) < 0.005 &&
    Math.abs(summary.net || 0) < 0.005 &&
    openingValue !== null && openingValue !== undefined &&
    closingValue !== null && closingValue !== undefined
  ) {
    net = closingValue - openingValue;
    elements.netTotal.textContent = formatCurrency(net);
  }

  if (!state.currentAccount?.includes('depot') && activeMonth !== 'all' && monthBalance && (monthBalance.openingBalanceOverride !== undefined || monthBalance.closingBalanceOverride !== undefined)) {
    const manualNet = (closingValue ?? 0) - (openingValue ?? 0);
    const manualPercent = openingValue ? ((manualNet / openingValue) * 100) : null;
    elements.netTotal.textContent = manualPercent !== null
      ? `${formatCurrency(manualNet)} (${manualPercent.toFixed(2).replace('.', ',')}%)`
      : formatCurrency(manualNet);
  }

  if (elements.summaryMonth) {
    if (!state.currentAccount?.includes('depot')) {
      const label = activeMonth === 'all'
        ? `Year ${activeYear}`
        : formatMonthLabelFromKey(activeMonth);
      elements.summaryMonth.textContent = label;
      elements.summaryMonth.classList.remove('hidden');
    } else {
      elements.summaryMonth.textContent = '';
      elements.summaryMonth.classList.add('hidden');
    }
  }
}

function renderCategories() {
  elements.categoryList.innerHTML = '';
  const tags = state.data.categoryTags || {};
  const sortedCategories = [...state.data.categories].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
  sortedCategories.forEach((category) => {
    const index = state.data.categories.indexOf(category);
    const li = document.createElement('li');
    const input = document.createElement('input');
    input.value = category;
    input.addEventListener('change', async () => {
      state.data.categories[index] = input.value.trim() || category;
      state.data = await window.api.saveCategories(state.data.categories);
      renderAll();
    });

    const tagSelect = document.createElement('select');
    tagSelect.className = 'category-tag';
    ['Variable', 'Fixed', 'Saving'].forEach((tag) => {
      const option = document.createElement('option');
      option.value = tag;
      option.textContent = tag;
      if ((tags[category] || 'Variable') === tag) option.selected = true;
      tagSelect.appendChild(option);
    });
    tagSelect.addEventListener('change', async () => {
      const next = { ...tags, [category]: tagSelect.value };
      state.data = await window.api.saveCategoryTags(next);
      renderAll();
    });

    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.className = 'secondary';
    remove.addEventListener('click', async () => {
      state.data.categories.splice(index, 1);
      state.data = await window.api.saveCategories(state.data.categories);
      renderAll();
    });

    li.appendChild(input);
    li.appendChild(tagSelect);
    li.appendChild(remove);
    elements.categoryList.appendChild(li);
  });

  if (state.categoryDraft) {
    const li = document.createElement('li');
    li.className = 'draft-row';

    const input = document.createElement('input');
    input.placeholder = 'New Category';
    input.value = state.categoryDraft.name || '';

    const tagSelect = document.createElement('select');
    tagSelect.className = 'category-tag';
    ['Variable', 'Fixed', 'Saving'].forEach((tag) => {
      const option = document.createElement('option');
      option.value = tag;
      option.textContent = tag;
      if ((state.categoryDraft.tag || 'Variable') === tag) option.selected = true;
      tagSelect.appendChild(option);
    });

    const commitDraft = async () => {
      const nextName = input.value.trim();
      if (!nextName) {
        state.categoryDraft = null;
        state.focusCategoryDraft = false;
        renderAll();
        return;
      }
      const existing = state.data.categories.find((cat) => cat.localeCompare(nextName, 'en', { sensitivity: 'base' }) === 0);
      const nextCategoryName = existing || nextName;
      const nextCategories = existing
        ? state.data.categories
        : [...state.data.categories, nextCategoryName];
      const nextTags = {
        ...(state.data.categoryTags || {}),
        [nextCategoryName]: tagSelect.value || 'Variable'
      };
      state.data = await window.api.saveCategoryTags(nextTags);
      state.data = await window.api.saveCategories(nextCategories);
      state.categoryDraft = null;
      state.focusCategoryDraft = false;
      renderAll();
    };

    input.addEventListener('input', () => {
      state.categoryDraft.name = input.value;
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        commitDraft();
      } else if (event.key === 'Escape') {
        state.categoryDraft = null;
        state.focusCategoryDraft = false;
        renderAll();
      }
    });
    input.addEventListener('blur', () => {
      if (state.categoryDraft && input.value.trim()) {
        commitDraft();
      }
    });

    tagSelect.addEventListener('change', () => {
      state.categoryDraft.tag = tagSelect.value;
    });

    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.className = 'secondary';
    remove.addEventListener('click', () => {
      state.categoryDraft = null;
      state.focusCategoryDraft = false;
      renderAll();
    });

    li.appendChild(input);
    li.appendChild(tagSelect);
    li.appendChild(remove);
    elements.categoryList.appendChild(li);

    if (state.focusCategoryDraft) {
      state.focusCategoryDraft = false;
      setTimeout(() => {
        input.focus();
        input.select();
        li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }, 0);
    }
  }
}

function renderRules() {
  elements.ruleList.innerHTML = '';
  state.data.rules.forEach((rule, index) => {
    const row = document.createElement('div');
    row.className = 'rule';

    const keyword = document.createElement('input');
    keyword.value = rule.keyword || '';
    keyword.placeholder = 'Keyword (e.g. supermarket)';
    keyword.addEventListener('change', async () => {
      state.data.rules[index].keyword = keyword.value.trim();
      state.data = await window.api.saveRules(state.data.rules);
      renderAll();
    });

    const category = document.createElement('select');
    [...state.data.categories].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })).forEach((cat) => {
      const option = document.createElement('option');
      option.value = cat;
      option.textContent = cat;
      if (cat === rule.category) option.selected = true;
      category.appendChild(option);
    });
    category.addEventListener('change', async () => {
      state.data.rules[index].category = category.value;
      state.data = await window.api.saveRules(state.data.rules);
      renderAll();
    });

    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.className = 'secondary';
    remove.addEventListener('click', async () => {
      state.data.rules.splice(index, 1);
      state.data = await window.api.saveRules(state.data.rules);
      renderAll();
    });

    row.appendChild(keyword);
    row.appendChild(category);
    row.appendChild(remove);
    elements.ruleList.appendChild(row);
  });

  if (state.ruleDraft) {
    const row = document.createElement('div');
    row.className = 'rule draft-row';

    const keyword = document.createElement('input');
    keyword.placeholder = 'Keyword (e.g. supermarket)';
    keyword.value = state.ruleDraft.keyword || '';

    const category = document.createElement('select');
    [...state.data.categories].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })).forEach((cat) => {
      const option = document.createElement('option');
      option.value = cat;
      option.textContent = cat;
      if ((state.ruleDraft.category || state.data.categories[0] || 'Other') === cat) option.selected = true;
      category.appendChild(option);
    });

    const commitDraft = async () => {
      const nextKeyword = keyword.value.trim();
      if (!nextKeyword) {
        state.ruleDraft = null;
        state.focusRuleDraft = false;
        renderAll();
        return;
      }
      const nextRule = {
        keyword: nextKeyword,
        category: category.value || state.data.categories[0] || 'Other'
      };
      state.data.rules.push(nextRule);
      state.data = await window.api.saveRules(state.data.rules);
      state.ruleDraft = null;
      state.focusRuleDraft = false;
      renderAll();
    };

    keyword.addEventListener('input', () => {
      state.ruleDraft.keyword = keyword.value;
    });
    keyword.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        commitDraft();
      } else if (event.key === 'Escape') {
        state.ruleDraft = null;
        state.focusRuleDraft = false;
        renderAll();
      }
    });
    keyword.addEventListener('blur', () => {
      if (state.ruleDraft && keyword.value.trim()) {
        commitDraft();
      }
    });

    category.addEventListener('change', () => {
      state.ruleDraft.category = category.value;
    });

    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.className = 'secondary';
    remove.addEventListener('click', () => {
      state.ruleDraft = null;
      state.focusRuleDraft = false;
      renderAll();
    });

    row.appendChild(keyword);
    row.appendChild(category);
    row.appendChild(remove);
    elements.ruleList.appendChild(row);

    if (state.focusRuleDraft) {
      state.focusRuleDraft = false;
      setTimeout(() => {
        keyword.focus();
        keyword.select();
        row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }, 0);
    }
  }
}

function monthEndDateForKey(monthKey) {
  if (!monthKey) return '';
  const [yearStr, monthStr] = String(monthKey).split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return '';
  const lastDay = new Date(year, month, 0).getDate();
  return `${String(lastDay).padStart(2, '0')}.${String(month).padStart(2, '0')}.${year}`;
}

function getDepotSyntheticRows() {
  const tagFilter = elements.tagFilter ? elements.tagFilter.value : 'all';
  const query = (state.search || '').toLowerCase();
  const summaries = (state.data.summaries || []).filter((summary) => {
    if (state.currentAccount && summary.account !== state.currentAccount) return false;
    const key = String(summary.monthKey || '');
    if (!key) return false;
    if (state.monthFilter !== 'all') return key === state.monthFilter;
    return key.startsWith(`${getActiveTabsYear()}-`);
  });

  const rows = [];
  summaries.forEach((summary) => {
    const monthKey = String(summary.monthKey || '');
    const bookingDate = monthEndDateForKey(monthKey);
    const monthLabel = formatMonthLabelFromKey(monthKey);
    const metrics = getDepotMonthMetrics(state.currentAccount, monthKey, state.data.balances || [], state.data.summaries || []);
    const amount = Number(summary?.income ?? metrics.income ?? 0);

    rows.push({
      id: `depot-summary-${state.currentAccount}-${monthKey}`,
      bookingDate,
      description: `${monthLabel} depot summary`,
      amount,
      category: 'Saving',
      tag: 'Saving',
      synthetic: true
    });
  });

  return rows.filter((tx) => {
    if (tagFilter !== 'all' && (tx.tag || 'Variable') !== tagFilter) return false;
    if (!query) return true;
    return (
      (tx.description || '').toLowerCase().includes(query) ||
      (tx.category || '').toLowerCase().includes(query)
    );
  });
}

function renderTransactions() {
  elements.expenseRows.innerHTML = '';
  elements.incomeRows.innerHTML = '';
  const query = state.search.toLowerCase();
  const tagFilter = elements.tagFilter ? elements.tagFilter.value : 'all';
  const isDepot = state.currentAccount?.includes('depot');
  const rows = isDepot
    ? getDepotSyntheticRows()
    : state.data.transactions.filter((tx) => {
        if (state.currentAccount && tx.account !== state.currentAccount) return false;
        if (!txMatchesActiveMonthScope(tx)) return false;
        if (tagFilter !== 'all' && (tx.tag || 'Variable') !== tagFilter) return false;
        if (!query) return true;
        return (
          (tx.description || '').toLowerCase().includes(query) ||
          (tx.category || '').toLowerCase().includes(query)
        );
      });

  const parseDate = (dateStr) => {
    if (!dateStr) return 0;
    const parts = dateStr.split('.');
    if (parts.length !== 3) return 0;
    const [day, month, year] = parts;
    return Number(`${year}${month}${day}`);
  };

  rows.sort((a, b) => {
    const diff = parseDate(a.bookingDate) - parseDate(b.bookingDate);
    return state.sortOrder === 'oldest' ? diff : -diff;
  });

  let incomeTotal = 0;
  let expenseTotal = 0;

  rows.forEach((tx) => {
    const target = tx.amount < 0 ? elements.expenseRows : elements.incomeRows;
    if (tx.amount < 0) expenseTotal += Math.abs(tx.amount);
    else incomeTotal += tx.amount;
    const row = document.createElement('div');
    row.className = 'table-row';

    const date = document.createElement('span');
    date.className = 'cell date';
    date.textContent = tx.bookingDate || tx.valueDate || '';

    const desc = document.createElement('span');
    desc.className = 'cell desc';
    desc.textContent = tx.description;
    desc.title = tx.description;

    const amount = document.createElement('span');
    amount.className = `amount ${tx.amount < 0 ? 'negative' : 'positive'}`;
    amount.textContent = formatCurrency(tx.amount);

    const controls = document.createElement('div');
    controls.className = 'cell controls';
    controls.appendChild(amount);

    if (tx.synthetic) {
      const staticText = document.createElement('span');
      staticText.className = 'secondary static-pill';
      staticText.textContent = tx.category || 'Saving';
      controls.appendChild(staticText);
    } else {
      const category = document.createElement('select');
      [...state.data.categories].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })).forEach((cat) => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        if (cat === tx.category) option.selected = true;
        category.appendChild(option);
      });
      category.addEventListener('change', async () => {
        state.data = await window.api.assignCategory(tx.id, category.value);
        renderAll();
      });

      const tag = document.createElement('select');
      ['Variable', 'Fixed', 'Saving'].forEach((label) => {
        const option = document.createElement('option');
        option.value = label;
        option.textContent = label;
        if ((tx.tag || 'Variable') === label) option.selected = true;
        tag.appendChild(option);
      });
      tag.addEventListener('change', async () => {
        state.data = await window.api.assignTag(tx.id, tag.value);
        renderAll();
      });

      const remove = document.createElement('button');
      remove.textContent = 'X';
      remove.className = 'secondary';
      remove.addEventListener('click', async () => {
        state.data = await window.api.deleteTransaction(tx.id);
        renderAll();
      });

      controls.appendChild(category);
      controls.appendChild(tag);
      controls.appendChild(remove);
    }

    row.appendChild(date);
    row.appendChild(desc);
    row.appendChild(controls);
    target.appendChild(row);
  });

  elements.expenseTotalColumn.textContent = formatCurrency(expenseTotal);
  elements.incomeTotalColumn.textContent = formatCurrency(incomeTotal);
}

function renderDepotAnalysis() {
  const monthKey = state.monthFilter;
  const metrics = getDepotMonthMetrics(
    state.currentAccount,
    monthKey,
    state.data.balances || [],
    state.data.summaries || []
  );
  const contribution = finiteNumber(metrics.income);
  const totalChange = finiteNumber(metrics.net);
  const marketResult = totalChange - contribution + finiteNumber(metrics.expense);
  const opening = finiteNumber(metrics.opening);
  const closing = finiteNumber(metrics.closing);
  const positiveParts = [
    ['Contribution', Math.abs(contribution), '#4f7c99'],
    [marketResult >= 0 ? 'Market growth' : 'Market loss', Math.abs(marketResult), marketResult >= 0 ? '#1f6b49' : '#b03a2e']
  ].filter(([, value]) => value > 0);
  const pieTotal = positiveParts.reduce((total, [, value]) => total + value, 0);
  let angle = 0;
  const slices = positiveParts.map(([, value, color]) => {
    const start = angle;
    const end = angle + (value / pieTotal) * Math.PI * 2;
    angle = end;
    const x0 = 100 + 90 * Math.cos(start);
    const y0 = 100 + 90 * Math.sin(start);
    const x1 = 100 + 90 * Math.cos(end);
    const y1 = 100 + 90 * Math.sin(end);
    const large = end - start > Math.PI ? 1 : 0;
    return `<path d="M100,100 L${x0.toFixed(2)},${y0.toFixed(2)} A90,90 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z" fill="${color}"></path>`;
  }).join('');
  setSvgMarkup(elements.expensePie, slices);
  elements.analysisTotal.textContent = formatSignedCurrency(totalChange);
  elements.expenseLegend.innerHTML = positiveParts.map(([label, value, color]) => `
    <div class="depot-performance-metric">
      <span class="legend-swatch" style="background:${color}"></span>
      <span class="depot-performance-label">${label}</span>
      <strong>${formatWholeCurrency(value)}</strong>
    </div>
  `).join('');

  const balanceMax = Math.max(opening, closing, 1);
  const balanceBaseY = 190;
  const balanceHeight = 140;
  const balanceBars = [
    ['Opening', opening, 90, '#8b8f97'],
    ['Closing', closing, 250, '#1f4b3f']
  ].map(([label, value, x, color]) => {
    const height = (value / balanceMax) * balanceHeight;
    return `
      <rect x="${x}" y="${balanceBaseY - height}" width="80" height="${height}" rx="8" fill="${color}"></rect>
      <text x="${x + 40}" y="${Math.max(18, balanceBaseY - height - 8)}" text-anchor="middle" font-size="12" font-weight="700" fill="${color}">${formatWholeCurrency(value)}</text>
      <text x="${x + 40}" y="215" text-anchor="middle" font-size="12" fill="#6b6e76">${label}</text>
    `;
  }).join('');
  setSvgMarkup(elements.categoryBars, `
    <line x1="35" y1="${balanceBaseY}" x2="385" y2="${balanceBaseY}" stroke="#e6ddcf" stroke-width="2"></line>
    ${balanceBars}
  `);

  const bridgeValues = [
    ['Contribution', contribution, '#4f7c99'],
    ['Market', marketResult, marketResult >= 0 ? '#3f8a68' : '#b03a2e'],
    ['Total', totalChange, totalChange >= 0 ? '#143f34' : '#7f2520']
  ];
  const bridgeMax = Math.max(...bridgeValues.map(([, value]) => Math.abs(value)), 1);
  const bridgeBaseY = 72;
  const bridgeHeight = 48;
  const bridgeBars = bridgeValues.map(([label, value, color], index) => {
    const height = Math.max(2, (Math.abs(value) / bridgeMax) * bridgeHeight);
    const x = 42 + index * 108;
    const y = value >= 0 ? bridgeBaseY - height : bridgeBaseY;
    const valueY = value >= 0 ? Math.max(12, y - 6) : y + Math.min(height - 7, 16);
    const valueColor = value >= 0 ? color : '#fff';
    return `
      <rect x="${x}" y="${y}" width="62" height="${height}" rx="6" fill="${color}"></rect>
      <text x="${x + 31}" y="${valueY}" text-anchor="middle" font-size="10" font-weight="700" fill="${valueColor}">${formatWholeCurrency(value)}</text>
      <text x="${x + 31}" y="146" text-anchor="middle" font-size="11" font-weight="600" fill="#6b6e76">${label}</text>
    `;
  }).join('');
  setSvgMarkup(elements.incomeOutcomeBars, `
    <line x1="20" y1="${bridgeBaseY}" x2="340" y2="${bridgeBaseY}" stroke="#e6ddcf" stroke-width="2"></line>
    ${bridgeBars}
  `);
  elements.barLegend.innerHTML = `
    <div class="legend-item"><span class="legend-swatch" style="background:#4f7c99"></span>Contribution</div>
    <div class="legend-item"><span class="legend-swatch" style="background:#1f6b49"></span>Growth</div>
    <div class="legend-item"><span class="legend-swatch" style="background:#b03a2e"></span>Loss</div>
  `;

  const depotMonths = collectMonths()
    .filter((key) => key <= monthKey)
    .slice(-6);
  const points = depotMonths.map((key) => ({
    key,
    net: getDepotMonthMetrics(state.currentAccount, key, state.data.balances || [], state.data.summaries || []).net
  }));
  const maxAbs = Math.max(...points.map((point) => Math.abs(point.net)), 1);
  const chartW = 350;
  const chartH = 110;
  const paddingX = 35;
  const centerY = 75;
  const step = points.length > 1 ? chartW / (points.length - 1) : chartW;
  const coords = points.map((point, index) => ({
    ...point,
    x: paddingX + index * step,
    y: centerY - (point.net / maxAbs) * 50
  }));
  setSvgMarkup(elements.netTrend, `
    <line x1="${paddingX}" y1="${centerY}" x2="${paddingX + chartW}" y2="${centerY}" stroke="#e6ddcf" stroke-width="2"></line>
    <path d="${coords.map((point, index) => `${index ? 'L' : 'M'}${point.x},${point.y}`).join(' ')}" fill="none" stroke="#1f4b3f" stroke-width="3"></path>
    ${coords.map((point) => `<circle cx="${point.x}" cy="${point.y}" r="4" fill="${point.net >= 0 ? '#1f6b49' : '#b03a2e'}"></circle>`).join('')}
    ${coords.map((point) => `<text x="${point.x}" y="155" text-anchor="middle" font-size="11" fill="#6b6e76">${formatMonthLabelFromKey(point.key, true)}</text>`).join('')}
  `);

  elements.topExpenses.innerHTML = `
    <div class="top-item"><div><div class="label">Shares</div><div class="meta">${formatMonthLabelFromKey(monthKey)}</div></div><div>${metrics.shares ?? '—'}</div></div>
    <div class="top-item"><div><div class="label">Price per share</div><div class="meta">Latest snapshot</div></div><div>${metrics.pricePerShare !== null ? formatCurrency(metrics.pricePerShare) : '—'}</div></div>
  `;
  elements.topIncome.innerHTML = `
    <div class="top-item"><div><div class="label">Contribution</div><div class="meta">${formatMonthLabelFromKey(monthKey)}</div></div><div>${formatCurrency(contribution)}</div></div>
    <div class="top-item"><div><div class="label">Market result</div><div class="meta">Change excluding contribution</div></div><div>${formatSignedCurrency(marketResult)}</div></div>
    <div class="top-item"><div><div class="label">Total change</div><div class="meta">${metrics.netPercent !== null ? formatPercent(metrics.netPercent) : '—'}</div></div><div>${formatSignedCurrency(totalChange)}</div></div>
  `;
}

function renderAnalysis() {
  if (!elements.expensePie || !elements.expenseLegend) return;
  const isDepot = state.currentAccount?.includes('depot');
  const setAnalysisLabels = (labels) => {
    labels.forEach(([titleKey, subtitleKey, title, subtitle]) => {
      if (elements[titleKey]) elements[titleKey].textContent = title;
      if (elements[subtitleKey]) elements[subtitleKey].textContent = subtitle;
    });
  };
  if (isDepot && state.monthFilter !== 'all') {
    if (elements.analysisView) elements.analysisView.classList.add('depot-analysis');
    setAnalysisLabels([
      ['analysisCard1Title', 'analysisCard1Subtitle', 'Monthly Performance', 'Contribution vs market result'],
      ['analysisCard2Title', 'analysisCard2Subtitle', 'Portfolio Value', 'Opening vs closing balance'],
      ['analysisCard3Title', 'analysisCard3Subtitle', 'Performance Bridge', 'Contribution, market result, total change'],
      ['analysisCard4Title', 'analysisCard4Subtitle', 'Depot Trend', 'Last 6 months'],
      ['analysisCard5Title', 'analysisCard5Subtitle', 'Position', 'Latest holding details'],
      ['analysisCard6Title', 'analysisCard6Subtitle', 'Monthly Details', 'Selected month metrics']
    ]);
    renderDepotAnalysis();
    return;
  }
  if (elements.analysisView) elements.analysisView.classList.remove('depot-analysis');
  setAnalysisLabels([
    ['analysisCard1Title', 'analysisCard1Subtitle', 'Expense Tags', 'Fixed vs Variable vs Saving (selected month)'],
    ['analysisCard2Title', 'analysisCard2Subtitle', 'Expense by Category', 'Top categories (selected month)'],
    ['analysisCard3Title', 'analysisCard3Subtitle', 'Income vs Expense', 'Stacked by tags (selected month)'],
    ['analysisCard4Title', 'analysisCard4Subtitle', 'Net Trend', 'Last 6 months'],
    ['analysisCard5Title', 'analysisCard5Subtitle', 'Top Expenses', 'Largest 5 (selected month)'],
    ['analysisCard6Title', 'analysisCard6Subtitle', 'Top Income', 'Largest 5 (selected month)']
  ]);
  const rows = state.data.transactions.filter((tx) => {
    if (state.currentAccount && tx.account !== state.currentAccount) return false;
    if (!txMatchesActiveMonthScope(tx)) return false;
    return true;
  });
  const byMonth = new Map();
  state.data.transactions.forEach((tx) => {
    if (state.currentAccount && tx.account !== state.currentAccount) return;
    const key = getMonthKey(tx.bookingDate);
    if (!key) return;
    if (state.monthFilter === 'all') {
      const activeYear = getActiveTabsYear();
      if (!key.startsWith(`${activeYear}-`)) return;
    }
    const entry = byMonth.get(key) || { income: 0, expense: 0 };
    if (tx.amount >= 0) entry.income += tx.amount;
    else entry.expense += Math.abs(tx.amount);
    byMonth.set(key, entry);
  });
  const totals = { Fixed: 0, Variable: 0, Saving: 0 };
  const incomeTotals = { Fixed: 0, Variable: 0 };
  rows.forEach((tx) => {
    const tag = tx.tag || 'Variable';
    if (tx.amount >= 0) {
      if (tag === 'Saving') return;
      incomeTotals[tag] = (incomeTotals[tag] || 0) + tx.amount;
      return;
    }
    totals[tag] = (totals[tag] || 0) + Math.abs(tx.amount);
  });
  const sum = Object.values(totals).reduce((a, b) => a + b, 0);
  renderExpenseTagOverview(elements.expensePie, elements.expenseLegend, elements.analysisTotal, totals);
  renderExpenseCategoryOverview(elements.categoryBars, rows);

  if (elements.incomeOutcomeBars) {
    const outcomeSum = sum;
    const incomeSum = Object.values(incomeTotals).reduce((a, b) => a + b, 0);
    const maxVal = Math.max(outcomeSum, incomeSum, 1);
    const scale = 120 / maxVal;
    const barWidth = 70;
    const xIncome = 40;
    const xOutcome = 145;
    const xDelta = 258;
    const deltaWidth = 52;
    const baseY = 140;
    const incomeColor = '#4f7c99';
    const outcomeSegments = [
      { label: 'Fixed', value: totals.Fixed || 0, color: EXPENSE_TAG_COLORS.Fixed },
      { label: 'Variable', value: totals.Variable || 0, color: EXPENSE_TAG_COLORS.Variable },
      { label: 'Saving', value: totals.Saving || 0, color: EXPENSE_TAG_COLORS.Saving }
    ];
    const incomeSegments = [
      { label: 'Income', value: incomeSum, color: incomeColor }
    ];
    const drawStack = (x, segments) => {
      let y = baseY;
      return segments
        .filter((s) => s.value > 0)
        .map((s) => {
          const h = s.value * scale;
          y -= h;
          return `<rect x="${x}" y="${y}" width="${barWidth}" height="${h}" rx="6" fill="${s.color}"></rect>`;
        })
        .join('');
    };
    const diff = incomeSum - outcomeSum;
    let diffRect = '';
    let diffLabel = '';
    if (diff !== 0) {
      const h = Math.abs(diff) * scale;
      const yTopOutcome = baseY - outcomeSum * scale;
      const yTopIncome = baseY - incomeSum * scale;
      const y = Math.min(yTopOutcome, yTopIncome);
      const color = diff > 0 ? '#1f6b49' : '#b03a2e';
      diffRect = `<rect x="${xDelta}" y="${y}" width="${deltaWidth}" height="${h}" rx="6" fill="${color}" opacity="0.75"></rect>`;
      diffLabel = `<text x="${xDelta + deltaWidth / 2}" y="${Math.max(14, y - 6)}" text-anchor="middle" font-size="11" fill="${color}">${diff > 0 ? 'Surplus' : 'Deficit'} ${formatCurrency(Math.abs(diff))}</text>`;
    }
    setSvgMarkup(elements.incomeOutcomeBars, `
      <line x1="20" y1="${baseY}" x2="340" y2="${baseY}" stroke="#e6ddcf" stroke-width="2" />
      ${drawStack(xIncome, incomeSegments)}
      ${drawStack(xOutcome, outcomeSegments)}
      ${diffRect}
      ${diffLabel}
      <text x="${xIncome + barWidth / 2}" y="155" text-anchor="middle" font-size="12" fill="#6b6e76">Income</text>
      <text x="${xOutcome + barWidth / 2}" y="155" text-anchor="middle" font-size="12" fill="#6b6e76">Outcome</text>
      <text x="${xDelta + deltaWidth / 2}" y="155" text-anchor="middle" font-size="12" fill="#6b6e76">${diff >= 0 ? 'Surplus' : 'Deficit'}</text>
    `);
    if (elements.barLegend) {
      const legendItems = [
        { label: 'Income', color: incomeColor },
        { label: 'Fixed', color: EXPENSE_TAG_COLORS.Fixed },
        { label: 'Variable', color: EXPENSE_TAG_COLORS.Variable },
        { label: 'Saving', color: EXPENSE_TAG_COLORS.Saving },
        { label: 'Surplus', color: '#1f6b49' },
        { label: 'Deficit', color: '#b03a2e' }
      ];
      elements.barLegend.innerHTML = legendItems
        .map((l) => `<div class="legend-item"><span class="legend-swatch" style="background:${l.color}"></span>${l.label}</div>`)
        .join('');
    }
  }

  if (elements.netTrend) {
    const keys = Array.from(byMonth.keys()).sort();
    const lastSix = keys.slice(-6);
    const points = lastSix.map((k) => {
      const entry = byMonth.get(k);
      return { key: k, net: (entry?.income || 0) - (entry?.expense || 0) };
    });
    const maxAbs = Math.max(...points.map((p) => Math.abs(p.net)), 1);
    const chartW = 380;
    const chartH = 120;
    const padding = 20;
    const step = points.length > 1 ? chartW / (points.length - 1) : chartW;
    const coords = points.map((p, i) => {
      const x = padding + i * step;
      const y = padding + (chartH / 2) - (p.net / maxAbs) * (chartH / 2 - 10);
      return { ...p, x, y };
    });
    const path = coords.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ');
    setSvgMarkup(elements.netTrend, `
      <line x1="${padding}" y1="${padding + chartH / 2}" x2="${padding + chartW}" y2="${padding + chartH / 2}" stroke="#e6ddcf" />
      <path d="${path}" fill="none" stroke="#1f4b3f" stroke-width="2" />
      ${coords
        .map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3" fill="#1f4b3f"></circle>`)
        .join('')}
      ${coords
        .map((p, i) => {
          const label = `${MONTHS[Number(p.key.split('-')[1]) - 1].slice(0, 3)}`;
          return `<text x="${p.x}" y="${padding + chartH + 12}" font-size="11" text-anchor="middle" fill="#6b6e76">${label}</text>`;
        })
        .join('')}
    `);
  }

  if (elements.topExpenses) {
    const top = rows.filter((t) => t.amount < 0)
      .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))
      .slice(0, 5);
    elements.topExpenses.innerHTML = top
      .map((t) => `
        <div class="top-item">
          <div>
            <div class="label">${t.description}</div>
            <div class="meta">${t.bookingDate} · ${t.category || 'Other'}</div>
          </div>
          <div>${formatCurrency(t.amount)}</div>
        </div>
      `)
      .join('');
  }

  if (elements.topIncome) {
    const top = rows.filter((t) => t.amount > 0)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
    elements.topIncome.innerHTML = top
      .map((t) => `
        <div class="top-item">
          <div>
            <div class="label">${t.description}</div>
            <div class="meta">${t.bookingDate} · ${t.category || 'Income'}</div>
          </div>
          <div>${formatCurrency(t.amount)}</div>
        </div>
      `)
      .join('');
  }
}


function collectYears() {
  const years = new Set();
  state.data.transactions.forEach((tx) => {
    if (state.currentAccount && tx.account !== state.currentAccount) return;
    const key = getMonthKey(tx.bookingDate);
    if (!key) return;
    years.add(key.split('-')[0]);
  });
  (state.data.balances || []).forEach((balance) => {
    if (state.currentAccount && balance.account !== state.currentAccount) return;
    const key = String(balance.monthKey || '');
    if (!key) return;
    years.add(key.split('-')[0]);
  });
  (state.data.summaries || []).forEach((summary) => {
    if (state.currentAccount && summary.account !== state.currentAccount) return;
    const key = String(summary.monthKey || '');
    if (!key) return;
    years.add(key.split('-')[0]);
  });
  return Array.from(years).sort();
}

function renderYearAnalysis() {
  if (!elements.yearTabs || !elements.yearSummary || !elements.yearTrend) return;
  const isDepot = state.currentAccount?.includes('depot');

  const years = collectYears();
  elements.yearTabs.innerHTML = '';

  if (years.length === 0) {
    elements.yearSummary.innerHTML = '<div class="legend-item">No yearly data yet.</div>';
    setSvgMarkup(elements.yearTrend, '');
    setSvgMarkup(elements.yearClosingBalances, '');
    setSvgMarkup(elements.yearTagCompare, '');
    if (elements.yearTagCompareLegend) elements.yearTagCompareLegend.innerHTML = '';
    if (elements.yearCompareInsight) elements.yearCompareInsight.innerHTML = '';
    return;
  }

  const monthYear = state.monthFilter !== 'all' ? state.monthFilter.split('-')[0] : null;
  if (state.yearFilter === 'all' || !years.includes(state.yearFilter)) {
    state.yearFilter = monthYear && years.includes(monthYear) ? monthYear : years[years.length - 1];
  }

  years.forEach((year) => {
    const tab = document.createElement('button');
    tab.className = `tab ${state.yearFilter === year ? 'active' : ''}`;
    tab.textContent = year;
    tab.addEventListener('click', () => {
      state.yearFilter = year;
      state.yearCompareA = null;
      state.yearCompareB = null;
      renderYearAnalysis();
    });
    elements.yearTabs.appendChild(tab);
  });

  const rows = state.data.transactions.filter((tx) => {
    if (state.currentAccount && tx.account !== state.currentAccount) return false;
    const key = getMonthKey(tx.bookingDate);
    if (!key) return false;
    return key.startsWith(`${state.yearFilter}-`);
  });
  const yearSummaries = (state.data.summaries || []).filter((summary) => {
    if (state.currentAccount && summary.account !== state.currentAccount) return false;
    return String(summary.monthKey || '').startsWith(`${state.yearFilter}-`);
  });

  const totals = rows.reduce((acc, tx) => {
    if (tx.amount >= 0) acc.income += tx.amount;
    else acc.expense += Math.abs(tx.amount);
    return acc;
  }, { income: 0, expense: 0 });

  const expenseTags = { Fixed: 0, Variable: 0, Saving: 0 };
  const balances = (state.data.balances || []).filter((b) => {
    if (state.currentAccount && b.account !== state.currentAccount) return false;
    return String(b.monthKey || '').startsWith(`${state.yearFilter}-`);
  });
  const allAccountBalances = (state.data.balances || []).filter((b) => !state.currentAccount || b.account === state.currentAccount);
  const accountMonthTotals = getAccountMonthTotalsByMonth(state.currentAccount);
  const accountMonthMetricsCache = new Map();
  if (!isDepot) {
    rows.forEach((tx) => {
      if (tx.amount >= 0) return;
      const tag = tx.tag || 'Variable';
      expenseTags[tag] = (expenseTags[tag] || 0) + Math.abs(tx.amount);
    });
  }
  renderExpenseTagOverview(
    elements.yearExpensePie,
    elements.yearExpenseLegend,
    elements.yearExpenseTotal,
    expenseTags
  );
  renderExpenseCategoryOverview(elements.yearCategoryBars, rows);

  const monthsInYear = collectMonths().filter((key) => key.startsWith(`${state.yearFilter}-`)).sort();
  const depotMonthMetrics = isDepot
    ? new Map(monthsInYear.map((monthKey) => [
        monthKey,
        getDepotMonthMetrics(state.currentAccount, monthKey, state.data.balances || [], state.data.summaries || [])
      ]))
    : new Map();

  let summaryIncome = totals.income;
  let summaryExpense = totals.expense;
  let summaryNet = totals.income - totals.expense;
  if (isDepot) {
    summaryIncome = monthsInYear.reduce((acc, monthKey) => acc + (depotMonthMetrics.get(monthKey)?.income || 0), 0);
    summaryExpense = monthsInYear.reduce((acc, monthKey) => acc + (depotMonthMetrics.get(monthKey)?.expense || 0), 0);
    summaryNet = monthsInYear.reduce((acc, monthKey) => acc + (depotMonthMetrics.get(monthKey)?.net || 0), 0);
  }
  const monthsCount = monthsInYear.length || 1;
  const averageIncome = summaryIncome / monthsCount;
  const averageExpense = summaryExpense / monthsCount;
  const averageNet = summaryNet / monthsCount;
  const averageFixed = (expenseTags.Fixed || 0) / monthsCount;
  const averageVariable = (expenseTags.Variable || 0) / monthsCount;
  const averageSaving = (expenseTags.Saving || 0) / monthsCount;
  const latestMonth = monthsInYear[monthsInYear.length - 1] || null;
  const previousMonth = monthsInYear.length > 1 ? monthsInYear[monthsInYear.length - 2] : latestMonth;
  const latestDepotMetrics = isDepot && latestMonth ? depotMonthMetrics.get(latestMonth) : null;
  const sharesLine = isDepot ? `<div class="legend-item">Shares: ${latestDepotMetrics?.shares !== null && latestDepotMetrics?.shares !== undefined ? String(Number(latestDepotMetrics.shares.toFixed ? latestDepotMetrics.shares.toFixed(4) : latestDepotMetrics.shares)).replace('.', ',') : '—'}</div>` : '';
  const priceLine = isDepot ? `<div class="legend-item">Price/share: ${latestDepotMetrics?.pricePerShare !== null && latestDepotMetrics?.pricePerShare !== undefined ? formatCurrency(latestDepotMetrics.pricePerShare) : '—'}</div>` : '';
  elements.yearSummary.innerHTML = `
    <div class="legend-item"><strong>${state.yearFilter}</strong></div>
    <div class="legend-item">Months with data: ${monthsInYear.length}</div>
    <div class="legend-item">Income: ${formatCurrency(summaryIncome)}</div>
    <div class="legend-item">Expense: ${formatCurrency(summaryExpense)}</div>
    <div class="legend-item">Net: ${formatCurrency(summaryNet)}</div>
    <div class="legend-item">Fixed: ${formatCurrency(expenseTags.Fixed || 0)}</div>
    <div class="legend-item">Variable: ${formatCurrency(expenseTags.Variable || 0)}</div>
    <div class="legend-item">Saving: ${formatCurrency(expenseTags.Saving || 0)}</div>
    ${sharesLine}
    ${priceLine}
    <div class="legend-item"><strong>Monthly average</strong></div>
    <div class="legend-item">Income avg: ${formatCurrency(averageIncome)}</div>
    <div class="legend-item">Expense avg: ${formatCurrency(averageExpense)}</div>
    <div class="legend-item">Net avg: ${formatCurrency(averageNet)}</div>
    <div class="legend-item">Fixed avg: ${formatCurrency(averageFixed)}</div>
    <div class="legend-item">Variable avg: ${formatCurrency(averageVariable)}</div>
    <div class="legend-item">Saving avg: ${formatCurrency(averageSaving)}</div>
  `;
  if (!state.yearCompareA || !monthsInYear.includes(state.yearCompareA)) {
    state.yearCompareA = latestMonth;
  }
  if (!state.yearCompareB || !monthsInYear.includes(state.yearCompareB) || state.yearCompareB === state.yearCompareA) {
    state.yearCompareB = previousMonth;
  }

  const syncCompareSelect = (el, value, setter) => {
    if (!el) return;
    el.innerHTML = monthsInYear
      .map((key) => `<option value="${key}" ${value === key ? 'selected' : ''}>${formatMonthLabelFromKey(key)}</option>`)
      .join('');
    if (el.dataset.bound === '1') return;
    el.dataset.bound = '1';
    el.addEventListener('change', (event) => {
      setter(event.target.value);
      renderYearAnalysis();
    });
  };

  syncCompareSelect(elements.yearCompareA, state.yearCompareA, (v) => {
    state.yearCompareA = v;
    if (state.yearCompareB === v && monthsInYear.length > 1) {
      const alt = monthsInYear.find((m) => m !== v);
      if (alt) state.yearCompareB = alt;
    }
  });
  syncCompareSelect(elements.yearCompareB, state.yearCompareB, (v) => {
    state.yearCompareB = v;
    if (state.yearCompareA === v && monthsInYear.length > 1) {
      const alt = monthsInYear.find((m) => m !== v);
      if (alt) state.yearCompareA = alt;
    }
  });

  const byMonth = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    income: 0,
    expense: 0,
    net: 0
  }));

  rows.forEach((tx) => {
    const parts = (tx.bookingDate || '').split('.');
    if (parts.length !== 3) return;
    const month = Number(parts[1]);
    if (!month || month < 1 || month > 12) return;
    const bucket = byMonth[month - 1];
    if (tx.amount >= 0) bucket.income += tx.amount;
    else bucket.expense += Math.abs(tx.amount);
    bucket.net = bucket.income - bucket.expense;
  });
  if (!isDepot) {
    monthsInYear.forEach((monthKey) => {
      const month = Number(String(monthKey || '').split('-')[1]);
      if (!month || month < 1 || month > 12) return;
      const metrics = getAccountMonthDisplayMetrics(
        state.currentAccount,
        monthKey,
        allAccountBalances,
        accountMonthTotals,
        accountMonthMetricsCache
      );
      if (metrics.opening !== null && metrics.opening !== undefined && metrics.closing !== null && metrics.closing !== undefined) {
        byMonth[month - 1].net = metrics.closing - metrics.opening;
      }
    });
  }
  if (isDepot) {
    monthsInYear.forEach((monthKey) => {
      const month = Number(String(monthKey || '').split('-')[1]);
      if (!month || month < 1 || month > 12) return;
      const bucket = byMonth[month - 1];
      const metrics = depotMonthMetrics.get(monthKey) || { income: 0, expense: 0, net: 0 };
      bucket.income = metrics.income || 0;
      bucket.expense = metrics.expense || 0;
      bucket.net = metrics.net || 0;
    });
  }

  const rawMaxAbs = Math.max(...byMonth.map((m) => Math.abs(finiteNumber(m.net))), 1);
  const axisStep = niceAxisStep(rawMaxAbs);
  const maxAbs = Math.max(axisStep, Math.ceil(rawMaxAbs / axisStep) * axisStep);
  const baseY = 112;
  const chartH = 90;
  const barW = 12;
  const gap = 13;
  const startX = 86;
  const gridLeft = 78;
  const gridRight = 396;
  const tickValues = [];
  for (let value = maxAbs; value >= -maxAbs; value -= axisStep) {
    tickValues.push(value);
  }

  const bars = byMonth.map((m, i) => {
    const net = finiteNumber(m.net);
    const hasValue = Math.abs(net) >= 0.005;
    const h = hasValue ? Math.max(2, Math.abs(net) / maxAbs * chartH) : 0;
    const x = startX + i * (barW + gap);
    const y = net >= 0 ? baseY - h : baseY;
    const color = net >= 0 ? '#1f6b49' : '#b03a2e';
    const label = MONTHS[i].slice(0, 3);
    return `
      <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="${color}"></rect>
      <text x="${x + barW / 2}" y="174" text-anchor="middle" font-size="10" font-weight="600" fill="#6b6e76">${label}</text>
    `;
  }).join('');

  const gridLines = tickValues.map((value) => {
    const y = baseY - (value / maxAbs) * chartH;
    const isZero = Math.abs(value) < 0.005;
    return `
      <line x1="${gridLeft}" y1="${y}" x2="${gridRight}" y2="${y}" stroke="${isZero ? '#dccfbf' : '#eee4d6'}" stroke-width="${isZero ? 2 : 1}"></line>
      <text x="${gridLeft - 12}" y="${y + 4}" text-anchor="end" font-size="10" font-weight="700" fill="#525862">${formatAxisCurrency(value)}</text>
    `;
  }).join('');

  setSvgMarkup(elements.yearTrend, `
    ${gridLines}
    ${bars}
  `);
  if (elements.yearNetList) {
    const netLines = byMonth
      .filter((m) => Math.abs(m.net) >= 0.005)
      .map((m) => `
        <div class="legend-item">
          <span>${MONTHS[m.month - 1]}</span>
          <strong>${formatCurrency(m.net)}</strong>
        </div>
      `)
      .join('');
    elements.yearNetList.innerHTML = netLines || '<div class="legend-item">No net values yet.</div>';
  }
  if (elements.yearNetTotal) {
    elements.yearNetTotal.innerHTML = `
      <div class="headline">Total Net ${state.yearFilter}</div>
      <div class="line">${formatCurrency(summaryNet)}</div>
    `;
  }

  if (elements.yearClosingBalances) {
    const byBalanceMonth = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      closing: null
    }));

    balances.forEach((balance) => {
      const month = Number(String(balance.monthKey || '').split('-')[1]);
      if (!month || month < 1 || month > 12) return;
      const closing = balance.closingBalanceOverride ?? balance.closingBalance ?? null;
      byBalanceMonth[month - 1].closing = closing === null || closing === undefined ? null : finiteNumber(closing, null);
    });

    const maxClosing = Math.max(
      ...byBalanceMonth.map((m) => (m.closing !== null && m.closing !== undefined ? m.closing : 0)),
      1
    );
    const closingAxisStep = 2000;
    const closingAxisMax = Math.max(closingAxisStep, Math.ceil(maxClosing / closingAxisStep) * closingAxisStep);
    const closingBaseY = 146;
    const closingChartH = 96;
    const closingBarW = 12;
    const closingGap = 14;
    const closingStartX = 50;
    const closingGridLeft = 48;
    const closingGridRight = 388;

    const valuePositions = byBalanceMonth.map((m, i) => {
      if (m.closing === null || m.closing === undefined) return null;
      const h = Math.max(2, (m.closing / maxClosing) * closingChartH);
      return {
        index: i,
        h,
        y: closingBaseY - h
      };
    });

    const closingBars = byBalanceMonth.map((m, i) => {
      const x = closingStartX + i * (closingBarW + closingGap);
      const label = MONTHS[i].slice(0, 3);
      if (m.closing === null || m.closing === undefined) {
        return `
          <rect x="${x}" y="${closingBaseY - 2}" width="${closingBarW}" height="2" rx="1" fill="#d8cfbf"></rect>
          <text x="${x + closingBarW / 2}" y="174" text-anchor="middle" font-size="10" font-weight="600" fill="#6b6e76">${label}</text>
        `;
      }
      const h = Math.max(2, (m.closing / closingAxisMax) * closingChartH);
      const y = closingBaseY - h;
      return `
        <rect x="${x}" y="${y}" width="${closingBarW}" height="${h}" rx="4" fill="#1f4b3f"></rect>
        <text x="${x + closingBarW / 2}" y="174" text-anchor="middle" font-size="10" font-weight="600" fill="#6b6e76">${label}</text>
      `;
    }).join('');

    const closingTickValues = [];
    for (let value = closingAxisMax; value >= 0; value -= closingAxisStep) {
      closingTickValues.push(value);
    }
    const closingGrid = closingTickValues.map((value) => {
      const y = closingBaseY - (value / closingAxisMax) * closingChartH;
      const isZero = value === 0;
      return `
        <line x1="${closingGridLeft}" y1="${y}" x2="${closingGridRight}" y2="${y}" stroke="${isZero ? '#dccfbf' : '#eee4d6'}" stroke-width="${isZero ? 2 : 1}"></line>
        <text x="${closingGridLeft - 8}" y="${y + 4}" text-anchor="end" font-size="10" font-weight="600" fill="#8b8f97">${formatAxisCurrency(value)}</text>
      `;
    }).join('');

    setSvgMarkup(elements.yearClosingBalances, `
      ${closingGrid}
      ${closingBars}
    `);
    if (elements.yearClosingBalanceList) {
      const balanceLines = byBalanceMonth
        .filter((m) => m.closing !== null && m.closing !== undefined)
        .map((m) => `
          <div class="legend-item">
            <span>${MONTHS[m.month - 1]}</span>
            <strong>${formatCurrency(m.closing)}</strong>
          </div>
        `)
        .join('');
      elements.yearClosingBalanceList.innerHTML = balanceLines || '<div class="legend-item">No closing balances yet.</div>';
    }
    if (elements.yearClosingBalanceTotal) {
      const latestClosing = byBalanceMonth
        .filter((m) => m.closing !== null && m.closing !== undefined)
        .map((m) => m.closing)
        .at(-1);
      elements.yearClosingBalanceTotal.innerHTML = latestClosing !== undefined
        ? `
          <div class="headline">Closing Balance ${state.yearFilter}</div>
          <div class="line">${formatCurrency(latestClosing)}</div>
        `
        : '<div class="headline">Closing Balance</div><div class="line">—</div>';
    }
  }

  const totalsForMonth = (monthKey) => {
    const out = { Fixed: 0, Variable: 0, Saving: 0 };
    if (!monthKey) return out;
    rows.forEach((tx) => {
      if (tx.amount >= 0) return;
      if (getMonthKey(tx.bookingDate) !== monthKey) return;
      const tag = tx.tag || 'Variable';
      out[tag] = (out[tag] || 0) + Math.abs(tx.amount);
    });
    return out;
  };

  const breakdownForMonth = (monthKey) => {
    const out = { Fixed: {}, Variable: {}, Saving: {} };
    if (!monthKey) return out;
    rows.forEach((tx) => {
      if (tx.amount >= 0) return;
      if (getMonthKey(tx.bookingDate) !== monthKey) return;
      const tag = tx.tag || 'Variable';
      const bucket = out[tag] || out.Variable;
      const category = tx.category || 'Other';
      bucket[category] = (bucket[category] || 0) + Math.abs(tx.amount);
    });
    return out;
  };

  const compareA = isDepot ? { Fixed: 0, Variable: 0, Saving: 0 } : totalsForMonth(state.yearCompareA);
  const compareB = isDepot ? { Fixed: 0, Variable: 0, Saving: 0 } : totalsForMonth(state.yearCompareB);
  const breakdownA = isDepot ? { Fixed: {}, Variable: {}, Saving: {} } : breakdownForMonth(state.yearCompareA);
  const breakdownB = isDepot ? { Fixed: {}, Variable: {}, Saving: {} } : breakdownForMonth(state.yearCompareB);

  if (elements.yearTagCompare) {
    if (isDepot) {
      const sortedMonths = monthsInYear;
      const safeA = depotMonthMetrics.get(state.yearCompareA) || { net: 0 };
      const safeB = depotMonthMetrics.get(state.yearCompareB) || { net: 0 };
      const netA = safeA.net || 0;
      const netB = safeB.net || 0;
      const maxVal = Math.max(Math.abs(netA), Math.abs(netB), 1);
      const chartBaseY = 176;
      const chartHeight = 112;
      const barWidth = 54;
      const xA = 106;
      const xB = 246;
      const heightA = Math.max(2, (Math.abs(netA) / maxVal) * chartHeight);
      const heightB = Math.max(2, (Math.abs(netB) / maxVal) * chartHeight);
      const yA = netA >= 0 ? chartBaseY - heightA : chartBaseY;
      const yB = netB >= 0 ? chartBaseY - heightB : chartBaseY;
      const colorA = '#1f4b3f';
      const colorB = '#d97b5d';
      setSvgMarkup(elements.yearTagCompare, `
        <line x1="20" y1="${chartBaseY}" x2="400" y2="${chartBaseY}" stroke="#e6ddcf" stroke-width="2" />
        <rect x="${xA}" y="${yA}" width="${barWidth}" height="${heightA}" rx="6" fill="${colorA}"></rect>
        <rect x="${xB}" y="${yB}" width="${barWidth}" height="${heightB}" rx="6" fill="${colorB}"></rect>
        <text x="${xA + barWidth / 2}" y="${Math.max(20, yA - 8)}" text-anchor="middle" font-size="13" font-weight="700" fill="${colorA}">${formatCurrency(netA)}</text>
        <text x="${xB + barWidth / 2}" y="${Math.max(20, yB - 8)}" text-anchor="middle" font-size="13" font-weight="700" fill="${colorB}">${formatCurrency(netB)}</text>
        <text x="${xA + barWidth / 2}" y="210" text-anchor="middle" font-size="12" font-weight="600" fill="#6b6e76">${formatMonthLabelFromKey(state.yearCompareA, true)}</text>
        <text x="${xB + barWidth / 2}" y="210" text-anchor="middle" font-size="12" font-weight="600" fill="#6b6e76">${formatMonthLabelFromKey(state.yearCompareB, true)}</text>
      `);
      if (elements.yearTagCompareLegend) {
        elements.yearTagCompareLegend.innerHTML = `
          <div class="legend-item"><span class="legend-swatch" style="background:${colorA}"></span>${formatMonthLabelFromKey(state.yearCompareA)}</div>
          <div class="legend-item"><span class="legend-swatch" style="background:${colorB}"></span>${formatMonthLabelFromKey(state.yearCompareB)}</div>
        `;
      }
      if (elements.yearCompareInsight) {
        const delta = netA - netB;
        elements.yearCompareInsight.innerHTML = `
          <div class="headline">${formatMonthLabelFromKey(state.yearCompareA)} vs ${formatMonthLabelFromKey(state.yearCompareB)}</div>
          <div class="line">Net difference: ${formatSignedCurrency(delta)}.</div>
        `;
      }
      return;
    }

    const tags = ['Fixed', 'Variable', 'Saving'];
    const maxVal = Math.max(
      ...tags.map((tag) => compareA[tag] || 0),
      ...tags.map((tag) => compareB[tag] || 0),
      1
    );
    const chartBaseY = 176;
    const chartHeight = 112;
    const groupStart = 88;
    const groupGap = 116;
    const singleBarW = 24;
    const colorA = '#1f4b3f';
    const colorB = '#d97b5d';
    const gridX1 = 48;
    const gridX2 = 400;
    const tickFractions = [0, 0.25, 0.5, 0.75, 1];
    const grid = tickFractions.map((fraction) => {
      const y = chartBaseY - (fraction * chartHeight);
      const value = maxVal * fraction;
      return `
        <line x1="${gridX1}" y1="${y}" x2="${gridX2}" y2="${y}" stroke="#eee4d6" stroke-width="1"></line>
        <text x="${gridX1 - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="#8b8f97">${formatCurrency(value)}</text>
      `;
    }).join('');

    const rects = tags.map((tag, index) => {
      const center = groupStart + index * groupGap;
      const valueA = compareA[tag] || 0;
      const valueB = compareB[tag] || 0;
      const hA = valueA > 0 ? (valueA / maxVal) * chartHeight : 0;
      const hB = valueB > 0 ? (valueB / maxVal) * chartHeight : 0;
      const xA = center - 28;
      const xB = center + 4;
      const yA = chartBaseY - hA;
      const yB = chartBaseY - hB;
      return `
        <rect x="${xA}" y="${yA}" width="${singleBarW}" height="${Math.max(0, hA)}" rx="4" fill="${colorA}"></rect>
        <rect x="${xB}" y="${yB}" width="${singleBarW}" height="${Math.max(0, hB)}" rx="4" fill="${colorB}"></rect>
        <text x="${center}" y="210" text-anchor="middle" font-size="11" fill="#6b6e76">${tag}</text>
      `;
    }).join('');

    setSvgMarkup(elements.yearTagCompare, `
      ${grid}
      <line x1="${gridX1}" y1="${chartBaseY}" x2="${gridX2}" y2="${chartBaseY}" stroke="#dccfbf" stroke-width="2" />
      ${rects}
    `);

    if (elements.yearTagCompareLegend) {
      elements.yearTagCompareLegend.innerHTML = `
        <div class="legend-item"><span class="legend-swatch" style="background:${colorA}"></span>${formatMonthLabelFromKey(state.yearCompareA, true)}</div>
        <div class="legend-item"><span class="legend-swatch" style="background:${colorB}"></span>${formatMonthLabelFromKey(state.yearCompareB, true)}</div>
      `;
    }

    if (elements.yearCompareInsight) {
      const tags = ['Fixed', 'Variable', 'Saving'];
      const monthALabel = formatMonthLabelFromKey(state.yearCompareA);
      const monthBLabel = formatMonthLabelFromKey(state.yearCompareB);
      const totalA = tags.reduce((acc, tag) => acc + (compareA[tag] || 0), 0);
      const totalB = tags.reduce((acc, tag) => acc + (compareB[tag] || 0), 0);
      const totalDelta = totalA - totalB;
      const lines = [];

      if (Math.abs(totalDelta) < 0.01) {
        lines.push(`<div class="headline">${monthALabel} vs ${monthBLabel}: no material change in spending.</div>`);
      } else {
        lines.push(`<div class="headline">${monthALabel} vs ${monthBLabel}: total spending ${totalDelta > 0 ? 'higher' : 'lower'} by ${formatCurrency(Math.abs(totalDelta))}.</div>`);
      }

      tags.forEach((tag) => {
        const delta = (compareA[tag] || 0) - (compareB[tag] || 0);
        const aMap = breakdownA[tag] || {};
        const bMap = breakdownB[tag] || {};
        const categoryKeys = Array.from(new Set([...Object.keys(aMap), ...Object.keys(bMap)]));
        const contributors = categoryKeys
          .map((category) => ({
            category,
            delta: (aMap[category] || 0) - (bMap[category] || 0)
          }))
          .filter((entry) => Math.abs(entry.delta) > 0.01 && (Math.abs(delta) < 0.01 || Math.sign(entry.delta) === Math.sign(delta)))
          .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta))
          .slice(0, 2);

        if (Math.abs(delta) < 0.01) {
          lines.push(`<div class="line">${tag}: unchanged (${formatCurrency(compareA[tag] || 0)}).</div>`);
          return;
        }
        if (contributors.length > 0) {
          const because = contributors
            .map((entry) => `${entry.category} (${formatSignedCurrency(entry.delta)})`)
            .join(', ');
          lines.push(`<div class="line">${tag}: ${formatSignedCurrency(delta)} mainly from ${because}.</div>`);
        } else {
          lines.push(`<div class="line">${tag}: ${formatSignedCurrency(delta)}.</div>`);
        }
      });

      elements.yearCompareInsight.innerHTML = lines.join('');
    }
  }
}

function applyViewState() {
  const view = state.view || 'transactions';
  const viewTabs = document.querySelectorAll('.view-tabs .tab');
  viewTabs.forEach((b) => {
    const isActive = view === 'year-analysis'
      ? b.dataset.view === 'analysis'
      : b.dataset.view === view;
    b.classList.toggle('active', isActive);
  });
  if (elements.transactionsTitle) {
    elements.transactionsTitle.textContent = view === 'analysis' || view === 'year-analysis'
      ? 'Analysis'
      : 'Transactions';
  }
  const showTransactions = view === 'transactions';
  const showAnalysis = view === 'analysis';
  const showYearAnalysis = view === 'year-analysis';
  if (elements.sortFilter) elements.sortFilter.classList.toggle('hidden', !showTransactions);
  if (elements.tagFilter) elements.tagFilter.classList.toggle('hidden', !showTransactions);
  if (elements.analysisView) {
    elements.analysisView.classList.toggle('hidden', !showAnalysis);
    elements.analysisView.style.display = showAnalysis ? '' : 'none';
  }
  if (elements.yearAnalysisView) {
    elements.yearAnalysisView.classList.toggle('hidden', !showYearAnalysis);
    elements.yearAnalysisView.style.display = showYearAnalysis ? '' : 'none';
  }
  if (elements.transactionsView) {
    elements.transactionsView.classList.toggle('hidden', !showTransactions);
    elements.transactionsView.style.display = showTransactions ? '' : 'none';
  }
}

function setActiveView(view) {
  state.view = view;
  applyViewState();
}

function setupViewTabs() {
  const viewTabs = document.querySelectorAll('.view-tabs .tab');
  viewTabs.forEach((btn) => {
    if (btn.dataset.bound === '1') return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', () => {
      if (btn.dataset.view === 'transactions') {
        state.view = 'transactions';
      } else {
        state.view = state.monthFilter === 'all' ? 'year-analysis' : 'analysis';
      }
      renderAll();
    });
  });
}

function renderAll() {
  const isDepot = state.currentAccount?.includes('depot');
  applyViewState();
  if (elements.transactionsSection) {
    elements.transactionsSection.classList.toggle('hidden', false);
    elements.transactionsSection.style.display = '';
  }
  if (elements.categoriesSection) {
    elements.categoriesSection.classList.toggle('hidden', isDepot);
    elements.categoriesSection.style.display = isDepot ? 'none' : '';
  }
  if (elements.summaryMonth) {
    elements.summaryMonth.classList.toggle('hidden', isDepot);
  }
  if (elements.editBalances) {
    elements.editBalances.classList.add('hidden');
  }
  const viewTabsWrap = document.querySelector('.view-tabs');
  const filtersWrap = document.querySelector('.filters');
  if (elements.transactionsTitle) {
    elements.transactionsTitle.textContent = state.view === 'analysis' || state.view === 'year-analysis'
      ? 'Analysis'
      : 'Transactions';
  }
  if (viewTabsWrap) {
    viewTabsWrap.classList.toggle('hidden', isDepot && state.view === 'year-analysis');
  }
  if (filtersWrap) {
    filtersWrap.classList.toggle('hidden', false);
  }
  try {
    renderLastImport();
  } catch (err) {
    console.error('renderLastImport failed', err);
  }
  try {
    renderSummary();
  } catch (err) {
    console.error('renderSummary failed', err);
  }
  try {
    renderCategories();
  } catch (err) {
    console.error('renderCategories failed', err);
  }
  try {
    renderRules();
  } catch (err) {
    console.error('renderRules failed', err);
  }
  try {
    renderMonthTabs();
  } catch (err) {
    console.error('renderMonthTabs failed', err);
  }
  try {
    setupViewTabs();
  } catch (err) {
    console.error('setupViewTabs failed', err);
  }
  try {
    renderTransactions();
  } catch (err) {
    console.error('renderTransactions failed', err);
  }
  try {
    renderAnalysis();
  } catch (err) {
    console.error('renderAnalysis failed', err);
  }
  try {
    renderYearAnalysis();
  } catch (err) {
    console.error('renderYearAnalysis failed', err);
  }
  applyViewState();
}

async function init() {
  state.data = await window.api.loadData();
  state.currentAccount = DEFAULT_START_ACCOUNT;
  state.view = DEFAULT_START_VIEW;
  state.monthFilter = 'all';
  renderAccounts();
  if (state.currentAccount) {
    const unknownOnly = state.data.transactions.length > 0 &&
      state.data.transactions.every((t) => !t.account || t.account === 'unknown');
    if (unknownOnly) {
      state.data = await window.api.assignUnknownAccount(state.currentAccount);
    }
    showMainView();
  } else {
    showAccountView();
  }
}

init();

elements.importBtn.addEventListener('click', async () => {
  if (!state.currentAccount) {
    showAccountView();
    return;
  }
  const filePaths = await window.api.openPdf();
  if (!filePaths || filePaths.length === 0) return;
  for (const filePath of filePaths) {
    // Sequentially import each PDF to merge month data.
    state.data = await window.api.importPdf(filePath, state.currentAccount);
  }
  renderAll();
});

elements.changeAccount.addEventListener('click', () => {
  showAccountView();
});

elements.addCategory.addEventListener('click', async (event) => {
  event.stopPropagation();
  const details = elements.categoriesSection?.querySelector('details');
  if (details) details.open = true;
  if (!state.categoryDraft) {
    state.categoryDraft = { name: '', tag: 'Variable' };
  }
  state.focusCategoryDraft = true;
  renderAll();
});

elements.addRule.addEventListener('click', async (event) => {
  event.stopPropagation();
  const details = elements.categoriesSection?.querySelectorAll('details')?.[1];
  if (details) details.open = true;
  if (!state.ruleDraft) {
    state.ruleDraft = { keyword: '', category: state.data.categories[0] || 'Other' };
  }
  state.focusRuleDraft = true;
  renderAll();
});

elements.search.addEventListener('input', (event) => {
  state.search = event.target.value || '';
  renderTransactions();
  renderAnalysis();
  renderYearAnalysis();
});

if (elements.sortFilter) {
  elements.sortFilter.value = state.sortOrder;
  elements.sortFilter.addEventListener('change', (event) => {
    state.sortOrder = event.target.value || 'newest';
    renderTransactions();
  });
}

if (elements.tagFilter) {
  elements.tagFilter.addEventListener('change', () => {
    renderTransactions();
    renderAnalysis();
    renderYearAnalysis();
  });
}

elements.editBalances?.addEventListener('click', async () => {
  const activeMonth = state.monthFilter === 'all'
    ? pickPreferredMonth(state.currentAccount)
    : state.monthFilter;
  if (!activeMonth) return;
  const balances = state.data.balances || [];
  const balance = balances.find((b) =>
    b.account === state.currentAccount && b.monthKey === activeMonth
  );
  const currentOpening = balance?.openingBalanceOverride ?? balance?.openingBalance ?? '';
  const currentClosing = balance?.closingBalanceOverride ?? balance?.closingBalance ?? '';
  const openingRaw = window.prompt('Opening balance', currentOpening);
  if (openingRaw === null) return;
  const closingRaw = window.prompt('Closing balance', currentClosing);
  if (closingRaw === null) return;
  const toNum = (v) => {
    const cleaned = String(v).replace(/\u00a0/g, ' ').replace('€', '').replace('.', '').replace(',', '.').trim();
    const n = Number.parseFloat(cleaned);
    return Number.isNaN(n) ? null : n;
  };
  const openingVal = toNum(openingRaw);
  const closingVal = toNum(closingRaw);
  state.data = await window.api.saveBalanceOverride(state.currentAccount, activeMonth, openingVal, closingVal);
  renderAll();
});
