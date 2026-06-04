const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  openPdf: () => ipcRenderer.invoke('dialog:openPdf'),
  importPdf: (filePath, account) => ipcRenderer.invoke('import:pdf', filePath, account),
  loadData: () => ipcRenderer.invoke('data:load'),
  saveCategories: (categories) => ipcRenderer.invoke('data:saveCategories', categories),
  saveCategoryTags: (tags) => ipcRenderer.invoke('data:saveCategoryTags', tags),
  saveRules: (rules) => ipcRenderer.invoke('data:saveRules', rules),
  assignCategory: (transactionId, category) => ipcRenderer.invoke('data:assignCategory', transactionId, category),
  assignTag: (transactionId, tag) => ipcRenderer.invoke('data:assignTag', transactionId, tag),
  deleteTransaction: (transactionId) => ipcRenderer.invoke('data:deleteTransaction', transactionId),
  assignUnknownAccount: (account) => ipcRenderer.invoke('data:assignUnknownAccount', account),
  saveBalanceOverride: (account, monthKey, opening, closing) =>
    ipcRenderer.invoke('data:saveBalanceOverride', account, monthKey, opening, closing)
});
