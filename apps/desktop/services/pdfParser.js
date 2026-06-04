const fs = require('fs');
const path = require('path');

let pdfjsLibPromise = null;

async function loadPdfJs() {
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = import('pdfjs-dist/legacy/build/pdf.mjs');
  }
  return pdfjsLibPromise;
}


const AMOUNT_RE = /^-?\d{1,3}(?:\.\d{3})*,\d{2}$/;
const DATE_RE = /^\d{2}\.\d{2}\.\d{4}$/;
const DATE_PREFIX_RE = /^(\d{2}\.\d{2}\.\d{4})\s+(.*)$/;
const TRANSACTION_KEYWORDS = [
  'bargeldausz',
  'lastschrift',
  'kartenzahlung',
  'gutschrift',
  'dauerauftrag',
  'überweisung',
  'ueberweisung',
  'buchung',
  'rechnung'
];

const DEFAULT_RULES = [
  { keywords: ['bargeldausz'], category: 'Cash' },
  { keywords: ['dauerauftrag', 'darlehen'], category: 'Real estate' },
  { keywords: ['kfz-steuer', 'kfz steuer'], category: 'Transport' },
  { keywords: ['abonnement', 'mitgliedschaft'], category: 'Subscriptions' },
  { keywords: ['überweisung online', 'ueberweisung online', 'sparplan', 'depot', 'festgeld'], category: 'Saving' },
  { keywords: ['supermarkt', 'lebensmittel', 'metzgerei', 'baeckerei', 'bäckerei', 'getraenke'], category: 'Groceries' },
  { keywords: ['restaurant', 'cafe', 'pizza'], category: 'Dining' },
  { keywords: ['online-shop', 'einzelhandel'], category: 'Shopping' },
  { keywords: ['tankstelle', 'kraftstoff'], category: 'Transport' },
  { keywords: ['mobilfunk', 'strom', 'gas', 'wasser'], category: 'Utilities' },
  { keywords: ['versicherung'], category: 'Insurance' }
];

const DE_MONTHS = {
  januar: '01',
  februar: '02',
  maerz: '03',
  märz: '03',
  april: '04',
  mai: '05',
  juni: '06',
  juli: '07',
  august: '08',
  september: '09',
  oktober: '10',
  november: '11',
  dezember: '12'
};

function monthKeyFromDate(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split('.');
  if (parts.length !== 3) return null;
  const month = parts[1];
  const year = parts[2];
  return `${year}-${month}`;
}

function previousMonthKeyFromDate(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split('.');
  if (parts.length !== 3) return null;
  let month = Number(parts[1]);
  let year = Number(parts[2]);
  if (!month || !year) return null;
  month -= 1;
  if (month === 0) {
    month = 12;
    year -= 1;
  }
  return `${year}-${String(month).padStart(2, '0')}`;
}

function monthEndDateFromKey(monthKey) {
  if (!monthKey) return null;
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return null;
  const lastDay = new Date(year, month, 0).getDate();
  return `${String(lastDay).padStart(2, '0')}.${String(month).padStart(2, '0')}.${year}`;
}

function normalizeAmount(raw) {
  if (!raw) return null;
  const cleaned = raw
    .replace(/\u00a0/g, ' ')
    .replace(/\s*EUR/i, '')
    .replace(/\s*€/i, '')
    .replace(/\s*\+$/i, '')
    .replace(/\./g, '')
    .replace(',', '.')
    .trim();
  const value = Number.parseFloat(cleaned);
  if (Number.isNaN(value)) return null;
  return value;
}

function normalizePercent(raw) {
  if (!raw) return null;
  const cleaned = raw.replace('%', '').replace(',', '.').trim();
  const value = Number.parseFloat(cleaned);
  if (Number.isNaN(value)) return null;
  return value;
}

function normalizePartyName(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9äöüß]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toId(seed) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return `tx_${Math.abs(hash)}`;
}

function applyRules(description, amount, rules, categories) {
  const desc = (description || '').toLowerCase();
  for (const rule of rules) {
    if (!rule.keyword || !rule.category) continue;
    if (desc.includes(rule.keyword.toLowerCase())) {
      return categories.includes(rule.category) ? rule.category : 'Other';
    }
  }
  if (categories.includes('Utilities')) {
    if (desc.includes('drillisch') || desc.includes('mobilfunk')) {
      return 'Utilities';
    }
  }
  if (amount > 0 && categories.includes('Income')) {
    if (
      desc.includes('gutschrift') ||
      desc.includes('lohn') ||
      desc.includes('gehalt') ||
      desc.includes('zahlungseingang') ||
      desc.includes('eingang')
    ) {
      return 'Income';
    }
  }
  for (const rule of DEFAULT_RULES) {
    if (!categories.includes(rule.category)) continue;
    if (rule.keywords.some((k) => desc.includes(k))) {
      return rule.category;
    }
  }
  return null;
}

function parseDepotPositionMetrics(text) {
  const compact = String(text || '').replace(/\s+/g, ' ');
  const sharePatterns = [
    /([\d\.]+,\d+)\s*(?:St[üu]ck|Anteile?)/i,
    /Bestand\s+([\d\.]+,\d+)/i,
    /St[üu]ckzahl\s+([\d\.]+,\d+)/i
  ];
  const pricePatterns = [
    /(?:Bewertungskurs|Kurs|Preis(?:\s+je\s+Anteil)?|Anteilpreis)\s+([\d\.]+,\d{2})\s*EUR/i,
    /([\d\.]+,\d{2})\s*EUR\s*(?:je\s+Anteil|je\s+St[üu]ck)/i
  ];

  let shares = null;
  let pricePerShare = null;

  for (const pattern of sharePatterns) {
    const match = compact.match(pattern);
    if (match?.[1]) {
      shares = Number(String(match[1]).replace(/\./g, '').replace(',', '.'));
      if (!Number.isFinite(shares)) shares = null;
      break;
    }
  }

  for (const pattern of pricePatterns) {
    const match = compact.match(pattern);
    if (match?.[1]) {
      pricePerShare = normalizeAmount(match[1]);
      break;
    }
  }

  return { shares, pricePerShare };
}

function parseDepotCockpit(lines) {
  const text = lines.join('\n');
  if (!/Depot-Cockpit/i.test(text)) return null;

  let standDate = null;
  let monthKey = null;
  const standMatch = text.match(/Stand\s+(\d{1,2})\.\s*([A-Za-zÄÖÜäöüß]+)\s+(\d{4})/);
  if (standMatch) {
    const day = String(standMatch[1]).padStart(2, '0');
    const monthWord = (standMatch[2] || '').toLowerCase();
    const year = standMatch[3];
    const monthNumber = DE_MONTHS[monthWord] || DE_MONTHS[monthWord.replace('ä', 'ae')];
    if (monthNumber) {
      standDate = `${day}.${monthNumber}.${year}`;
      monthKey = previousMonthKeyFromDate(standDate) || `${year}-${monthNumber}`;
    }
  }

  const kaufwertMatch = text.match(/Kaufwert\s+([\d\.]+,\d{2})\s*EUR/i);
  const tageswertMatch = text.match(/Tageswert\s+([\d\.]+,\d{2})\s*EUR/i);
  const gewinnMatch = text.match(/Gewinn und Verlust in EUR\s+(-?[\d\.]+,\d{2})/i);
  const prozentMatch = text.match(/Gewinn und Verlust in Prozent\s+(-?[\d\.]+,\d{2})/i);

  const opening = normalizeAmount(kaufwertMatch?.[1]);
  const closing = normalizeAmount(tageswertMatch?.[1]);
  const gain = normalizeAmount(gewinnMatch?.[1]);
  const gainPercent = normalizePercent(prozentMatch?.[1]);
  const positionMetrics = parseDepotPositionMetrics(text);

  const flat = text.replace(/\s+/g, ' ');
  let ytdOpening = null;
  let ytdClosing = null;
  let ytdPerf = null;
  let ytdIncome = null;
  let ytdExpense = null;
  if (standMatch) {
    const year = standMatch[3];
    const ytdRowRe = new RegExp(
      `${year}\\s+01\\.01\\.${year}\\s+([\\d\\.]+,\\d{2})\\s*EUR\\s+(\\d{2}\\.\\d{2}\\.${year})\\s+([\\d\\.]+,\\d{2})\\s*EUR\\s+(-?[\\d\\.]+,\\d{2})\\s*%`,
      'i'
    );
    const ytdRow = flat.match(ytdRowRe);
    if (ytdRow) {
      ytdOpening = normalizeAmount(ytdRow[1]);
      standDate = ytdRow[2] || standDate;
      ytdClosing = normalizeAmount(ytdRow[3]);
      ytdPerf = normalizePercent(ytdRow[4]);
      monthKey = previousMonthKeyFromDate(standDate) || monthKeyFromDate(standDate) || monthKey;
    }

    const cashflowRe = new RegExp(
      `${year}\\s+([\\d\\.]+,\\d{2})\\s*EUR\\s+([\\d\\.]+,\\d{2})\\s*EUR\\s+([\\d\\.]+,\\d{2})\\s*EUR\\s+(-?[\\d\\.]+,\\d{2})\\s*EUR`,
      'i'
    );
    const cashflowRow = flat.match(cashflowRe);
    if (cashflowRow) {
      ytdIncome = normalizeAmount(cashflowRow[1]);
      ytdExpense = normalizeAmount(cashflowRow[2]);
    }
  }

  const finalOpening = ytdOpening ?? opening;
  const finalClosing = ytdClosing ?? closing;
  const finalNet = (finalOpening !== null && finalClosing !== null)
    ? finalClosing - finalOpening
    : (gain ?? 0);
  const finalPercent = ytdPerf ?? gainPercent;
  const forcedDate = monthEndDateFromKey(monthKey) || standDate;
  const finalIncome = ytdIncome ?? 100;

  if (finalOpening === null && finalClosing === null && finalNet === null) return null;

  return {
    balances: {
      opening: { date: forcedDate, amount: finalOpening },
      closing: { date: forcedDate, amount: finalClosing }
    },
    summary: {
      income: finalIncome,
      expense: ytdExpense ?? 0,
      net: finalNet ?? 0,
      netPercent: finalPercent ?? null
    },
    position: positionMetrics,
    monthKey
  };
}

function parseCsvLine(line, delimiter = ',') {
  const out = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      out.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  out.push(current);
  return out;
}

function snapshotDateFromFilePath(filePath) {
  const matches = [...path.basename(filePath || '').matchAll(/(?:^|_)(20\d{2})(0[1-9]|1[0-2])([0-3]\d)(?=_|\.|$)/g)];
  const match = matches.at(-1);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (
    date.getFullYear() !== Number(match[1]) ||
    date.getMonth() !== Number(match[2]) - 1 ||
    date.getDate() !== Number(match[3])
  ) return null;
  return `${match[3]}.${match[2]}.${match[1]}`;
}

function parseGiroAccountCsv(text, rules = [], categories = []) {
  const rawLines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const headerIndex = rawLines.findIndex((line) =>
    line.includes('Buchungsdatum') && line.includes('Betrag (€)')
  );
  if (headerIndex < 0) return null;

  const header = parseCsvLine(rawLines[headerIndex], ';').map((value) =>
    value.replace(/^\uFEFF/, '').trim()
  );
  const idx = (name) => header.findIndex((value) => value.toLowerCase() === name.toLowerCase());
  const bookingDateIdx = idx('Buchungsdatum');
  const valueDateIdx = idx('Wertstellung');
  const payerIdx = idx('Zahlungspflichtige*r');
  const recipientIdx = idx('Zahlungsempfänger*in');
  const purposeIdx = idx('Verwendungszweck');
  const typeIdx = idx('Umsatztyp');
  const amountIdx = idx('Betrag (€)');
  if (bookingDateIdx < 0 || amountIdx < 0) return null;

  const transactions = rawLines.slice(headerIndex + 1)
    .map((line) => parseCsvLine(line, ';'))
    .map((row) => {
      const bookingDate = normalizeShortDate(row[bookingDateIdx]);
      const amount = normalizeAmount(row[amountIdx]);
      if (!bookingDate || amount === null) return null;
      const payer = String(row[payerIdx] || '').trim();
      const recipient = String(row[recipientIdx] || '').trim();
      const description = [
        row[typeIdx],
        payer,
        recipient,
        row[purposeIdx]
      ].map((value) => String(value || '').trim()).filter(Boolean).join(' ');
      const normalizedPayer = normalizePartyName(payer);
      const normalizedRecipient = normalizePartyName(recipient);
      const isSelfTransfer = amount < 0 &&
        normalizedPayer &&
        normalizedRecipient &&
        normalizedPayer === normalizedRecipient;
      const category = isSelfTransfer
        ? 'Saving'
        : (applyRules(description, amount, rules, categories) || (amount > 0 ? 'Income' : 'Other'));
      return {
        id: toId(`${bookingDate}|${amount}|${description}`),
        bookingDate,
        valueDate: normalizeShortDate(row[valueDateIdx]),
        description,
        amount,
        currency: 'EUR',
        category
      };
    })
    .filter(Boolean);

  if (transactions.length === 0) return null;
  const totals = transactions.reduce((acc, transaction) => {
    if (transaction.amount >= 0) acc.income += transaction.amount;
    else acc.expense += Math.abs(transaction.amount);
    return acc;
  }, { income: 0, expense: 0 });
  return { transactions, totals };
}

function parseDepotCsv(text, filePath = '') {
  const rawLines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (rawLines.length < 2) return null;
  const delimiter = rawLines[0].includes(';') ? ';' : ',';
  const header = parseCsvLine(rawLines[0], delimiter).map((h) => h.replace(/^\uFEFF/, '').trim());
  const rows = rawLines.slice(1).map((line) => parseCsvLine(line, delimiter));
  const idx = (name) => header.findIndex((h) => h.toLowerCase() === name.toLowerCase());

  const createdAtIdx = idx('Datum der Erstellung');
  const entryIdx = idx('Einstiegskurs');
  const priceIdx = idx('Bewertungskurs');
  const qtyIdx = idx('Stückzahl');
  const gainIdx = idx('Absoluter Gewinn');
  const relIdx = idx('Relativer Gewinn');
  const holdingQtyIdx = idx('St_Nom');
  const holdingValueIdx = idx('Wert');
  const holdingCostIdx = idx('Kaufpreis');
  const isHoldingsExport = holdingQtyIdx >= 0 && holdingValueIdx >= 0;

  if (isHoldingsExport) {
    let totalQty = 0;
    let totalValue = 0;
    let totalCost = 0;
    let hasCost = false;
    for (const row of rows) {
      const qty = normalizeAmount(row[holdingQtyIdx]);
      const value = normalizeAmount(row[holdingValueIdx]);
      const cost = normalizeAmount(row[holdingCostIdx]);
      if (qty !== null) totalQty += qty;
      if (value !== null) totalValue += value;
      if (cost !== null) {
        totalCost += cost;
        hasCost = true;
      }
    }
    if (totalQty <= 0 && totalValue <= 0) return null;
    const snapshotDate = snapshotDateFromFilePath(filePath);
    const monthKey = previousMonthKeyFromDate(snapshotDate) || monthKeyFromDate(snapshotDate);
    const forcedDate = monthEndDateFromKey(monthKey) || snapshotDate;
    return {
      balances: {
        opening: { date: forcedDate, amount: hasCost ? totalCost : null },
        closing: { date: forcedDate, amount: totalValue }
      },
      summary: {
        income: 100,
        expense: 0,
        net: hasCost ? totalValue - totalCost : 0,
        netPercent: hasCost && totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : null
      },
      position: {
        shares: totalQty || null,
        pricePerShare: totalQty > 0 ? totalValue / totalQty : null
      },
      monthKey
    };
  }

  if (entryIdx < 0 && priceIdx < 0 && qtyIdx < 0 && gainIdx < 0) return null;

  let totalCost = 0;
  let totalValue = 0;
  let totalGain = 0;
  let totalQty = 0;
  let weightedRel = 0;

  for (const row of rows) {
    const entry = normalizeAmount(row[entryIdx]);
    const price = normalizeAmount(row[priceIdx]);
    const qty = Number(String(row[qtyIdx] || '').replace(',', '.'));
    const gain = normalizeAmount(row[gainIdx]);
    const rel = row[relIdx];
    if (!Number.isFinite(qty)) continue;
    totalQty += qty;
    if (entry !== null) totalCost += entry * qty;
    if (price !== null) totalValue += price * qty;
    if (gain !== null) totalGain += gain;
    if (rel && entry !== null && Number.isFinite(qty)) {
      const relVal = normalizePercent(String(rel).replace('%', ''));
      if (relVal !== null) {
        const weight = entry * qty;
        weightedRel += (relVal / 100) * weight;
      }
    }
  }

  const createdAt = createdAtIdx >= 0 ? rows[0][createdAtIdx] : null;
  const monthKey = previousMonthKeyFromDate(createdAt) || monthKeyFromDate(createdAt);
  const forcedDate = monthEndDateFromKey(monthKey) || createdAt;
  const netPercent = totalCost > 0 ? (totalGain / totalCost) * 100 : null;

  return {
    balances: {
      opening: { date: forcedDate, amount: totalCost },
      closing: { date: forcedDate, amount: totalValue }
    },
    summary: {
      income: 0,
      expense: 0,
      net: totalGain,
      netPercent: netPercent
    },
    position: {
      shares: totalQty || null,
      pricePerShare: totalQty > 0 ? (totalValue / totalQty) : null
    },
    monthKey
  };
}

function normalizeShortDate(dateStr) {
  if (!dateStr) return null;
  const parts = String(dateStr).trim().split('.');
  if (parts.length !== 3) return null;
  const day = String(parts[0]).padStart(2, '0');
  const month = String(parts[1]).padStart(2, '0');
  let year = String(parts[2]).trim();
  if (year.length === 2) year = `20${year}`;
  if (year.length !== 4) return null;
  return `${day}.${month}.${year}`;
}

function normalizeDotAmount(raw) {
  if (!raw) return null;
  const cleaned = String(raw)
    .replace(/ /g, ' ')
    .replace(/\s*EUR/i, '')
    .replace(/\s*€/i, '')
    .replace(/,/g, '')
    .trim();
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) ? value : null;
}

function parseGiroExportTransactions(lines, rules, categories) {
  const text = lines.join('\n');
  if (!/Export Umsatzliste/i.test(text)) return null;

  const cleaned = normalizeLines(lines);
  const periodMatch = text.match(/Zeitraum:\s*(\d{2}\.\d{2}\.\d{2})\s*[–-]\s*(\d{2}\.\d{2}\.\d{2})/i);
  const monthKey = periodMatch ? monthKeyFromDate(normalizeShortDate(periodMatch[1])) : null;
  const datePrefixRe = /^(\d{2}\.\d{2}\.\d{2})\s+(.*)$/;
  const amountLineRe = /^-?(?:\d{1,3}(?:,\d{3})*|\d+)\.\d{2}$/;
  const skipPrefixes = [
    'export umsatzliste',
    'anzahl der umsätze',
    'anzahl der umsaetze',
    'zeitraum:',
    'datum erläuterung betrag eur',
    'datum erlaeuterung betrag eur',
    'vorsitzender des aufsichtsrats',
    'vorstand',
    'bic:',
    'ust-id',
    'handelsregister',
    '(hrb'
  ];

  const transactions = [];
  let current = null;

  const flush = () => {
    if (!current) return;
    const finalized = finalizeTransaction(current, rules, categories);
    if (finalized) transactions.push(finalized);
    current = null;
  };

  for (const line of cleaned) {
    const lowered = line.toLowerCase();
    if (skipPrefixes.some((prefix) => lowered.startsWith(prefix))) continue;
    if (/^[A-Z]{2}\d{2}\s+\d{4}/.test(line)) continue;
    if (/^\d{1,2}\.\s+[A-Za-zÄÖÜäöüß]+\s+\d{4}$/.test(line)) continue;

    const dateMatch = line.match(datePrefixRe);
    if (dateMatch) {
      flush();
      current = {
        amount: null,
        bookingDate: normalizeShortDate(dateMatch[1]),
        descriptionParts: dateMatch[2] ? [dateMatch[2]] : []
      };
      continue;
    }

    if (!current) continue;
    if (lowered.startsWith('iban ')) continue;

    if (amountLineRe.test(line)) {
      current.amount = normalizeDotAmount(line);
      flush();
      continue;
    }

    current.descriptionParts.push(line);
  }

  flush();

  const totals = transactions.reduce(
    (acc, tx) => {
      if (tx.amount >= 0) acc.income += tx.amount;
      else acc.expense += Math.abs(tx.amount);
      return acc;
    },
    { income: 0, expense: 0 }
  );

  return {
    transactions,
    totals,
    balances: { opening: null, closing: null },
    summary: {
      income: totals.income,
      expense: totals.expense,
      net: totals.income - totals.expense,
      netPercent: null
    },
    monthKey
  };
}

function itemsToLines(items) {
  const lines = [];
  let line = '';
  for (const item of items) {
    const text = item.str || '';
    if (item.hasEOL) {
      line += text;
      if (line.trim()) lines.push(line.trim());
      line = '';
    } else {
      line += text ? `${text} ` : '';
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

function normalizeLines(lines) {
  const cleaned = lines.map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const merged = [];
  for (let i = 0; i < cleaned.length; i += 1) {
    const current = cleaned[i];
    const next = cleaned[i + 1];
    if (/^-?\d+$/.test(current) && /^,\d{2}\s*EUR$/i.test(next || '')) {
      merged.push(`${current}${next}`.replace(' ', ''));
      i += 1;
      continue;
    }
    merged.push(current);
  }
  return merged;
}

function isNoiseLine(line) {
  if (!line) return true;
  const lowered = line.toLowerCase();
  if (lowered.startsWith('kontoauszug')) return true;
  if (lowered.startsWith('giro classic')) return true;
  if (lowered.startsWith('seite ')) return true;
  if (lowered.startsWith('postanschrift')) return true;
  if (lowered.startsWith('bic-code')) return true;
  if (lowered.startsWith('internet:')) return true;
  if (lowered.startsWith('sitz:')) return true;
  if (lowered.startsWith('anstalt des öffentlichen rechts')) return true;
  if (lowered.startsWith('handelsregister')) return true;
  if (lowered.startsWith('amtsgericht')) return true;
  if (lowered.startsWith('ust-idnr')) return true;
  if (lowered.startsWith('vorsitzender')) return true;
  if (lowered.startsWith('vorstand')) return true;
  if (lowered.startsWith('datum') && lowered.includes('betrag')) return true;
  if (lowered.startsWith('kontostand')) return true;
  if (lowered.startsWith('auszug nr')) return true;
  if (lowered.startsWith('rechnungsabschluss')) return true;
  if (lowered.startsWith('iban')) return true;
  if (lowered.startsWith('bic')) return true;
  if (lowered.startsWith('kontonummer')) return true;
  if (lowered.startsWith('kontoauszug')) return true;
  if (lowered.startsWith('datum erläuterung')) return true;
  if (lowered.startsWith('datum erlaeuterung')) return true;
  if (lowered.startsWith('betrag soll')) return true;
  if (lowered.startsWith('betrag haben')) return true;
  if (lowered.startsWith('anzahl anlagen')) return true;
  if (lowered.startsWith('rechnungsdatum')) return true;
  if (lowered.startsWith('rechnungsnummer')) return true;
  if (lowered.startsWith('rechnung:')) return true;
  if (lowered.startsWith('hinweise zum kontoauszug')) return true;
  if (lowered.startsWith('bitte beachten sie')) return true;
  if (lowered.startsWith('einwendungen')) return true;
  if (lowered.startsWith('guthaben sind')) return true;
  return false;
}


function isStatementHeaderLine(text) {
  if (!text) return false;
  const lowered = text.toLowerCase();
  return lowered.startsWith('kontostand') ||
    lowered.startsWith('auszug nr') ||
    lowered.startsWith('rechnungsabschluss') ||
    lowered.startsWith('betrag soll') ||
    lowered.startsWith('betrag haben');
}


function looksLikeTransactionLine(text) {
  if (!text) return false;
  const lowered = text.toLowerCase();
  return TRANSACTION_KEYWORDS.some((k) => lowered.includes(k)) ||
    lowered.includes('wert:') ||
    lowered.includes('wert ');
}

function finalizeTransaction(tx, rules, categories) {
  if (!tx || tx.amount === null) return null;
  const description = tx.descriptionParts.join(' ').replace(/\s+/g, ' ').trim();
  if (!description) return null;
  if (/^\d{1,3}(?:\.\d{3})*(?:,\d{2})?$/.test(description)) return null;
  const descLower = description.toLowerCase();
  const hasTxnKeyword = TRANSACTION_KEYWORDS.some((k) => descLower.includes(k));
  if (descLower.startsWith('abrechnung vom') && !hasTxnKeyword) return null;
  if (descLower.includes('abrechnung')) {
    const dates = description.match(/\d{2}\.\d{2}\.\d{4}/g);
    if (dates && dates.length) {
      tx.bookingDate = dates[dates.length - 1];
    }
  }
  const category = applyRules(description, tx.amount, rules, categories) || 'Other';
  const seed = `${tx.bookingDate || ''}|${description}|${tx.amount}`;
  return {
    id: toId(seed),
    bookingDate: tx.bookingDate || null,
    valueDate: null,
    description,
    amount: tx.amount,
    currency: 'EUR',
    category
  };
}

function parseTransactions(lines, rules, categories) {
  const transactions = [];
  const cleaned = normalizeLines(lines);
  let current = null;
  let pendingDate = null;
  const debug = {
    dateLines: [],
    amountLines: [],
    skippedNoise: 0
  };

  const nextNonNoise = (startIdx) => {
    for (let j = startIdx; j < cleaned.length; j += 1) {
      const candidate = cleaned[j];
      if (isNoiseLine(candidate)) {
        debug.skippedNoise += 1;
        continue;
      }
      return candidate;
    }
    return null;
  };

  for (let i = 0; i < cleaned.length; i += 1) {
    const line = cleaned[i];
    if (isNoiseLine(line)) {
      debug.skippedNoise += 1;
      continue;
    }

    if (DATE_RE.test(line)) {
      const peek = nextNonNoise(i + 1);
      const peekLower = (peek || '').toLowerCase();
      let isTxnStart = looksLikeTransactionLine(peekLower);
      if (peekLower.includes('abrechnung')) {
        isTxnStart = false;
      }
      if (!isTxnStart) {
        pendingDate = line;
        if (current) {
          current.descriptionParts.push(line);
        }
        continue;
      }

      debug.dateLines.push(line);
      if (current) {
        const finalized = finalizeTransaction(current, rules, categories);
        if (finalized) transactions.push(finalized);
      }
      current = {
        amount: null,
        bookingDate: line,
        descriptionParts: []
      };
      pendingDate = line;
      continue;
    }

    const datePrefix = line.match(DATE_PREFIX_RE);
    if (datePrefix) {
      const rest = datePrefix[2] || '';
      const restLower = rest.toLowerCase();
      if (isStatementHeaderLine(restLower)) {
        pendingDate = datePrefix[1];
        continue;
      }
      if (/^\d+(?:,\d{2})?$/.test(restLower) || /^\d{1,3}(?:\.\d{3})*,\d{2}$/.test(restLower)) {
        // OCR fragment like "01.04.2026 3,98"; keep the pending date but do not attach it.
        pendingDate = datePrefix[1];
        continue;
      }
      let isTxnStart = looksLikeTransactionLine(restLower);
      if (restLower.includes('abrechnung')) {
        isTxnStart = false;
      }
      const isContinuationHint = restLower.includes('bis zum') ||
        restLower.includes('abrechnung') ||
        restLower.includes('saldo') ||
        restLower.includes('zinssatz') ||
        restLower.includes('kassenzeichen');

      if (!isTxnStart) {
        if (current && !isContinuationHint) {
          current.descriptionParts.push(rest);
        }
        pendingDate = datePrefix[1];
        continue;
      }

      debug.dateLines.push(line);
      if (current) {
        const finalized = finalizeTransaction(current, rules, categories);
        if (finalized) transactions.push(finalized);
      }
      current = {
        amount: null,
        bookingDate: datePrefix[1],
        descriptionParts: datePrefix[2] ? [datePrefix[2]] : []
      };
      pendingDate = datePrefix[1];
      continue;
    }

    if (!current) {
      if (pendingDate && looksLikeTransactionLine(line)) {
        current = {
          amount: null,
          bookingDate: pendingDate,
          descriptionParts: [line]
        };
        continue;
      }
      continue;
    }

    if (AMOUNT_RE.test(line)) {
      debug.amountLines.push(line);
      current.amount = normalizeAmount(line);
      const finalized = finalizeTransaction(current, rules, categories);
      if (finalized) transactions.push(finalized);
      current = null;
      continue;
    }

    current.descriptionParts.push(line);
  }

  if (current) {
    const finalized = finalizeTransaction(current, rules, categories);
    if (finalized) transactions.push(finalized);
  }

  return { transactions, debug };
}

function parseGiroTransactions(lines, rules, categories) {
  const transactions = [];
  const cleaned = normalizeLines(lines);
  let current = null;
  let pendingDate = null;
  const debug = {
    dateLines: [],
    amountLines: [],
    skippedNoise: 0
  };
  const amountLineRe = /^-?\d{1,3}(?:\.\d{3})*,\d{2}(?:\s*eur)?$/i;

  const nextNonNoise = (startIdx) => {
    for (let j = startIdx; j < cleaned.length; j += 1) {
      const candidate = cleaned[j];
      if (isNoiseLine(candidate)) {
        debug.skippedNoise += 1;
        continue;
      }
      return candidate;
    }
    return null;
  };

  for (let i = 0; i < cleaned.length; i += 1) {
    const line = cleaned[i];
    if (isNoiseLine(line)) {
      debug.skippedNoise += 1;
      continue;
    }

    if (/^kontostand am/i.test(line)) {
      continue;
    }

    const datePrefix = line.match(DATE_PREFIX_RE);
    if (datePrefix) {
      const rest = datePrefix[2] || '';
      const restLower = rest.toLowerCase();
      if (isStatementHeaderLine(restLower)) {
        pendingDate = datePrefix[1];
        continue;
      }
      if (/^\d+(?:,\d{2})?$/.test(restLower) || /^\d{1,3}(?:\.\d{3})*,\d{2}$/.test(restLower)) {
        pendingDate = datePrefix[1];
        continue;
      }
      debug.dateLines.push(line);
      if (current) {
        const finalized = finalizeTransaction(current, rules, categories);
        if (finalized) transactions.push(finalized);
      }
      current = {
        amount: null,
        bookingDate: datePrefix[1],
        descriptionParts: datePrefix[2] ? [datePrefix[2]] : []
      };
      pendingDate = datePrefix[1];
      continue;
    }

    if (DATE_RE.test(line)) {
      const peek = nextNonNoise(i + 1);
      if (!peek) {
        pendingDate = line;
        continue;
      }
      debug.dateLines.push(line);
      if (current) {
        const finalized = finalizeTransaction(current, rules, categories);
        if (finalized) transactions.push(finalized);
      }
      current = {
        amount: null,
        bookingDate: line,
        descriptionParts: []
      };
      pendingDate = line;
      continue;
    }

    if (!current) {
      if (pendingDate && looksLikeTransactionLine(line)) {
        current = {
          amount: null,
          bookingDate: pendingDate,
          descriptionParts: [line]
        };
        continue;
      }
      continue;
    }

    if (AMOUNT_RE.test(line) || amountLineRe.test(line)) {
      debug.amountLines.push(line);
      current.amount = normalizeAmount(line);
      const finalized = finalizeTransaction(current, rules, categories);
      if (finalized) transactions.push(finalized);
      current = null;
      continue;
    }

    current.descriptionParts.push(line);
  }

  if (current) {
    const finalized = finalizeTransaction(current, rules, categories);
    if (finalized) transactions.push(finalized);
  }

  return { transactions, debug };
}

function parseBalances(lines) {
  const cleaned = normalizeLines(lines);
  let opening = null;
  let closing = null;

  for (const line of cleaned) {
    const lowered = line.toLowerCase();
    if (!lowered.includes('kontostand')) continue;
    const dateMatch = line.match(/\d{2}\.\d{2}\.\d{4}/);
    const amountMatches = line.match(/-?\d{1,3}(?:\.\d{3})*,\d{2}\s*\+?/g) || [];
    if (!dateMatch || amountMatches.length === 0) continue;
    const amount = normalizeAmount(amountMatches[amountMatches.length - 1]);
    const entry = {
      date: dateMatch[0],
      amount
    };
    if (lowered.includes(' um ') || lowered.includes('rechnungsabschluss')) {
      closing = entry;
    } else if (!opening) {
      opening = entry;
    } else {
      closing = entry;
    }
  }

  return { opening, closing };
}

async function importFile(filePath, rules = [], categories = []) {
  if (!filePath || !fs.existsSync(filePath)) {
    return { transactions: [], totals: { income: 0, expense: 0 } };
  }

  try {
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.csv') {
      const csvBuffer = fs.readFileSync(filePath);
      let text = csvBuffer.toString('utf-8');
      if (text.includes('\uFFFD')) text = csvBuffer.toString('latin1');
      const giroAccountCsv = parseGiroAccountCsv(text, rules, categories);
      if (giroAccountCsv) return giroAccountCsv;
      const depotCsv = parseDepotCsv(text, filePath);
      if (depotCsv) {
        return {
          transactions: [],
          totals: { income: depotCsv.summary.income, expense: depotCsv.summary.expense },
          balances: depotCsv.balances,
          summary: depotCsv.summary,
          monthKey: depotCsv.monthKey,
          position: depotCsv.position || null
        };
      }
      return { transactions: [], totals: { income: 0, expense: 0 } };
    }

    const data = new Uint8Array(fs.readFileSync(filePath));
    const pdfjsLib = await loadPdfJs();
    const doc = await pdfjsLib.getDocument({ data }).promise;

    let allLines = [];
    for (let i = 1; i <= doc.numPages; i += 1) {
      const page = await doc.getPage(i);
      const text = await page.getTextContent();
      const lines = itemsToLines(text.items || []);
      allLines = allLines.concat(lines);
    }

    const depotSummary = parseDepotCockpit(allLines);
    if (depotSummary) {
      return {
        transactions: [],
        totals: { income: depotSummary.summary.income, expense: depotSummary.summary.expense },
        balances: depotSummary.balances,
        summary: depotSummary.summary,
        monthKey: depotSummary.monthKey,
        position: depotSummary.position || null
      };
    }

    const giroExport = parseGiroExportTransactions(allLines, rules, categories);
    if (giroExport) {
      return giroExport;
    }

    const textBlob = allLines.join('\n').toLowerCase();
    const isGiroStatement =
      textBlob.includes('kontoauszug') ||
      textBlob.includes('kontostand') ||
      textBlob.includes('umsatzliste');
    const parsed = isGiroStatement
      ? parseGiroTransactions(allLines, rules, categories)
      : parseTransactions(allLines, rules, categories);
    const { transactions } = parsed;
    const balances = parseBalances(allLines);
    const totals = transactions.reduce(
      (acc, tx) => {
        if (tx.amount >= 0) acc.income += tx.amount;
        else acc.expense += Math.abs(tx.amount);
        return acc;
      },
      { income: 0, expense: 0 }
    );

    return { transactions, totals, balances };
  } catch (err) {
    return { transactions: [], totals: { income: 0, expense: 0 }, balances: { opening: null, closing: null } };
  }
}

module.exports = {
  importFile,
  parseDepotCsv,
  parseGiroAccountCsv
};
