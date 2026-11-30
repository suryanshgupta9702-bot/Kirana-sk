/**
 * IndexedDB Persistence Layer for Kirana Store POS
 * Strictly offline local database — no Firebase, Supabase, MySQL, or cloud DB.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'KiranaStorePOS_DB';
  const DB_VERSION = 1;

  const DEFAULT_CATEGORIES = [
    { id: 'cat_grocery', name: 'Grocery', system: true },
    { id: 'cat_snacks', name: 'Snacks', system: true },
    { id: 'cat_beverages', name: 'Beverages', system: true },
    { id: 'cat_dairy', name: 'Dairy Products', system: true },
    { id: 'cat_personal', name: 'Personal Care', system: true },
    { id: 'cat_household', name: 'Household', system: true },
    { id: 'cat_other', name: 'Other Products', system: true },
  ];

  const EXPENSE_CATEGORIES = [
    'Rent',
    'Utility',
    'Staff',
    'Supplies',
    'Transport',
    'Maintenance',
    'Other',
  ];

  const DEFAULT_SETTINGS = {
    id: 'shop_settings',
    shopName: 'SK Kirana',
    shopAddress: 'Main Market Road, India',
    shopPhone: '',
    shopLogo: '',
    merchantUpiId: '',
    upiIntegrationMode: 'manual', // 'manual' | 'gateway'
    upiGatewayEndpoint: '',
    upiGatewayAuthHeader: '',
    language: 'en',
    currency: 'INR',
    currencySymbol: '₹',
    gstEnabled: false,
    gstRate: 5,
    gstMode: 'exclusive', // 'exclusive' | 'inclusive'
    lowStockThreshold: 5,
    allowNegativeStock: false,
    printerType: 'bluetooth', // 'bluetooth' | 'system'
    printerBtAddress: '',
    printerBtName: '',
    autoPrintReceipt: false,
    receiptFooter: 'Thank you! Visit Again.',
    billCounter: 1000,
    lastBillDate: '',
  };

  let dbInstance = null;
  const changeListeners = new Set();
  const syncChannel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('kirana_pos_sync') : null;

  function notifyChange(storeName, detail) {
    const event = { storeName, detail: detail || null, timestamp: Date.now() };
    for (const fn of changeListeners) {
      try { fn(event); } catch (_) {}
    }
    if (syncChannel) {
      try { syncChannel.postMessage(event); } catch (_) {}
    }
  }

  if (syncChannel) {
    syncChannel.onmessage = (ev) => {
      if (ev && ev.data) {
        for (const fn of changeListeners) {
          try { fn(ev.data); } catch (_) {}
        }
      }
    };
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    changeListeners.add(fn);
    return () => changeListeners.delete(fn);
  }

  function openDB() {
    if (dbInstance) return Promise.resolve(dbInstance);
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('products')) {
          const ps = db.createObjectStore('products', { keyPath: 'id' });
          ps.createIndex('barcode', 'barcode', { unique: false });
          ps.createIndex('category', 'category', { unique: false });
        }
        if (!db.objectStoreNames.contains('categories')) {
          db.createObjectStore('categories', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('sales')) {
          const ss = db.createObjectStore('sales', { keyPath: 'id' });
          ss.createIndex('billNumber', 'billNumber', { unique: true });
          ss.createIndex('createdAt', 'createdAt', { unique: false });
          ss.createIndex('dateKey', 'dateKey', { unique: false });
        }
        if (!db.objectStoreNames.contains('stockLogs')) {
          const sl = db.createObjectStore('stockLogs', { keyPath: 'id' });
          sl.createIndex('productId', 'productId', { unique: false });
          sl.createIndex('createdAt', 'createdAt', { unique: false });
        }
        if (!db.objectStoreNames.contains('purchases')) {
          const pu = db.createObjectStore('purchases', { keyPath: 'id' });
          pu.createIndex('dateKey', 'dateKey', { unique: false });
        }
        if (!db.objectStoreNames.contains('expenses')) {
          const ex = db.createObjectStore('expenses', { keyPath: 'id' });
          ex.createIndex('dateKey', 'dateKey', { unique: false });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
      };
      req.onsuccess = async (e) => {
        dbInstance = e.target.result;
        dbInstance.onclose = () => { dbInstance = null; };
        await seedDefaultsIfNeeded();
        resolve(dbInstance);
      };
      req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
    });
  }

  function txPromise(storeNames, mode, fn) {
    return openDB().then(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(storeNames, mode);
          let result;
          tx.oncomplete = () => resolve(result);
          tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
          tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
          try {
            result = fn(tx);
          } catch (err) {
            tx.abort();
            reject(err);
          }
        })
    );
  }

  function reqToPromise(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function seedDefaultsIfNeeded() {
    const existingCats = await getAll('categories');
    if (existingCats.length === 0) {
      await txPromise(['categories'], 'readwrite', (tx) => {
        const s = tx.objectStore('categories');
        for (const c of DEFAULT_CATEGORIES) s.put(c);
      });
    }
    const existingSettings = await getById('settings', 'shop_settings');
    if (!existingSettings) {
      await put('settings', { ...DEFAULT_SETTINGS });
    }
  }

  function getAll(storeName) {
    return openDB().then(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(storeName, 'readonly');
          const req = tx.objectStore(storeName).getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        })
    );
  }

  function getById(storeName, id) {
    return openDB().then(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(storeName, 'readonly');
          const req = tx.objectStore(storeName).get(id);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => reject(req.error);
        })
    );
  }

  function put(storeName, record) {
    return txPromise([storeName], 'readwrite', (tx) => {
      tx.objectStore(storeName).put(record);
      return record;
    }).then((res) => {
      notifyChange(storeName, record);
      return res;
    });
  }

  function remove(storeName, id) {
    return txPromise([storeName], 'readwrite', (tx) => {
      tx.objectStore(storeName).delete(id);
      return true;
    }).then((res) => {
      notifyChange(storeName, { id, deleted: true });
      return res;
    });
  }

  function uid(prefix) {
    return (
      prefix +
      '_' +
      Date.now().toString(36) +
      '_' +
      Math.random().toString(36).slice(2, 7)
    );
  }

  function toDateKey(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  async function getSettings() {
    const s = await getById('settings', 'shop_settings');
    const merged = { ...DEFAULT_SETTINGS, ...(s || {}) };
    if (merged.shopName === 'My Kirana Store') {
      merged.shopName = 'SK Kirana';
    }
    return merged;
  }

  async function saveSettings(patch) {
    const current = await getSettings();
    const next = { ...current, ...patch, id: 'shop_settings' };
    await put('settings', next);
    return next;
  }

  async function saveProduct(productInput) {
    const cleanName = (productInput.name || '').trim();
    if (!cleanName) {
      throw new Error('Product name is required.');
    }
    const costNum = Number(productInput.purchasePrice || 0);
    const sellNum = Number(productInput.sellingPrice || 0);
    const stockNum = Number(productInput.stock || 0);
    if (!Number.isFinite(costNum) || costNum < 0) {
      throw new Error('Cost price must be zero or positive.');
    }
    if (!Number.isFinite(sellNum) || sellNum < 0) {
      throw new Error('Selling price must be zero or positive.');
    }
    if (!Number.isFinite(stockNum)) {
      throw new Error('Opening stock must be a valid number.');
    }

    const products = await getAll('products');
    const barcodeTrim = (productInput.barcode || productInput.sku || '').trim();
    if (barcodeTrim) {
      const dup = products.find(
        (p) => p.barcode && p.barcode.trim().toLowerCase() === barcodeTrim.toLowerCase() && p.id !== productInput.id
      );
      if (dup) {
        throw new Error(`SKU/Barcode "${barcodeTrim}" is already assigned to "${dup.name}".`);
      }
    }
    const now = new Date().toISOString();
    const existing = productInput.id ? products.find((p) => p.id === productInput.id) : null;
    const record = {
      id: productInput.id || uid('prod'),
      name: cleanName,
      barcode: barcodeTrim,
      sku: barcodeTrim,
      category: productInput.category || 'Grocery',
      image: productInput.image || '',
      purchasePrice: Number(costNum.toFixed(2)),
      sellingPrice: Number(sellNum.toFixed(2)),
      stock: Number(stockNum.toFixed(3)),
      unit: productInput.unit || 'Piece',
      expiryDate: productInput.expiryDate || '',
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    await txPromise(['products', 'stockLogs'], 'readwrite', (tx) => {
      tx.objectStore('products').put(record);
      if (!existing && record.stock !== 0) {
        tx.objectStore('stockLogs').put({
          id: uid('slog'),
          productId: record.id,
          productName: record.name,
          type: 'IN',
          quantity: record.stock,
          previousStock: 0,
          newStock: record.stock,
          reason: 'Opening Stock',
          createdAt: now,
          dateKey: toDateKey(),
        });
      }
    });
    notifyChange('products', record);
    return record;
  }

  async function saveExpense(expenseInput) {
    const cleanName = (expenseInput.name || '').trim();
    if (!cleanName) {
      throw new Error('Expense item name is required.');
    }
    const amt = Number(expenseInput.amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      throw new Error('Expense amount must be greater than zero.');
    }
    const category = (expenseInput.category || 'Other').trim() || 'Other';
    const dateKey = (expenseInput.dateKey || '').trim() || toDateKey();
    const description = (expenseInput.description || '').trim();
    const existing = expenseInput.id ? await getById('expenses', expenseInput.id) : null;
    const now = new Date().toISOString();

    const record = {
      id: existing ? existing.id : (expenseInput.id || uid('exp')),
      name: cleanName,
      amount: Number(amt.toFixed(2)),
      category,
      dateKey,
      description,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    await put('expenses', record);
    return record;
  }

  async function adjustStock({ productId, type, quantity, reason, allowNegative }) {
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new Error('Adjustment quantity must be greater than zero.');
    }
    return txPromise(['products', 'stockLogs'], 'readwrite', async (tx) => {
      // Note: IndexedDB transactions auto-commit when microtasks pause if async/await used outside raw IDB requests!
      // So perform synchronous IDB request callbacks inside tx!
    }).catch(() => null).then(() =>
      openDB().then(
        (db) =>
          new Promise((resolve, reject) => {
            const tx = db.transaction(['products', 'stockLogs'], 'readwrite');
            const pStore = tx.objectStore('products');
            const lStore = tx.objectStore('stockLogs');
            const getReq = pStore.get(productId);
            let resultLog = null;

            getReq.onsuccess = () => {
              const prod = getReq.result;
              if (!prod) {
                tx.abort();
                reject(new Error('Product not found'));
                return;
              }
              const prev = Number(prod.stock) || 0;
              let next = prev;
              if (type === 'IN') next = prev + qty;
              else if (type === 'OUT') next = prev - qty;
              else if (type === 'SET') next = qty;

              if (next < 0 && !allowNegative) {
                tx.abort();
                reject(new Error(`Insufficient stock for "${prod.name}". Available: ${prev}`));
                return;
              }

              const now = new Date().toISOString();
              prod.stock = Number(next.toFixed(3));
              prod.updatedAt = now;
              pStore.put(prod);

              resultLog = {
                id: uid('slog'),
                productId: prod.id,
                productName: prod.name,
                type,
                quantity: qty,
                previousStock: prev,
                newStock: prod.stock,
                reason: reason || (type === 'IN' ? 'Stock In' : type === 'OUT' ? 'Stock Out' : 'Stock Adjustment'),
                createdAt: now,
                dateKey: toDateKey(),
              };
              lStore.put(resultLog);
            };
            getReq.onerror = () => reject(getReq.error);
            tx.oncomplete = () => {
              notifyChange('products', resultLog);
              resolve(resultLog);
            };
            tx.onerror = () => reject(tx.error || new Error('Stock adjustment failed'));
          })
      )
    );
  }

  /**
   * Atomic Checkout Transaction:
   * - Idempotent via checkoutSessionId (prevents double payment or duplicate stock deduction)
   * - Validates stock availability unless allowNegativeStock is explicitly enabled
   * - Validates UTR uniqueness for UPI payments
   * - Increments daily/global bill counter and saves sale + stockLogs in ONE IDB transaction
   */
  async function commitPaidSale(payload) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['products', 'sales', 'stockLogs', 'settings'], 'readwrite');
      const prodStore = tx.objectStore('products');
      const saleStore = tx.objectStore('sales');
      const logStore = tx.objectStore('stockLogs');
      const setStore = tx.objectStore('settings');

      let savedSale = null;

      // Step 1: Check existing sales for idempotency (checkoutSessionId) and UTR uniqueness
      const allSalesReq = saleStore.getAll();
      allSalesReq.onsuccess = () => {
        const existingSales = allSalesReq.result || [];
        const dupSession = existingSales.find((s) => s.checkoutSessionId === payload.checkoutSessionId);
        if (dupSession) {
          savedSale = dupSession;
          return; // Idempotent return — no second deduction!
        }

        if (payload.paymentMethod === 'UPI' && payload.txRef) {
          const dupUtr = existingSales.find(
            (s) => s.paymentMethod === 'UPI' && s.txRef && s.txRef.toUpperCase() === payload.txRef.toUpperCase()
          );
          if (dupUtr) {
            tx.abort();
            reject(new Error(`UTR / Transaction Ref "${payload.txRef}" was already used for Bill ${dupUtr.billNumber}.`));
            return;
          }
        }

        // Step 2: Load settings
        const setReq = setStore.get('shop_settings');
        setReq.onsuccess = () => {
          const settings = { ...DEFAULT_SETTINGS, ...(setReq.result || {}) };
          const allowNegative = !!settings.allowNegativeStock;

          // Step 3: Load all products to validate and deduct stock atomically
          const prodReq = prodStore.getAll();
          prodReq.onsuccess = () => {
            const allProducts = prodReq.result || [];
            const prodMap = new Map(allProducts.map((p) => [p.id, p]));
            const nowDate = new Date();
            const nowIso = nowDate.toISOString();
            const dateKey = toDateKey(nowDate);

            const lineItems = [];
            let subtotal = 0;
            let totalCost = 0;

            for (const cartItem of payload.items) {
              const qty = Number(cartItem.quantity);
              const isQuick = !!(cartItem.isQuickSale || String(cartItem.productId || '').startsWith('quick_'));

              if (isQuick) {
                const itemName = String(cartItem.name || '').trim();
                const unitPrice = Number(cartItem.sellingPrice);
                if (!itemName) {
                  tx.abort();
                  reject(new Error('Quick Sale item name is required.'));
                  return;
                }
                if (!Number.isFinite(qty) || qty <= 0) {
                  tx.abort();
                  reject(new Error(`Invalid quantity for "${itemName}".`));
                  return;
                }
                if (!Number.isFinite(unitPrice) || unitPrice < 0) {
                  tx.abort();
                  reject(new Error(`Invalid price for "${itemName}".`));
                  return;
                }
                const unitCost = Math.max(0, Number(cartItem.purchasePrice) || 0);
                const lineTotal = Number((unitPrice * qty).toFixed(2));
                const lineCost = Number((unitCost * qty).toFixed(2));

                subtotal += lineTotal;
                totalCost += lineCost;

                lineItems.push({
                  productId: cartItem.productId || uid('quick'),
                  name: itemName,
                  barcode: '',
                  unit: cartItem.unit || 'Piece',
                  purchasePrice: unitCost,
                  sellingPrice: unitPrice,
                  quantity: qty,
                  lineTotal,
                  lineCost,
                  isQuickSale: true,
                });
                continue;
              }

              const prod = prodMap.get(cartItem.productId);
              if (!prod) {
                tx.abort();
                reject(new Error(`Product "${cartItem.name}" no longer exists.`));
                return;
              }
              if (!Number.isFinite(qty) || qty <= 0) {
                tx.abort();
                reject(new Error(`Invalid quantity for "${prod.name}".`));
                return;
              }
              const currentStock = Number(prod.stock) || 0;
              const newStock = Number((currentStock - qty).toFixed(3));
              if (newStock < 0 && !allowNegative) {
                tx.abort();
                reject(new Error(`Insufficient stock for "${prod.name}". Available: ${currentStock} ${prod.unit || ''}`));
                return;
              }

              const unitPrice = Number(cartItem.sellingPrice);
              const unitCost = Number(prod.purchasePrice) || 0;
              const lineTotal = Number((unitPrice * qty).toFixed(2));
              const lineCost = Number((unitCost * qty).toFixed(2));

              subtotal += lineTotal;
              totalCost += lineCost;

              lineItems.push({
                productId: prod.id,
                name: prod.name,
                barcode: prod.barcode || '',
                unit: prod.unit || 'Piece',
                purchasePrice: unitCost,
                sellingPrice: unitPrice,
                quantity: qty,
                lineTotal,
                lineCost,
              });

              // Deduct stock
              prod.stock = newStock;
              prod.updatedAt = nowIso;
              prodStore.put(prod);

              // Stock log
              logStore.put({
                id: uid('slog'),
                productId: prod.id,
                productName: prod.name,
                type: 'OUT',
                quantity: qty,
                previousStock: currentStock,
                newStock,
                reason: `Sale Bill Pending`,
                createdAt: nowIso,
                dateKey,
              });
            }

            subtotal = Number(subtotal.toFixed(2));
            const discount = Math.min(subtotal, Math.max(0, Number(payload.discount) || 0));
            const taxableBase = Math.max(0, subtotal - discount);
            let gstAmount = 0;
            let grandTotal = taxableBase;

            if (settings.gstEnabled) {
              const rate = Number(settings.gstRate) || 0;
              if (settings.gstMode === 'inclusive') {
                gstAmount = Number((taxableBase - taxableBase / (1 + rate / 100)).toFixed(2));
                grandTotal = Number(taxableBase.toFixed(2));
              } else {
                gstAmount = Number(((taxableBase * rate) / 100).toFixed(2));
                grandTotal = Number((taxableBase + gstAmount).toFixed(2));
              }
            } else {
              grandTotal = Number(taxableBase.toFixed(2));
            }

            // Generate sequential bill number
            const nextCounter = (Number(settings.billCounter) || 1000) + 1;
            settings.billCounter = nextCounter;
            settings.lastBillDate = dateKey;
            setStore.put(settings);

            const compactDate = dateKey.replace(/-/g, '').slice(2);
            const billNumber = `KRN-${compactDate}-${String(nextCounter).padStart(4, '0')}`;

            const revenueExclGst = settings.gstEnabled && settings.gstMode === 'inclusive'
              ? Number((grandTotal - gstAmount).toFixed(2))
              : Number(taxableBase.toFixed(2));

            savedSale = {
              id: uid('sale'),
              checkoutSessionId: payload.checkoutSessionId,
              billNumber,
              items: lineItems,
              subtotal,
              discount,
              gstEnabled: !!settings.gstEnabled,
              gstRate: settings.gstEnabled ? Number(settings.gstRate) : 0,
              gstMode: settings.gstMode,
              gstAmount,
              grandTotal,
              netRevenue: revenueExclGst,
              totalCost: Number(totalCost.toFixed(2)),
              grossProfit: Number((revenueExclGst - totalCost).toFixed(2)),
              notes: (payload.notes || '').trim(),
              paymentMethod: payload.paymentMethod, // 'CASH' | 'UPI'
              paymentStatus: 'PAID',
              verificationMode: payload.verificationMode || (payload.paymentMethod === 'CASH' ? 'CASH_COUNTER' : 'MANUAL_UTR'),
              txRef: payload.txRef || `CASH-${nextCounter}`,
              createdAt: nowIso,
              dateKey,
            };

            saleStore.put(savedSale);
          };
          prodReq.onerror = () => reject(prodReq.error);
        };
        setReq.onerror = () => reject(setReq.error);
      };
      allSalesReq.onerror = () => reject(allSalesReq.error);

      tx.oncomplete = () => {
        notifyChange('sales', savedSale);
        resolve(savedSale);
      };
      tx.onerror = () => reject(tx.error || new Error('Failed to save bill'));
    });
  }

  /**
   * Record a wholesale purchase entry and update product stock & purchase prices atomically
   */
  async function commitPurchaseEntry(purchasePayload) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['products', 'purchases', 'stockLogs'], 'readwrite');
      const prodStore = tx.objectStore('products');
      const purStore = tx.objectStore('purchases');
      const logStore = tx.objectStore('stockLogs');

      let savedPurchase = null;
      const prodReq = prodStore.getAll();
      prodReq.onsuccess = () => {
        const allProds = prodReq.result || [];
        const prodMap = new Map(allProds.map((p) => [p.id, p]));
        const nowIso = new Date().toISOString();
        const dateKey = purchasePayload.dateKey || toDateKey();
        let totalAmount = 0;
        const lines = [];

        for (const item of purchasePayload.items) {
          const prod = prodMap.get(item.productId);
          if (!prod) {
            tx.abort();
            reject(new Error('Selected product no longer exists'));
            return;
          }
          const qty = Number(item.quantity);
          const costPrice = Number(item.purchasePrice);
          if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(costPrice) || costPrice < 0) {
            tx.abort();
            reject(new Error(`Invalid purchase quantity or price for ${prod.name}`));
            return;
          }

          const prevStock = Number(prod.stock) || 0;
          const nextStock = Number((prevStock + qty).toFixed(3));
          const lineTotal = Number((qty * costPrice).toFixed(2));
          totalAmount += lineTotal;

          prod.stock = nextStock;
          prod.purchasePrice = costPrice;
          if (item.sellingPrice !== undefined && item.sellingPrice !== '' && Number(item.sellingPrice) >= 0) {
            prod.sellingPrice = Number(item.sellingPrice);
          }
          prod.updatedAt = nowIso;
          prodStore.put(prod);

          lines.push({
            productId: prod.id,
            name: prod.name,
            unit: prod.unit || 'Piece',
            quantity: qty,
            purchasePrice: costPrice,
            lineTotal,
          });

          logStore.put({
            id: uid('slog'),
            productId: prod.id,
            productName: prod.name,
            type: 'IN',
            quantity: qty,
            previousStock: prevStock,
            newStock: nextStock,
            reason: `Purchase ${purchasePayload.invoiceRef || ''}`.trim(),
            createdAt: nowIso,
            dateKey,
          });
        }

        savedPurchase = {
          id: uid('pur'),
          invoiceRef: (purchasePayload.invoiceRef || '').trim() || `PUR-${Date.now().toString().slice(-6)}`,
          supplierNote: (purchasePayload.supplierNote || '').trim(),
          items: lines,
          totalAmount: Number(totalAmount.toFixed(2)),
          dateKey,
          createdAt: nowIso,
        };
        purStore.put(savedPurchase);
      };
      prodReq.onerror = () => reject(prodReq.error);
      tx.oncomplete = () => resolve(savedPurchase);
      tx.onerror = () => reject(tx.error || new Error('Purchase save failed'));
    });
  }

  async function exportAllBackup() {
    const [products, categories, sales, stockLogs, purchases, expenses, settings] = await Promise.all([
      getAll('products'),
      getAll('categories'),
      getAll('sales'),
      getAll('stockLogs'),
      getAll('purchases'),
      getAll('expenses'),
      getSettings(),
    ]);
    return {
      schemaVersion: 1,
      app: 'KiranaStorePOS',
      exportedAt: new Date().toISOString(),
      data: {
        products,
        categories,
        sales,
        stockLogs,
        purchases,
        expenses,
        settings,
      },
    };
  }

  async function importAllBackup(backupJson) {
    if (!backupJson || backupJson.app !== 'KiranaStorePOS' || !backupJson.data) {
      throw new Error('Invalid Kirana Store POS backup JSON file.');
    }
    const { products = [], categories = [], sales = [], stockLogs = [], purchases = [], expenses = [], settings } = backupJson.data;
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const stores = ['products', 'categories', 'sales', 'stockLogs', 'purchases', 'expenses', 'settings'];
      const tx = db.transaction(stores, 'readwrite');
      for (const s of stores) tx.objectStore(s).clear();

      for (const p of products) tx.objectStore('products').put(p);
      const catsToWrite = categories.length ? categories : DEFAULT_CATEGORIES;
      for (const c of catsToWrite) tx.objectStore('categories').put(c);
      for (const s of sales) tx.objectStore('sales').put(s);
      for (const l of stockLogs) tx.objectStore('stockLogs').put(l);
      for (const pu of purchases) tx.objectStore('purchases').put(pu);
      for (const ex of expenses) tx.objectStore('expenses').put(ex);
      tx.objectStore('settings').put({ ...DEFAULT_SETTINGS, ...(settings || {}), id: 'shop_settings' });

      tx.oncomplete = () => {
        const res = {
          products: products.length,
          sales: sales.length,
          expenses: expenses.length,
          purchases: purchases.length,
        };
        notifyChange('all', res);
        resolve(res);
      };
      tx.onerror = () => reject(tx.error || new Error('Backup restore failed'));
    });
  }

  function aggregateOrdersForDate(orders, expenses, targetDate) {
    const dateKey = targetDate || toDateKey();
    let orderCount = 0;
    let itemsSold = 0;
    let totalSales = 0;
    let netRevenue = 0;
    let totalCost = 0;
    let orderProfit = 0;
    let cashSales = 0;
    let cashCount = 0;
    let upiSales = 0;
    let upiCount = 0;

    for (const ord of orders || []) {
      const ordDate = ord.dateKey || (ord.createdAt ? toDateKey(new Date(ord.createdAt)) : '');
      if (ordDate !== dateKey) continue;

      const grand = Number(ord.grandTotal || 0);
      const rev = Number(ord.netRevenue ?? grand);
      const cost = Number(ord.totalCost || 0);
      const gp = ord.grossProfit !== undefined ? Number(ord.grossProfit) : (rev - cost);

      orderCount += 1;
      totalSales += grand;
      netRevenue += rev;
      totalCost += cost;
      orderProfit += gp;

      if (Array.isArray(ord.items)) {
        for (const it of ord.items) {
          itemsSold += Number(it.quantity || 0);
        }
      }

      if (ord.paymentMethod === 'UPI') {
        upiSales += grand;
        upiCount += 1;
      } else {
        cashSales += grand;
        cashCount += 1;
      }
    }

    let todayExpenses = 0;
    for (const ex of expenses || []) {
      const exDate = ex.dateKey || (ex.createdAt ? toDateKey(new Date(ex.createdAt)) : '');
      if (exDate === dateKey) {
        todayExpenses += Number(ex.amount || 0);
      }
    }

    const cleanTotalSales = Number(totalSales.toFixed(2));
    const cleanNetRev = Number(netRevenue.toFixed(2));
    const cleanCost = Number(totalCost.toFixed(2));
    const cleanOrderProfit = Number(orderProfit.toFixed(2));
    const cleanExpenses = Number(todayExpenses.toFixed(2));
    const netProfit = Number((cleanOrderProfit - cleanExpenses).toFixed(2));
    const marginPct = cleanNetRev > 0 ? Number(((cleanOrderProfit / cleanNetRev) * 100).toFixed(1)) : 0;

    return {
      dateKey,
      orderCount,
      itemsSold: Number(itemsSold.toFixed(2)),
      totalSales: cleanTotalSales,
      netRevenue: cleanNetRev,
      totalCost: cleanCost,
      orderProfit: cleanOrderProfit,
      todayExpenses: cleanExpenses,
      netProfit,
      marginPct,
      cashSales: Number(cashSales.toFixed(2)),
      cashCount,
      upiSales: Number(upiSales.toFixed(2)),
      upiCount,
      avgOrderValue: orderCount > 0 ? Number((cleanTotalSales / orderCount).toFixed(2)) : 0,
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * Queries the IndexedDB 'sales' (Orders) and 'expenses' stores directly using the
   * dateKey index and aggregates today's sales, gross order profit, and net profit.
   */
  async function getTodayOrderSummaryFromDB(dateKey) {
    const targetDate = dateKey || toDateKey();
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['sales', 'expenses'], 'readonly');
      const saleIdx = tx.objectStore('sales').index('dateKey');
      const expIdx = tx.objectStore('expenses').index('dateKey');
      const range = typeof IDBKeyRange !== 'undefined' ? IDBKeyRange.only(targetDate) : targetDate;

      const salesReq = saleIdx.getAll(range);
      const expReq = expIdx.getAll(range);

      let todayOrders = [];
      let todayExpenses = [];

      salesReq.onsuccess = () => {
        todayOrders = salesReq.result || [];
      };
      expReq.onsuccess = () => {
        todayExpenses = expReq.result || [];
      };

      tx.oncomplete = () => {
        resolve(aggregateOrdersForDate(todayOrders, todayExpenses, targetDate));
      };
      tx.onerror = () => reject(tx.error || new Error('Failed to aggregate today orders from IndexedDB'));
    });
  }

  function aggregateOrderTrends(orders, days = 7, lang = 'en', referenceDate) {
    const numDays = Math.max(1, Number(days) || 7);
    const now = referenceDate ? new Date(referenceDate) : new Date();
    const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
    const byDate = Object.create(null);

    for (const ord of orders || []) {
      const dk = ord.dateKey || (ord.createdAt ? toDateKey(new Date(ord.createdAt)) : '');
      if (!dk) continue;
      if (!byDate[dk]) {
        byDate[dk] = {
          salesTotal: 0,
          grossProfit: 0,
          orderCount: 0,
          itemsSold: 0,
          cashSales: 0,
          upiSales: 0,
        };
      }
      const b = byDate[dk];
      const grand = Number(ord.grandTotal || 0);
      const rev = Number(ord.netRevenue ?? grand);
      const cost = Number(ord.totalCost || 0);
      const gp = ord.grossProfit !== undefined ? Number(ord.grossProfit) : (rev - cost);

      b.salesTotal += grand;
      b.grossProfit += gp;
      b.orderCount += 1;
      if (ord.paymentMethod === 'UPI') b.upiSales += grand;
      else b.cashSales += grand;

      if (Array.isArray(ord.items)) {
        for (const it of ord.items) {
          b.itemsSold += Number(it.quantity || 0);
        }
      }
    }

    const series = [];
    let totalSales = 0;
    let totalProfit = 0;
    let totalOrders = 0;
    let totalItems = 0;
    let bestDay = null;

    for (let offset = numDays - 1; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
      const dateKey = toDateKey(d);
      const bucket = byDate[dateKey] || {
        salesTotal: 0,
        grossProfit: 0,
        orderCount: 0,
        itemsSold: 0,
        cashSales: 0,
        upiSales: 0,
      };
      const entry = {
        dateKey,
        label: d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric' }),
        fullDate: d.toLocaleDateString(locale, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }),
        salesTotal: Number(bucket.salesTotal.toFixed(2)),
        grossProfit: Number(bucket.grossProfit.toFixed(2)),
        orderCount: bucket.orderCount,
        itemsSold: Number(bucket.itemsSold.toFixed(2)),
        cashSales: Number(bucket.cashSales.toFixed(2)),
        upiSales: Number(bucket.upiSales.toFixed(2)),
        isToday: offset === 0,
      };
      series.push(entry);
      totalSales += entry.salesTotal;
      totalProfit += entry.grossProfit;
      totalOrders += entry.orderCount;
      totalItems += entry.itemsSold;
      if (!bestDay || entry.salesTotal > bestDay.salesTotal) {
        bestDay = entry;
      }
    }

    return {
      days: numDays,
      series,
      summary: {
        totalSales: Number(totalSales.toFixed(2)),
        totalProfit: Number(totalProfit.toFixed(2)),
        totalOrders,
        totalItems: Number(totalItems.toFixed(2)),
        avgDailySales: Number((totalSales / numDays).toFixed(2)),
        bestDay: bestDay && bestDay.salesTotal > 0 ? bestDay : null,
      },
      queriedAt: new Date().toISOString(),
    };
  }

  /**
   * Directly queries the IndexedDB 'sales' (Orders) table over the trailing N days
   * using the dateKey index range and returns chronological trend series + summary.
   */
  async function getLastNDaysOrderTrendsFromDB(days = 7, lang = 'en') {
    const numDays = Math.max(1, Number(days) || 7);
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (numDays - 1));
    const startKey = toDateKey(startDate);
    const endKey = toDateKey(now);

    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['sales'], 'readonly');
      const saleIdx = tx.objectStore('sales').index('dateKey');
      const range = typeof IDBKeyRange !== 'undefined' ? IDBKeyRange.bound(startKey, endKey) : undefined;
      const req = range ? saleIdx.getAll(range) : tx.objectStore('sales').getAll();

      let orders = [];
      req.onsuccess = () => {
        orders = req.result || [];
      };
      tx.oncomplete = () => {
        resolve(aggregateOrderTrends(orders, numDays, lang, now));
      };
      tx.onerror = () => reject(tx.error || new Error('Failed to query order trends from IndexedDB'));
    });
  }

  /**
   * Checks a list of product records from the 'products' table for items whose
   * quantity/stock is strictly below the defined threshold.
   */
  function checkProductsBelowThreshold(products, threshold = 5) {
    const parsed = Number(threshold);
    const resolvedThreshold = Number.isFinite(parsed) && parsed >= 0 ? parsed : 5;
    const list = Array.isArray(products) ? products : [];
    const lowItems = list
      .filter((p) => {
        const rawQty = p && p.stock !== undefined ? p.stock : (p ? p.quantity : 0);
        return (Number(rawQty) || 0) < resolvedThreshold;
      })
      .sort((a, b) => {
        const qa = Number(a.stock !== undefined ? a.stock : (a.quantity || 0)) || 0;
        const qb = Number(b.stock !== undefined ? b.stock : (b.quantity || 0)) || 0;
        return qa - qb || (a.name || '').localeCompare(b.name || '');
      });

    return {
      threshold: resolvedThreshold,
      totalProducts: list.length,
      alertCount: lowItems.length,
      hasAlerts: lowItems.length > 0,
      checkedAt: new Date().toISOString(),
      items: lowItems,
    };
  }

  /**
   * Directly queries IndexedDB 'products' and 'settings' stores for items
   * whose Available Stock / quantity is strictly below the defined threshold.
   */
  async function getLowStockAlertsFromDB(thresholdOverride) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['products', 'settings'], 'readonly');
      const prodReq = tx.objectStore('products').getAll();
      const setReq = tx.objectStore('settings').get('shop_settings');

      let products = [];
      let settings = { ...DEFAULT_SETTINGS };

      prodReq.onsuccess = () => {
        products = prodReq.result || [];
      };
      setReq.onsuccess = () => {
        if (setReq.result) settings = { ...DEFAULT_SETTINGS, ...setReq.result };
      };

      tx.oncomplete = () => {
        const overrideNum = Number(thresholdOverride);
        const threshold =
          thresholdOverride !== undefined && thresholdOverride !== null && Number.isFinite(overrideNum) && overrideNum >= 0
            ? overrideNum
            : Number(settings.lowStockThreshold ?? 5);
        resolve(checkProductsBelowThreshold(products, threshold));
      };
      tx.onerror = () => reject(tx.error || new Error('Failed to query low stock products from IndexedDB'));
    });
  }

  global.KiranaDB = {
    openDB,
    getAll,
    getById,
    put,
    remove,
    uid,
    toDateKey,
    subscribe,
    getSettings,
    saveSettings,
    saveProduct,
    saveExpense,
    adjustStock,
    commitPaidSale,
    commitPurchaseEntry,
    exportAllBackup,
    importAllBackup,
    aggregateOrdersForDate,
    getTodayOrderSummaryFromDB,
    aggregateOrderTrends,
    getLastNDaysOrderTrendsFromDB,
    checkProductsBelowThreshold,
    getLowStockAlertsFromDB,
    DEFAULT_CATEGORIES,
    EXPENSE_CATEGORIES,
    DEFAULT_SETTINGS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
