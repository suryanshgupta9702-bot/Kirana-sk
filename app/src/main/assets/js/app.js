/**
 * Main Application Controller for Kirana Store POS
 */
(function (global) {
  'use strict';

  const NAV_ITEMS = [
    { id: 'dashboard', i18n: 'nav_dashboard', icon: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z' },
    { id: 'performance', i18n: 'nav_performance', icon: 'M3.5 18.49l6-6.01 4 4L22 6.92l-1.41-1.41-7.09 7.97-4-4L2 16.99z' },
    { id: 'billing', i18n: 'nav_billing', icon: 'M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0 0 20 4H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z' },
    { id: 'products', i18n: 'nav_products', icon: 'M20 6h-4V4c0-1.1-.9-2-2-2h-4c-1.1 0-2 .9-2 2v2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zM10 4h4v2h-4V4z' },
    { id: 'stock', i18n: 'nav_stock', icon: 'M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 9h-4v4h-2v-4H9V9h4V5h2v4h4v2z' },
    { id: 'sales_history', i18n: 'nav_sales_history', icon: 'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z' },
    { id: 'purchase_entry', i18n: 'nav_purchase_entry', icon: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z' },
    { id: 'expenses', i18n: 'nav_expenses', icon: 'M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z' },
    { id: 'profit_loss', i18n: 'nav_profit_loss', icon: 'M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z' },
    { id: 'reports', i18n: 'nav_reports', icon: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z' },
    { id: 'settings', i18n: 'nav_settings', icon: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z' },
    { id: 'backup', i18n: 'nav_backup', icon: 'M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z' },
  ];

  const state = {
    currentPage: 'billing',
    products: [],
    categories: [],
    sales: [],
    stockLogs: [],
    purchases: [],
    expenses: [],
    settings: { ...KiranaDB.DEFAULT_SETTINGS },
    selectedCategory: 'All Products',
    billingSearch: '',
    billingDiscount: 0,
    billingNotes: '',
    cart: [],
    mobileCartOpen: false,
    productSearch: '',
    productCatFilter: 'All Products',
    expenseCatFilter: 'All',
    stockTab: 'all',
    salesFilter: 'today',
    salesCustomStart: '',
    salesCustomEnd: '',
    purchaseDraft: [],
    purInvoice: '',
    purDate: '',
    purNote: '',
    reportType: 'daily_sales',
    reportDate: '',
    reportMonth: '',
    pairedPrinters: [],
    pendingImageCallback: null,
    lowStockMonitor: {
      threshold: 5,
      totalProducts: 0,
      checkedAt: null,
      items: [],
    },
    todayOrderSummary: null,
    performance7d: null,
    perfChartMode: 'sales',
    notifDrawerOpen: false,
    notifFilter: 'all', // 'all' | 'low_stock' | 'expiry'
    lastCompletedSale: null,
    activeReceiptSale: null,
  };

  let lowStockIntervalId = null;
  let dbUnsubscribe = null;

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmt(amount) {
    const sym = state.settings.currencySymbol || '₹';
    return sym + Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function t(k) { return KiranaI18n.t(k); }
  function tCategory(c) { return KiranaI18n.tCategory(c); }

  function showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type === 'error' ? 'error' : type === 'success' ? 'success' : ''}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  function openModal(html) {
    const overlay = document.getElementById('modal-overlay');
    const card = document.getElementById('modal-card');
    card.innerHTML = html;
    overlay.classList.remove('hidden');
  }

  function closeModal() {
    const overlay = document.getElementById('modal-overlay');
    if (overlay) overlay.classList.add('hidden');
    const card = document.getElementById('modal-card');
    if (card) card.innerHTML = '';
    state.activeReceiptSale = null;
  }

  function isModalOpen() {
    const overlay = document.getElementById('modal-overlay');
    return !!(overlay && !overlay.classList.contains('hidden'));
  }

  function getCtx() {
    return {
      state,
      t,
      tCategory,
      fmt,
      esc,
      navigate,
      openModal,
      closeModal,
      showToast,
      reloadData,
      pickImage,
      addToCart,
      getPairedPrinters: () => state.pairedPrinters,
      onSaleCompleted,
    };
  }

  async function reloadData() {
    const [products, categories, sales, stockLogs, purchases, expenses, settings, todaySummary] = await Promise.all([
      KiranaDB.getAll('products'),
      KiranaDB.getAll('categories'),
      KiranaDB.getAll('sales'),
      KiranaDB.getAll('stockLogs'),
      KiranaDB.getAll('purchases'),
      KiranaDB.getAll('expenses'),
      KiranaDB.getSettings(),
      KiranaDB.getTodayOrderSummaryFromDB(),
    ]);
    state.products = products.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    state.categories = categories;
    state.sales = sales;
    state.stockLogs = stockLogs;
    state.purchases = purchases;
    state.expenses = expenses;
    state.settings = settings;
    state.todayOrderSummary = todaySummary;
    KiranaI18n.setLang(settings.language || 'en');
    state.performance7d = await KiranaDB.getLastNDaysOrderTrendsFromDB(7, KiranaI18n.getLang());
    await checkLowStockProducts(false, false);
    updateChrome();
    renderCurrentPage();
  }

  async function refreshPerformanceTrends(manualTrigger = false) {
    try {
      const perf = await KiranaDB.getLastNDaysOrderTrendsFromDB(7, KiranaI18n.getLang());
      state.performance7d = perf;
      if (state.currentPage === 'performance') {
        renderCurrentPage();
      }
      if (manualTrigger) {
        showToast(`7-Day Sales: ${fmt(perf.summary.totalSales)} (${perf.summary.totalOrders} orders)`, 'success');
      }
      return perf;
    } catch (err) {
      if (manualTrigger) {
        showToast('Could not refresh performance data: ' + (err.message || err), 'error');
      }
      return null;
    }
  }

  async function refreshTodayOrderSummary(manualTrigger = false) {
    try {
      const summary = await KiranaDB.getTodayOrderSummaryFromDB();
      state.todayOrderSummary = summary;
      if (state.currentPage === 'dashboard') {
        const cardEl = document.getElementById('dashboard-today-summary-card');
        if (cardEl) {
          cardEl.innerHTML = KiranaViewsPOS.renderTodayOrderSummaryCardHtml(getCtx(), summary);
        }
        const kpiSales = document.getElementById('kpi-today-sales');
        if (kpiSales) kpiSales.textContent = fmt(summary.totalSales);
        const kpiSalesSub = document.getElementById('kpi-today-sales-sub');
        if (kpiSalesSub) kpiSalesSub.textContent = `${summary.orderCount} bills today`;
        const kpiProfit = document.getElementById('kpi-today-profit');
        if (kpiProfit) {
          kpiProfit.textContent = fmt(summary.netProfit);
          kpiProfit.style.color = summary.netProfit >= 0 ? 'var(--green)' : 'var(--red)';
        }
        const kpiProfitSub = document.getElementById('kpi-today-profit-sub');
        if (kpiProfitSub) kpiProfitSub.textContent = `Gross: ${fmt(summary.orderProfit)}`;
      }
      if (manualTrigger) {
        showToast(`Today: ${fmt(summary.totalSales)} (${summary.orderCount} orders)`, 'success');
      }
      return summary;
    } catch (err) {
      if (manualTrigger) {
        showToast('Could not refresh today summary: ' + (err.message || err), 'error');
      }
      return null;
    }
  }

  function getActiveLowStockCount() {
    const threshold = Number(state.lowStockMonitor?.threshold ?? state.settings.lowStockThreshold ?? 5);
    return Array.isArray(state.lowStockMonitor?.items)
      ? state.lowStockMonitor.items.length
      : KiranaDB.checkProductsBelowThreshold(state.products, threshold).alertCount;
  }

  function updateNavAlertBadges() {
    const lowCount = getActiveLowStockCount();
    const badgeLabel = lowCount > 99 ? '99+' : String(lowCount);
    document.querySelectorAll('.nav-alert-badge[data-nav-alert]').forEach((el) => {
      if (lowCount > 0) {
        el.textContent = badgeLabel;
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    });
    const toggleBtn = document.getElementById('btn-toggle-nav');
    if (toggleBtn) {
      let dot = toggleBtn.querySelector('.nav-toggle-alert-dot');
      if (lowCount > 0) {
        if (!dot) {
          dot = document.createElement('span');
          dot.className = 'nav-toggle-alert-dot';
          toggleBtn.appendChild(dot);
        }
        dot.textContent = badgeLabel;
        dot.classList.remove('hidden');
      } else if (dot) {
        dot.classList.add('hidden');
      }
    }
  }

  /**
   * Checks the IndexedDB 'products' store for items where quantity/stock is below
   * a defined threshold (or the configured Low Stock Threshold setting) and
   * updates the red alert badges in the navigation menu, header, and Dashboard.
   */
  async function checkLowStockProducts(manualTrigger = false, refreshUI = true, customThreshold = undefined) {
    try {
      const report = await KiranaDB.getLowStockAlertsFromDB(customThreshold);
      state.lowStockMonitor = report;

      if (refreshUI) {
        updateAlertBadge();
        if (state.notifDrawerOpen) {
          renderNotificationsDrawer();
        }
        if (state.currentPage === 'dashboard') {
          const panelEl = document.getElementById('dashboard-low-stock-panel');
          if (panelEl) {
            panelEl.innerHTML = KiranaViewsPOS.renderLowStockAlertListHtml(
              getCtx(),
              report.items,
              report.threshold,
              report.checkedAt,
              report.totalProducts
            );
          }
          const kpiCountEl = document.getElementById('kpi-low-stock-count');
          if (kpiCountEl) {
            kpiCountEl.textContent = String(report.items.length);
            kpiCountEl.style.color = report.items.length ? 'var(--red)' : 'var(--green)';
          }
          const kpiSubEl = document.getElementById('kpi-low-stock-sub');
          if (kpiSubEl) {
            kpiSubEl.innerHTML = `Below threshold (&lt; ${report.threshold})`;
          }
          const kpiBadgeEl = document.getElementById('kpi-low-stock-badge');
          if (kpiBadgeEl) {
            kpiBadgeEl.textContent = `${t('alert_pill_short')} · ${report.items.length}`;
            kpiBadgeEl.classList.toggle('hidden', report.items.length === 0);
          }
          const headerBadgeEl = document.getElementById('dashboard-header-alert-badge');
          const headerTextEl = document.getElementById('dashboard-header-alert-text');
          if (headerTextEl) {
            headerTextEl.textContent = `${t('low_stock_alert_badge')}: ${report.items.length}`;
          }
          if (headerBadgeEl) {
            headerBadgeEl.classList.toggle('hidden', report.items.length === 0);
          }
        }
      }

      if (manualTrigger) {
        showToast(
          report.items.length > 0
            ? `${report.items.length} item(s) below threshold (< ${report.threshold})`
            : `All items at or above threshold (${report.threshold})`,
          report.items.length > 0 ? 'info' : 'success'
        );
      }
      return report;
    } catch (err) {
      if (manualTrigger) {
        showToast('Low stock check failed: ' + (err.message || err), 'error');
      }
      return null;
    }
  }

  function startLowStockMonitor(intervalMs = 30000) {
    if (lowStockIntervalId !== null) {
      clearInterval(lowStockIntervalId);
    }
    lowStockIntervalId = setInterval(() => {
      checkLowStockProducts(false, true);
    }, intervalMs);
  }

  function updateChrome() {
    document.getElementById('header-shop-name').textContent = state.settings.shopName || 'SK Kirana';
    const logoWrap = document.getElementById('header-logo-wrap');
    if (state.settings.shopLogo) {
      logoWrap.innerHTML = `<img src="${state.settings.shopLogo}" alt="Shop Logo">`;
    } else {
      logoWrap.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff" stroke-width="2.2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`;
    }

    const activeNav = NAV_ITEMS.find((n) => n.id === state.currentPage);
    document.getElementById('header-page-label').textContent = activeNav ? t(activeNav.i18n) : '';

    const searchInput = document.getElementById('pos-barcode-search');
    searchInput.placeholder = t('search_placeholder');
    document.getElementById('btn-lang-toggle').textContent = KiranaI18n.getLang() === 'hi' ? 'हिन्दी | EN' : 'EN | हिं';

    // Update static data-i18n elements
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });

    updateAlertBadge();

    // Show/hide top scanner bar on billing vs other pages (still keep accessible on billing & dashboard)
    const scannerBar = document.getElementById('header-scanner-bar');
    scannerBar.style.display = state.currentPage === 'billing' ? 'flex' : 'none';

    renderNav();
  }

  function updateAlertBadge() {
    const soonDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const lowCount = getActiveLowStockCount();
    const expiryCount = state.products.filter(
      (p) => p.expiryDate && p.expiryDate <= soonDate
    ).length;
    const alertCount = lowCount + expiryCount;
    const badge = document.getElementById('notif-badge');
    if (badge) {
      if (alertCount > 0) {
        badge.textContent = alertCount > 99 ? '99+' : String(alertCount);
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }
    updateNavAlertBadges();
  }

  function renderNav() {
    const list = document.getElementById('nav-list');
    const lowCount = getActiveLowStockCount();
    const badgeLabel = lowCount > 99 ? '99+' : String(lowCount);
    list.innerHTML = NAV_ITEMS.map((n) => {
      const hasStockAlertBadge = n.id === 'dashboard' || n.id === 'stock';
      return `
        <button class="nav-item ${state.currentPage === n.id ? 'active' : ''}" type="button" onclick="KiranaApp.navigate('${n.id}')">
          <span class="nav-icon">
            <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><path d="${n.icon}"/></svg>
          </span>
          <span class="nav-text">${esc(t(n.i18n))}</span>
          ${
            hasStockAlertBadge
              ? `<span class="nav-alert-badge ${lowCount > 0 ? '' : 'hidden'}" data-nav-alert="${n.id}" title="${lowCount} ${esc(t('low_stock_alert_badge'))}">${badgeLabel}</span>`
              : ''
          }
        </button>
      `;
    }).join('');
    updateNavAlertBadges();
  }

  function renderCurrentPage() {
    if (global.KiranaViewsPOS && typeof KiranaViewsPOS.unmountDashboardSalesChart === 'function') {
      KiranaViewsPOS.unmountDashboardSalesChart();
    }
    const main = document.getElementById('main-view');
    const ctx = getCtx();
    main.className = state.currentPage === 'billing' ? 'main-view billing-mode' : 'main-view';

    switch (state.currentPage) {
      case 'dashboard':
        main.innerHTML = KiranaViewsPOS.renderDashboard(ctx);
        KiranaViewsPOS.mountDashboardSalesChart(ctx);
        break;
      case 'performance':
        main.innerHTML = KiranaViewsPOS.renderPerformance(ctx);
        KiranaViewsPOS.mountPerformanceChart(ctx);
        break;
      case 'billing':
        main.innerHTML = KiranaViewsPOS.renderBilling(ctx);
        break;
      case 'products':
        main.innerHTML = KiranaViewsInventory.renderProducts(ctx);
        break;
      case 'stock':
        main.innerHTML = KiranaViewsInventory.renderStock(ctx);
        break;
      case 'sales_history':
        main.innerHTML = KiranaViewsFinance.renderSalesHistory(ctx);
        break;
      case 'purchase_entry':
        main.innerHTML = KiranaViewsInventory.renderPurchaseEntry(ctx);
        break;
      case 'expenses':
        main.innerHTML = KiranaViewsFinance.renderExpenses(ctx);
        break;
      case 'profit_loss':
        main.innerHTML = KiranaViewsFinance.renderProfitLoss(ctx);
        break;
      case 'reports':
        main.innerHTML = KiranaViewsFinance.renderReports(ctx);
        break;
      case 'settings':
        refreshBluetoothPrinters(false);
        main.innerHTML = KiranaViewsFinance.renderSettings(ctx);
        break;
      case 'backup':
        main.innerHTML = KiranaViewsFinance.renderBackup(ctx);
        break;
      default:
        main.innerHTML = KiranaViewsPOS.renderBilling(ctx);
    }
  }

  function navigate(pageId) {
    state.currentPage = pageId;
    state.mobileCartOpen = false;
    closeMobileNav();
    updateChrome();
    renderCurrentPage();
  }

  function closeMobileNav() {
    document.getElementById('side-nav').classList.remove('mobile-open');
    document.getElementById('nav-backdrop').classList.add('hidden');
  }

  // ---------------- CART & BARCODE LOGIC ----------------
  function addToCart(productId, qtyToAdd = 1) {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return false;

    const existing = state.cart.find((c) => c.productId === productId);
    const nextQty = Number(((existing ? Number(existing.quantity) : 0) + qtyToAdd).toFixed(3));
    if (nextQty > Number(prod.stock || 0) && !state.settings.allowNegativeStock) {
      showToast(`Only ${prod.stock} ${prod.unit} in stock for "${prod.name}".`, 'error');
      return false;
    }

    if (existing) {
      existing.quantity = nextQty;
    } else {
      state.cart.push({
        productId: prod.id,
        name: prod.name,
        barcode: prod.barcode || prod.sku || '',
        unit: prod.unit || 'Piece',
        sellingPrice: Number(prod.sellingPrice),
        quantity: qtyToAdd,
      });
    }
    renderCurrentPage();
    return true;
  }

  function addQuickSaleToCart(payload) {
    const cleanName = String((payload && payload.name) || '').trim();
    const price = Number(payload && payload.price);
    const qty = Number(payload && payload.quantity !== undefined ? payload.quantity : 1);
    const unit = String((payload && payload.unit) || 'Piece').trim() || 'Piece';

    if (!cleanName || !Number.isFinite(price) || price <= 0 || !Number.isFinite(qty) || qty <= 0) {
      showToast('Enter a valid item name, price, and quantity.', 'error');
      return false;
    }

    const cleanPrice = Number(price.toFixed(2));
    const cleanQty = Number(qty.toFixed(3));
    const existing = state.cart.find(
      (c) =>
        c.isQuickSale &&
        c.name.toLowerCase() === cleanName.toLowerCase() &&
        Number(c.sellingPrice) === cleanPrice &&
        (c.unit || 'Piece') === unit
    );

    if (existing) {
      existing.quantity = Number((Number(existing.quantity) + cleanQty).toFixed(3));
    } else {
      state.cart.push({
        productId: KiranaDB.uid('quick'),
        isQuickSale: true,
        name: cleanName,
        barcode: '',
        unit,
        purchasePrice: 0,
        sellingPrice: cleanPrice,
        quantity: cleanQty,
      });
    }

    renderCurrentPage();
    showToast(`${t('quick_sale_added')}: ${cleanName} (${fmt(cleanPrice)})`, 'success');
    return true;
  }

  function submitInlineQuickSale(event) {
    if (event) event.preventDefault();
    const nameEl = document.getElementById('inline-qs-name');
    const priceEl = document.getElementById('inline-qs-price');
    const qtyEl = document.getElementById('inline-qs-qty');
    const name = (nameEl?.value || '').trim();
    const price = Number(priceEl?.value);
    const quantity = Number(qtyEl?.value || 1);

    if (!name) {
      showToast('Please enter an item name.', 'error');
      nameEl?.focus();
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      showToast('Please enter a valid selling price greater than 0.', 'error');
      priceEl?.focus();
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      showToast('Please enter a valid quantity greater than 0.', 'error');
      qtyEl?.focus();
      return;
    }

    const ok = addQuickSaleToCart({ name, price, quantity, unit: 'Piece' });
    if (ok) {
      setTimeout(() => {
        const nextNameEl = document.getElementById('inline-qs-name');
        if (nextNameEl) nextNameEl.focus();
      }, 20);
    }
  }

  function stepCartQty(productId, delta) {
    const item = state.cart.find((c) => c.productId === productId);
    if (!item) return;
    const next = Number((Number(item.quantity) + delta).toFixed(3));
    if (next <= 0) {
      removeFromCart(productId);
      return;
    }
    setCartQty(productId, next);
  }

  function setCartQty(productId, val) {
    const num = Number(val);
    if (!Number.isFinite(num) || num <= 0) {
      removeFromCart(productId);
      return;
    }
    const item = state.cart.find((c) => c.productId === productId);
    if (!item) return;
    if (!item.isQuickSale) {
      const prod = state.products.find((p) => p.id === productId);
      if (prod && num > Number(prod.stock || 0) && !state.settings.allowNegativeStock) {
        showToast(`Only ${prod.stock} ${prod.unit} available for "${prod.name}".`, 'error');
        renderCurrentPage();
        return;
      }
    }
    item.quantity = Number(num.toFixed(3));
    renderCurrentPage();
  }

  function removeFromCart(productId) {
    state.cart = state.cart.filter((c) => c.productId !== productId);
    renderCurrentPage();
  }

  function clearCart() {
    state.cart = [];
    state.billingDiscount = 0;
    state.billingNotes = '';
    renderCurrentPage();
  }

  function handleBarcodeScan(code, source = 'manual') {
    if (global.KiranaViewsPOS && typeof global.KiranaViewsPOS.handleBarcodeDetected === 'function') {
      return global.KiranaViewsPOS.handleBarcodeDetected(getCtx(), code, source);
    }
    return { status: 'unavailable' };
  }

  async function onSaleCompleted(sale) {
    state.cart = [];
    state.billingDiscount = 0;
    state.billingNotes = '';
    state.mobileCartOpen = false;
    state.lastCompletedSale = sale;
    state.activeReceiptSale = sale;
    await reloadData();
    KiranaViewsPOS.showPaymentSuccessModal(getCtx(), sale);
    if (state.settings.autoPrintReceipt) {
      KiranaPrinter.printBill80mm(sale, state.settings).catch(() => {});
    }
  }

  // ---------------- NOTIFICATION SIDE-PANEL DRAWER ----------------
  function buildActiveAlerts() {
    const threshold = Number(state.lowStockMonitor?.threshold ?? state.settings.lowStockThreshold ?? 5);
    const today = KiranaDB.toDateKey();
    const soonDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

    const lowItems = Array.isArray(state.lowStockMonitor?.items)
      ? state.lowStockMonitor.items
      : state.products.filter((p) => Number(p.stock || 0) < threshold);

    const expItems = state.products
      .filter((p) => p.expiryDate && p.expiryDate <= soonDate)
      .sort((a, b) => (a.expiryDate || '').localeCompare(b.expiryDate || ''));

    const alerts = [];

    for (const p of lowItems) {
      const stk = Number(p.stock || 0);
      const isOut = stk <= 0;
      alerts.push({
        id: 'low_' + p.id,
        productId: p.id,
        kind: 'low_stock',
        severity: isOut ? 'critical' : 'warning',
        name: p.name,
        category: p.category,
        barcode: p.barcode,
        badge: isOut ? t('out_of_stock') : t('alert_low_badge'),
        badgeClass: isOut ? 'badge-red' : 'badge-orange',
        detail: `Available: <strong>${stk} ${esc(p.unit || '')}</strong> · Min threshold: ${threshold}`,
        actionLabel: t('restock_btn'),
        actionMode: 'IN',
      });
    }

    for (const p of expItems) {
      const isExpired = p.expiryDate < today;
      const diffDays = Math.ceil((new Date(p.expiryDate + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000);
      const dayText = isExpired
        ? `Expired on <strong>${esc(p.expiryDate)}</strong> (${Math.abs(diffDays)}d ago)`
        : diffDays === 0
        ? `Expires <strong>today</strong> (${esc(p.expiryDate)})`
        : `Expires in <strong>${diffDays} day(s)</strong> (${esc(p.expiryDate)})`;

      alerts.push({
        id: 'exp_' + p.id,
        productId: p.id,
        kind: 'expiry',
        severity: isExpired ? 'critical' : 'warning',
        name: p.name,
        category: p.category,
        barcode: p.barcode,
        badge: isExpired ? t('alert_expired_badge') : t('alert_expiring_badge'),
        badgeClass: isExpired ? 'badge-red' : 'badge-orange',
        detail: `${dayText} · Stock: ${Number(p.stock || 0)} ${esc(p.unit || '')}`,
        actionLabel: isExpired ? 'Write Off (-)' : 'Adjust Stock',
        actionMode: 'OUT',
      });
    }

    return {
      threshold,
      lowCount: lowItems.length,
      expiryCount: expItems.length,
      alerts,
    };
  }

  function renderNotificationsDrawer() {
    const drawer = document.getElementById('notif-drawer');
    if (!drawer) return;

    const { threshold, lowCount, expiryCount, alerts } = buildActiveAlerts();
    const filter = state.notifFilter || 'all';
    const visibleAlerts =
      filter === 'low_stock'
        ? alerts.filter((a) => a.kind === 'low_stock')
        : filter === 'expiry'
        ? alerts.filter((a) => a.kind === 'expiry')
        : alerts;

    const checkedAt = state.lowStockMonitor?.checkedAt
      ? new Date(state.lowStockMonitor.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : 'Just now';

    drawer.innerHTML = `
      <div class="notif-drawer-header">
        <div class="notif-drawer-title">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--orange)" stroke-width="2.2">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
          </svg>
          <span>${t('notifications')}</span>
          <span class="badge ${alerts.length > 0 ? 'badge-red' : 'badge-green'}">${alerts.length}</span>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <button class="btn-outline" style="min-height:34px;padding:0 10px;font-size:12px;" type="button" onclick="KiranaApp.checkLowStockProducts(true)">
            ${t('low_stock_check_now')}
          </button>
          <button class="icon-btn" style="min-width:38px;min-height:38px;font-size:20px;" type="button" aria-label="Close Alerts" onclick="KiranaApp.closeNotificationsDrawer()">&times;</button>
        </div>
      </div>

      <div class="notif-drawer-tabs">
        <button class="notif-tab-btn ${filter === 'all' ? 'active' : ''}" type="button" onclick="KiranaApp.setNotifFilter('all')">
          ${t('alerts_all')} (${alerts.length})
        </button>
        <button class="notif-tab-btn ${filter === 'low_stock' ? 'active' : ''}" type="button" onclick="KiranaApp.setNotifFilter('low_stock')">
          ${t('alerts_low_stock')} (${lowCount})
        </button>
        <button class="notif-tab-btn ${filter === 'expiry' ? 'active' : ''}" type="button" onclick="KiranaApp.setNotifFilter('expiry')">
          ${t('alerts_expiry')} (${expiryCount})
        </button>
      </div>

      <div class="notif-drawer-body">
        ${
          visibleAlerts.length === 0
            ? `<div class="panel-card" style="text-align:center;margin-top:12px;">
                <div style="width:46px;height:46px;border-radius:50%;background:var(--green-soft);color:var(--green);display:inline-flex;align-items:center;justify-content:center;margin-bottom:8px;">
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
                <div style="font-weight:800;font-size:14.5px;margin-bottom:4px;">${t('alerts_clear_title')}</div>
                <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.45;margin-bottom:12px;">
                  ${state.products.length === 0 ? 'Add products with stock levels or expiry dates to monitor alerts automatically.' : t('alerts_clear_desc')}
                </div>
                <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
                  <button class="btn-orange" style="min-height:36px;padding:6px 12px;font-size:12.5px;" onclick="KiranaApp.closeNotificationsDrawer();KiranaApp.navigate('products');">${t('nav_products')}</button>
                  <button class="btn-outline" style="min-height:36px;padding:6px 12px;font-size:12.5px;" onclick="KiranaApp.closeNotificationsDrawer();KiranaApp.navigate('stock');">${t('nav_stock')}</button>
                </div>
              </div>`
            : visibleAlerts
                .map((item) => {
                  const iconSvg =
                    item.kind === 'low_stock'
                      ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
                      : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';

                  return `
                    <div class="notif-list-item ${item.severity}">
                      <div class="notif-item-icon ${item.severity}">${iconSvg}</div>
                      <div class="notif-item-main">
                        <div class="notif-item-top">
                          <span class="notif-item-name">${esc(item.name)}</span>
                          <span class="badge ${item.badgeClass}">${esc(item.badge)}</span>
                        </div>
                        <div class="notif-item-meta">${item.detail}</div>
                        <div class="notif-item-actions">
                          <span style="font-size:11px;color:var(--text-muted);">${esc(item.category || '')}${item.barcode ? ` · #${esc(item.barcode)}` : ''}</span>
                          <button
                            class="${item.kind === 'low_stock' ? 'btn-green' : 'btn-outline'}"
                            style="min-height:30px;padding:3px 10px;font-size:11.5px;"
                            type="button"
                            onclick="KiranaApp.closeNotificationsDrawer();KiranaApp.openStockAdjustModal('${item.productId}', '${item.actionMode}')"
                          >
                            ${esc(item.actionLabel)}
                          </button>
                        </div>
                      </div>
                    </div>
                  `;
                })
                .join('')
        }
      </div>

      <div class="notif-drawer-footer">
        <div style="font-size:11px;color:var(--text-muted);">
          Threshold &lt; ${threshold}<br>Checked: <strong>${esc(checkedAt)}</strong>
        </div>
        <button class="btn-orange" style="min-height:36px;padding:6px 12px;font-size:12.5px;" type="button" onclick="KiranaApp.closeNotificationsDrawer();KiranaApp.navigate('stock');">
          Manage Stock &rarr;
        </button>
      </div>
    `;
  }

  async function openNotificationsDrawer() {
    state.notifDrawerOpen = true;
    await checkLowStockProducts(false, false);
    updateAlertBadge();
    renderNotificationsDrawer();
    document.getElementById('notif-backdrop').classList.remove('hidden');
    const drawer = document.getElementById('notif-drawer');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
  }

  function closeNotificationsDrawer() {
    state.notifDrawerOpen = false;
    document.getElementById('notif-backdrop').classList.add('hidden');
    const drawer = document.getElementById('notif-drawer');
    if (drawer) {
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
    }
  }

  function setNotifFilter(filter) {
    state.notifFilter = filter;
    renderNotificationsDrawer();
  }

  function openCategoryModal() {
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">Add Product Category</h3>
        <button class="icon-btn" style="min-width:36px;min-height:36px;" onclick="KiranaApp.closeModal()">&times;</button>
      </div>
      <form id="cat-form" class="form-grid">
        <div class="form-field" style="grid-column:1 / -1;">
          <label>Category Name *</label>
          <input type="text" id="new-cat-name" class="form-control" required placeholder="e.g. Dry Fruits & Spices" />
        </div>
        <div style="grid-column:1 / -1;display:flex;gap:10px;justify-content:flex-end;">
          <button type="button" class="btn-outline" onclick="KiranaApp.closeModal()">Cancel</button>
          <button type="submit" class="btn-orange">Add Category</button>
        </div>
      </form>
    `);
    document.getElementById('cat-form').onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('new-cat-name').value.trim();
      if (!name) return;
      if (state.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
        showToast('Category already exists', 'error');
        return;
      }
      await KiranaDB.put('categories', { id: KiranaDB.uid('cat'), name, system: false });
      await reloadData();
      closeModal();
      showToast('Category added', 'success');
    };
  }

  function openApkGuideModal() {
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">Android APK Build Instructions</h3>
        <button class="icon-btn" style="min-width:36px;min-height:36px;" onclick="KiranaApp.closeModal()">&times;</button>
      </div>
      <div style="font-size:13px;line-height:1.55;color:var(--text-secondary);">
        <p><strong>1. Prerequisites:</strong> Android Studio (Ladybug or newer) or JDK 17 + Android SDK 36.</p>
        <p><strong>2. Debug APK:</strong> Open project root and run <code>gradle :app:assembleDebug</code> (or Build &rarr; Build APK(s) in Android Studio). Output: <code>app/build/outputs/apk/debug/app-debug.apk</code>.</p>
        <p><strong>3. Release Signed APK / AAB:</strong> Configure your upload keystore environment variables (<code>KEYSTORE_PATH</code>, <code>STORE_PASSWORD</code>, <code>KEY_PASSWORD</code>) or use Android Studio &rarr; Generate Signed App Bundle / APK, then run <code>gradle :app:assembleRelease</code>.</p>
        <p><strong>4. Hardware Permissions:</strong> Grant Camera permission for live barcode scanning and Nearby Devices / Bluetooth permission for 80mm ESC/POS thermal printers.</p>
      </div>
      <div style="display:flex;justify-content:flex-end;margin-top:12px;">
        <button class="btn-orange" onclick="KiranaApp.closeModal()">Close</button>
      </div>
    `);
  }

  // ---------------- NATIVE / WEB FILE & HARDWARE BRIDGES ----------------
  function pickImage(cb) {
    state.pendingImageCallback = cb;
    if (global.AndroidPOS && typeof global.AndroidPOS.pickImage === 'function') {
      global.AndroidPOS.pickImage();
      return;
    }
    const input = document.getElementById('hidden-image-picker');
    input.value = '';
    input.onchange = () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (state.pendingImageCallback) state.pendingImageCallback(reader.result);
        state.pendingImageCallback = null;
      };
      reader.readAsDataURL(file);
    };
    input.click();
  }

  function onNativeImagePicked(dataUrl) {
    if (state.pendingImageCallback && dataUrl) {
      state.pendingImageCallback(dataUrl);
    }
    state.pendingImageCallback = null;
  }

  function refreshBluetoothPrinters(notify = true) {
    if (global.AndroidPOS && typeof global.AndroidPOS.getPairedBluetoothPrinters === 'function') {
      try {
        const list = JSON.parse(global.AndroidPOS.getPairedBluetoothPrinters());
        state.pairedPrinters = Array.isArray(list) ? list : [];
        if (notify) {
          showToast(`Found ${state.pairedPrinters.length} paired Bluetooth device(s)`, 'info');
          renderCurrentPage();
        }
      } catch (e) {
        if (notify) showToast('Grant Bluetooth permission to list printers', 'error');
      }
    }
  }

  async function testThermalPrint() {
    const sampleSale = {
      billNumber: 'TEST-80MM-001',
      createdAt: new Date().toISOString(),
      items: [
        { name: 'Test Grocery Item', unit: '1 KG', sellingPrice: 60, quantity: 1, lineTotal: 60 },
      ],
      subtotal: 60,
      discount: 0,
      gstEnabled: state.settings.gstEnabled,
      gstRate: state.settings.gstRate,
      gstMode: state.settings.gstMode,
      gstAmount: state.settings.gstEnabled ? 3 : 0,
      grandTotal: state.settings.gstEnabled && state.settings.gstMode === 'exclusive' ? 63 : 60,
      paymentMethod: 'CASH',
      paymentStatus: 'PAID',
      txRef: 'TEST-PRINT',
      notes: '80mm Printer Test',
    };
    try {
      await KiranaPrinter.printBill80mm(sampleSale, state.settings);
      showToast('Test 80mm receipt sent!', 'success');
    } catch (e) {
      showToast(e.message || 'Printer test failed', 'error');
    }
  }

  async function exportBackupFile() {
    try {
      const payload = await KiranaDB.exportAllBackup();
      const jsonStr = JSON.stringify(payload, null, 2);
      const fname = `KiranaPOS_Backup_${KiranaDB.toDateKey()}.json`;
      if (global.AndroidPOS && typeof global.AndroidPOS.saveJsonBackup === 'function') {
        global.AndroidPOS.saveJsonBackup(fname, jsonStr);
      } else {
        downloadBlob(fname, jsonStr, 'application/json');
        showToast('Backup JSON downloaded', 'success');
      }
    } catch (e) {
      showToast('Backup export failed: ' + e.message, 'error');
    }
  }

  function triggerImportBackup() {
    if (global.AndroidPOS && typeof global.AndroidPOS.openJsonBackup === 'function') {
      global.AndroidPOS.openJsonBackup();
      return;
    }
    const input = document.getElementById('hidden-json-import');
    input.value = '';
    input.onchange = async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const text = await file.text();
      await onNativeBackupImported(text);
    };
    input.click();
  }

  async function onNativeBackupImported(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      const summary = await KiranaDB.importAllBackup(parsed);
      await reloadData();
      showToast(`Restored ${summary.products} products & ${summary.sales} bills!`, 'success');
    } catch (e) {
      showToast(e.message || 'Invalid backup file', 'error');
    }
  }

  function exportActiveReportCsv() {
    const repDate = state.reportDate || KiranaDB.toDateKey();
    const repMonth = state.reportMonth || repDate.slice(0, 7);
    const data = KiranaViewsFinance.buildReportData(state, state.reportType || 'daily_sales', repDate, repMonth);
    const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [data.headers.map(csvEscape).join(','), ...data.rows.map((r) => r.map(csvEscape).join(','))].join('\n');
    const fname = `Kirana_${state.reportType || 'report'}_${KiranaDB.toDateKey()}.csv`;
    if (global.AndroidPOS && typeof global.AndroidPOS.saveCsvFile === 'function') {
      global.AndroidPOS.saveCsvFile(fname, csv);
    } else {
      downloadBlob(fname, csv, 'text/csv');
      showToast('CSV Report exported', 'success');
    }
  }

  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  // ---------------- ANDROID BACK BUTTON HANDLER ----------------
  function handleAndroidBack() {
    if (isModalOpen()) {
      closeModal();
      return 'handled';
    }
    if (state.notifDrawerOpen) {
      closeNotificationsDrawer();
      return 'handled';
    }
    if (state.mobileCartOpen) {
      state.mobileCartOpen = false;
      renderCurrentPage();
      return 'handled';
    }
    const sideNav = document.getElementById('side-nav');
    if (sideNav.classList.contains('mobile-open')) {
      closeMobileNav();
      return 'handled';
    }
    if (state.currentPage !== 'billing') {
      navigate('billing');
      return 'handled';
    }
    return 'exit';
  }

  // ---------------- GLOBAL KEYBOARD SHORTCUTS ----------------
  function focusElementSafely(el) {
    if (!el || typeof el.focus !== 'function') return;
    el.focus();
    if (typeof el.select === 'function') {
      try {
        el.select();
      } catch (_err) {
        // ignore selection error on non-selectable elements
      }
    }
  }

  function triggerNewBillShortcut() {
    if (isModalOpen()) closeModal();
    if (state.notifDrawerOpen) closeNotificationsDrawer();
    closeMobileNav();

    state.cart = [];
    state.billingDiscount = 0;
    state.billingNotes = '';
    state.billingSearch = '';
    state.mobileCartOpen = false;

    const searchInput = document.getElementById('pos-barcode-search');
    if (searchInput) searchInput.value = '';
    const clearBtn = document.getElementById('btn-clear-search');
    if (clearBtn) clearBtn.classList.add('hidden');

    navigate('billing');
    showToast(`${t('sc_f1_title')} (F1)`, 'info');
    setTimeout(() => {
      focusElementSafely(document.getElementById('pos-barcode-search'));
    }, 20);
  }

  function triggerSearchShortcut() {
    if (isModalOpen()) closeModal();
    if (state.notifDrawerOpen) closeNotificationsDrawer();
    closeMobileNav();

    if (state.currentPage === 'products') {
      setTimeout(() => {
        focusElementSafely(document.getElementById('prod-search-input'));
      }, 20);
      return;
    }

    if (state.currentPage !== 'billing') {
      navigate('billing');
    }
    setTimeout(() => {
      focusElementSafely(document.getElementById('pos-barcode-search'));
    }, 20);
  }

  async function triggerPrintInvoiceShortcut() {
    const modalOpen = isModalOpen();
    let saleToPrint = modalOpen && state.activeReceiptSale ? state.activeReceiptSale : state.lastCompletedSale;

    if (!saleToPrint && Array.isArray(state.sales) && state.sales.length > 0) {
      saleToPrint = [...state.sales].sort((a, b) =>
        (b.createdAt || '').localeCompare(a.createdAt || '')
      )[0];
    }

    if (!saleToPrint) {
      showToast('No completed invoice available to print yet.', 'info');
      return false;
    }

    try {
      await KiranaPrinter.printBill80mm(saleToPrint, state.settings);
      showToast(`Printing ${saleToPrint.billNumber} (F3)`, 'success');
      return true;
    } catch (err) {
      showToast((err && err.message) || 'Printer error — check Printer Settings', 'error');
      return false;
    }
  }

  function openShortcutsModal() {
    KiranaViewsPOS.showShortcutsModal(getCtx());
  }

  function handleGlobalKeydown(e) {
    if (!e || e.repeat) return;
    const key = e.key;
    const code = e.code;

    if (key === 'F1' || code === 'F1') {
      e.preventDefault();
      if (typeof e.stopPropagation === 'function') e.stopPropagation();
      triggerNewBillShortcut();
      return;
    }

    if (key === 'F2' || code === 'F2') {
      e.preventDefault();
      if (typeof e.stopPropagation === 'function') e.stopPropagation();
      triggerSearchShortcut();
      return;
    }

    if (key === 'F3' || code === 'F3') {
      e.preventDefault();
      if (typeof e.stopPropagation === 'function') e.stopPropagation();
      triggerPrintInvoiceShortcut();
      return;
    }

    if (key === 'F4' || code === 'F4') {
      e.preventDefault();
      if (typeof e.stopPropagation === 'function') e.stopPropagation();
      if (isModalOpen()) closeModal();
      if (state.currentPage !== 'billing') navigate('billing');
      KiranaViewsPOS.showQuickSaleModal(getCtx());
      return;
    }

    if (key === 'F8' || code === 'F8') {
      e.preventDefault();
      if (typeof e.stopPropagation === 'function') e.stopPropagation();
      if (!isModalOpen() && state.cart.length > 0) {
        if (state.currentPage !== 'billing') navigate('billing');
        KiranaViewsPOS.showPaymentModal(getCtx(), 'CASH');
      } else if (state.cart.length === 0) {
        showToast('Add items to the cart before Cash checkout (F8).', 'info');
      }
      return;
    }

    if (key === 'F9' || code === 'F9') {
      e.preventDefault();
      if (typeof e.stopPropagation === 'function') e.stopPropagation();
      if (!isModalOpen() && state.cart.length > 0) {
        if (state.currentPage !== 'billing') navigate('billing');
        KiranaViewsPOS.showPaymentModal(getCtx(), 'UPI');
      } else if (state.cart.length === 0) {
        showToast('Add items to the cart before UPI checkout (F9).', 'info');
      }
      return;
    }

    if (key === 'Escape') {
      if (isModalOpen()) {
        e.preventDefault();
        closeModal();
      } else if (state.notifDrawerOpen) {
        e.preventDefault();
        closeNotificationsDrawer();
      } else if (state.mobileCartOpen) {
        e.preventDefault();
        state.mobileCartOpen = false;
        renderCurrentPage();
      }
      return;
    }

    const target = e.target;
    const isTyping =
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
    if (!isTyping && !e.ctrlKey && !e.metaKey && !e.altKey && key === '?') {
      e.preventDefault();
      openShortcutsModal();
    }
  }

  // ---------------- BOOTSTRAP ----------------
  async function boot() {
    // Bind top chrome listeners
    document.getElementById('btn-toggle-nav').onclick = () => {
      const side = document.getElementById('side-nav');
      if (window.innerWidth <= 960) {
        side.classList.toggle('mobile-open');
        document.getElementById('nav-backdrop').classList.toggle('hidden');
      } else {
        side.classList.toggle('collapsed');
      }
    };
    document.getElementById('btn-close-nav').onclick = closeMobileNav;
    document.getElementById('nav-backdrop').onclick = closeMobileNav;
    document.getElementById('header-shop-click').onclick = () => navigate('dashboard');
    document.getElementById('btn-notifications').onclick = openNotificationsDrawer;
    document.getElementById('notif-backdrop').onclick = closeNotificationsDrawer;
    const shortcutsBtn = document.getElementById('btn-shortcuts-help');
    if (shortcutsBtn) shortcutsBtn.onclick = openShortcutsModal;

    document.getElementById('btn-lang-toggle').onclick = async () => {
      const nextLang = KiranaI18n.getLang() === 'en' ? 'hi' : 'en';
      await KiranaDB.saveSettings({ language: nextLang });
      await reloadData();
    };

    const searchInput = document.getElementById('pos-barcode-search');
    const clearBtn = document.getElementById('btn-clear-search');
    const goBtn = document.getElementById('btn-search-submit');
    const inlineScanBtn = document.getElementById('btn-inline-barcode-scan');
    const syncSearchActionBtns = () => {
      const hasText = !!(searchInput && searchInput.value.trim());
      if (clearBtn) clearBtn.classList.toggle('hidden', !searchInput.value);
      if (goBtn) goBtn.classList.toggle('hidden', !hasText);
    };
    let lastSearchSubmitAt = 0;
    const triggerManualSearchScan = () => {
      const val = (searchInput.value || '').trim();
      if (!val) return;
      const now = Date.now();
      if (now - lastSearchSubmitAt < 120) return;
      lastSearchSubmitAt = now;
      handleBarcodeScan(val, 'manual');
    };
    searchInput.addEventListener('input', () => {
      state.billingSearch = searchInput.value;
      syncSearchActionBtns();
      if (state.currentPage === 'billing') renderCurrentPage();
    });
    searchInput.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.keyCode === 13) && searchInput.value.trim()) {
        e.preventDefault();
        triggerManualSearchScan();
      }
    });
    searchInput.addEventListener('search', () => {
      if (searchInput.value.trim()) {
        triggerManualSearchScan();
      } else {
        state.billingSearch = '';
        syncSearchActionBtns();
        if (state.currentPage === 'billing') renderCurrentPage();
      }
    });
    if (goBtn) {
      goBtn.onclick = triggerManualSearchScan;
    }
    clearBtn.onclick = () => {
      searchInput.value = '';
      state.billingSearch = '';
      syncSearchActionBtns();
      renderCurrentPage();
    };
    if (inlineScanBtn) {
      inlineScanBtn.onclick = () => {
        KiranaScanner.openCameraScanner('billing');
      };
    }
    document.getElementById('btn-camera-scan').onclick = () => {
      KiranaScanner.openCameraScanner('billing');
    };

    document.getElementById('modal-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'modal-overlay') closeModal();
    });

    window.addEventListener('keydown', handleGlobalKeydown, true);

    KiranaScanner.init({
      onBillingScan: (code, source) => handleBarcodeScan(code, source || 'camera'),
      onFormScan: (code) => {
        const bcInput = document.getElementById('pf-barcode');
        if (bcInput) {
          bcInput.value = code;
          showToast('Barcode scanned: ' + code, 'success');
        }
      },
    });

    // Open IndexedDB and show RailOne shimmer skeleton cleanly before revealing POS
    try {
      await KiranaDB.openDB();
      await reloadData();
      if (dbUnsubscribe) dbUnsubscribe();
      dbUnsubscribe = KiranaDB.subscribe(async (ev) => {
        if (!ev) return;
        if (ev.storeName === 'sales' || ev.storeName === 'expenses' || ev.storeName === 'all') {
          const [latestSales, latestExpenses, perf] = await Promise.all([
            KiranaDB.getAll('sales'),
            KiranaDB.getAll('expenses'),
            KiranaDB.getLastNDaysOrderTrendsFromDB(7, KiranaI18n.getLang()),
          ]);
          state.sales = latestSales;
          state.expenses = latestExpenses;
          state.performance7d = perf;
          await refreshTodayOrderSummary(false);
          if (state.currentPage === 'dashboard' || state.currentPage === 'performance') {
            renderCurrentPage();
          }
        }
      });
      startLowStockMonitor(30000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkLowStockProducts(false, true);
          refreshTodayOrderSummary(false);
        }
      });
      setTimeout(() => {
        document.getElementById('loading-screen').classList.add('hidden');
        document.getElementById('app-shell').classList.remove('hidden');
      }, 450);
    } catch (err) {
      showToast('Failed to initialize local database: ' + err.message, 'error');
    }
  }

  // Expose public action hooks for inline event handlers & native bridge
  global.KiranaApp = {
    navigate,
    setCategory: (c) => { state.selectedCategory = c; renderCurrentPage(); },
    addToCart,
    addQuickSaleToCart,
    submitInlineQuickSale,
    openQuickSaleModal: (prefillName) => KiranaViewsPOS.showQuickSaleModal(getCtx(), prefillName),
    stepCartQty,
    setCartQty,
    removeFromCart,
    clearCart,
    setBillingDiscount: (v) => { state.billingDiscount = Number(v) || 0; renderCurrentPage(); },
    setBillingNotes: (v) => { state.billingNotes = v; },
    toggleMobileCart: (open) => { state.mobileCartOpen = open; renderCurrentPage(); },
    openPaymentModal: (m) => KiranaViewsPOS.showPaymentModal(getCtx(), m),
    viewSaleReceipt: (saleId) => {
      const s = state.sales.find((x) => x.id === saleId);
      if (s) {
        state.activeReceiptSale = s;
        KiranaViewsPOS.showReceiptPreviewModal(getCtx(), s);
      }
    },
    reprintSale: async (saleId) => {
      const s = state.sales.find((x) => x.id === saleId);
      if (!s) return;
      try {
        await KiranaPrinter.printBill80mm(s, state.settings);
        showToast('80mm receipt sent to printer', 'success');
      } catch (e) {
        showToast(e.message || 'Print failed', 'error');
      }
    },
    openProductModal: (init) => KiranaViewsInventory.openProductModal(getCtx(), init),
    editProductById: (id) => {
      const p = state.products.find((x) => x.id === id);
      if (p) KiranaViewsInventory.openProductModal(getCtx(), p);
    },
    deleteProduct: async (id) => {
      if (!confirm('Delete this product?')) return;
      await KiranaDB.remove('products', id);
      await reloadData();
      showToast('Product deleted', 'info');
    },
    setProductSearch: (v) => { state.productSearch = v; renderCurrentPage(); },
    setProductCatFilter: (v) => { state.productCatFilter = v; renderCurrentPage(); },
    openCategoryModal,
    setStockTab: (tab) => { state.stockTab = tab; renderCurrentPage(); },
    openStockAdjustModal: (id, mode) => KiranaViewsInventory.openStockAdjustModal(getCtx(), id, mode),
    setSalesFilter: (f) => { state.salesFilter = f; renderCurrentPage(); },
    setSalesCustomDate: (k, v) => { state[k] = v; renderCurrentPage(); },
    setPurchaseMeta: (k, v) => { state[k] = v; },
    addPurchaseLine: () => {
      const pid = document.getElementById('pur-prod-select')?.value;
      const qty = Number(document.getElementById('pur-item-qty')?.value);
      const cost = Number(document.getElementById('pur-item-cost')?.value);
      const sell = document.getElementById('pur-item-sell')?.value;
      const prod = state.products.find((p) => p.id === pid);
      if (!prod || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(cost) || cost < 0) {
        showToast('Select a product and enter valid quantity & purchase cost.', 'error');
        return;
      }
      state.purchaseDraft.push({
        productId: prod.id,
        name: prod.name,
        quantity: qty,
        purchasePrice: cost,
        sellingPrice: sell,
      });
      renderCurrentPage();
    },
    removePurchaseLine: (idx) => { state.purchaseDraft.splice(idx, 1); renderCurrentPage(); },
    commitPurchase: async () => {
      if (state.purchaseDraft.length === 0) return;
      try {
        await KiranaDB.commitPurchaseEntry({
          invoiceRef: state.purInvoice,
          dateKey: state.purDate || KiranaDB.toDateKey(),
          supplierNote: state.purNote,
          items: state.purchaseDraft,
        });
        state.purchaseDraft = [];
        state.purInvoice = '';
        state.purNote = '';
        await reloadData();
        showToast('Purchase saved & stock updated!', 'success');
      } catch (e) {
        showToast(e.message || 'Purchase failed', 'error');
      }
    },
    openExpenseModal: (init) => KiranaViewsFinance.openExpenseModal(getCtx(), init),
    editExpenseById: (id) => {
      const ex = state.expenses.find((x) => x.id === id);
      if (ex) KiranaViewsFinance.openExpenseModal(getCtx(), ex);
    },
    setExpenseCatFilter: (c) => { state.expenseCatFilter = c; renderCurrentPage(); },
    submitExpense: async (e) => {
      e.preventDefault();
      const name = document.getElementById('exp-name').value.trim();
      const amount = Number(document.getElementById('exp-amount').value);
      const category = document.getElementById('exp-cat')?.value || 'Other';
      const dateKey = document.getElementById('exp-date').value || KiranaDB.toDateKey();
      const description = document.getElementById('exp-desc').value.trim();
      try {
        await KiranaDB.saveExpense({
          name,
          amount,
          category,
          dateKey,
          description,
        });
        await reloadData();
        showToast('Expense saved', 'success');
      } catch (err) {
        showToast(err.message || 'Enter valid expense name and amount.', 'error');
      }
    },
    deleteExpense: async (id) => {
      await KiranaDB.remove('expenses', id);
      await reloadData();
      showToast('Expense removed', 'info');
    },
    setReportType: (rt) => { state.reportType = rt; renderCurrentPage(); },
    setReportDate: (d) => { state.reportDate = d; renderCurrentPage(); },
    setReportMonth: (m) => { state.reportMonth = m; renderCurrentPage(); },
    exportActiveReportCsv,
    saveSettingsForm: async (e) => {
      e.preventDefault();
      const btSel = document.getElementById('set-bt-printer');
      const btOpt = btSel?.options[btSel.selectedIndex];
      await KiranaDB.saveSettings({
        shopName: document.getElementById('set-shop-name').value.trim() || 'SK Kirana',
        shopAddress: document.getElementById('set-shop-addr').value.trim(),
        shopPhone: document.getElementById('set-shop-phone').value.trim(),
        receiptFooter: document.getElementById('set-footer').value.trim(),
        merchantUpiId: document.getElementById('set-upi-id').value.trim(),
        upiIntegrationMode: document.getElementById('set-upi-mode').value,
        upiGatewayEndpoint: document.getElementById('set-gw-url').value.trim(),
        upiGatewayAuthHeader: document.getElementById('set-gw-auth').value.trim(),
        language: document.getElementById('set-lang').value,
        gstEnabled: document.getElementById('set-gst-enabled').value === 'true',
        gstRate: Number(document.getElementById('set-gst-rate').value) || 0,
        gstMode: document.getElementById('set-gst-mode').value,
        lowStockThreshold: Number(document.getElementById('set-low-stock').value) || 5,
        allowNegativeStock: document.getElementById('set-neg-stock').value === 'true',
        printerType: document.getElementById('set-printer-type').value,
        printerBtAddress: btSel?.value || '',
        printerBtName: btOpt?.getAttribute('data-name') || '',
        autoPrintReceipt: document.getElementById('set-auto-print').value === 'true',
      });
      await reloadData();
      showToast('Settings saved', 'success');
    },
    pickShopLogo: () => {
      pickImage(async (dataUrl) => {
        await KiranaDB.saveSettings({ shopLogo: dataUrl });
        await reloadData();
        showToast('Shop logo updated', 'success');
      });
    },
    clearShopLogo: async () => {
      await KiranaDB.saveSettings({ shopLogo: '' });
      await reloadData();
    },
    refreshBluetoothPrinters: () => refreshBluetoothPrinters(true),
    testThermalPrint,
    exportBackupFile,
    triggerImportBackup,
    openApkGuideModal,
    openModal,
    closeModal,
    onNativeImagePicked,
    onNativeBackupImported,
    handleAndroidBack,
    checkLowStockProducts,
    checkProductsBelowThreshold: checkLowStockProducts,
    scrollToLowStockPanel: () => {
      const panel = document.getElementById('dashboard-low-stock-panel');
      if (panel && typeof panel.scrollIntoView === 'function') {
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    refreshTodayOrderSummary,
    refreshPerformanceTrends,
    setPerfChartMode: (mode) => {
      state.perfChartMode = mode === 'compare' ? 'compare' : 'sales';
      renderCurrentPage();
    },
    openNotificationsDrawer,
    closeNotificationsDrawer,
    setNotifFilter,
    handleBarcodeScan,
    getCtx,
    handleGlobalKeydown,
    triggerNewBillShortcut,
    triggerSearchShortcut,
    triggerPrintInvoiceShortcut,
    openShortcutsModal,
  };

  document.addEventListener('DOMContentLoaded', boot);
})(typeof window !== 'undefined' ? window : globalThis);
