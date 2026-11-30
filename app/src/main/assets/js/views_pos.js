/**
 * Dashboard & Billing POS Views + Cash/UPI Payment & Receipt Modals
 */
(function (global) {
  'use strict';

  function renderDashboard(ctx) {
    const { state, t, fmt, esc, navigate } = ctx;
    const today = KiranaDB.toDateKey();
    const monthPrefix = today.slice(0, 7); // YYYY-MM

    const todaySales = state.sales.filter((s) => s.dateKey === today);
    const monthSales = state.sales.filter((s) => (s.dateKey || '').startsWith(monthPrefix));

    const todaySalesTotal = todaySales.reduce((a, s) => a + Number(s.grandTotal || 0), 0);
    const todayGrossProfit = todaySales.reduce((a, s) => a + Number(s.grossProfit || 0), 0);
    const todayExpensesTotal = state.expenses
      .filter((e) => e.dateKey === today)
      .reduce((a, e) => a + Number(e.amount || 0), 0);
    const todayNetProfit = todayGrossProfit - todayExpensesTotal;

    const monthSalesTotal = monthSales.reduce((a, s) => a + Number(s.grandTotal || 0), 0);
    const monthGrossProfit = monthSales.reduce((a, s) => a + Number(s.grossProfit || 0), 0);
    const monthExpensesTotal = state.expenses
      .filter((e) => (e.dateKey || '').startsWith(monthPrefix))
      .reduce((a, e) => a + Number(e.amount || 0), 0);
    const monthNetProfit = monthGrossProfit - monthExpensesTotal;

    const totalProducts = state.products.length;
    const totalStock = state.products.reduce((a, p) => a + Math.max(0, Number(p.stock || 0)), 0);
    const monitor = state.lowStockMonitor;
    const threshold = monitor && monitor.threshold !== undefined
      ? Number(monitor.threshold)
      : Number(state.settings.lowStockThreshold ?? 5);
    const lowStockItems = monitor && Array.isArray(monitor.items)
      ? monitor.items
      : KiranaDB.checkProductsBelowThreshold(state.products, threshold).items;

    const recentSales = [...state.sales]
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 6);

    const lang = (global.KiranaI18n && KiranaI18n.getLang()) || 'en';
    const series7d = buildLast7DaysSalesSeries(state.sales, lang);
    const sevenDayTotal = series7d.reduce((sum, d) => sum + d.salesTotal, 0);
    const sevenDayBills = series7d.reduce((sum, d) => sum + d.billCount, 0);
    const todaySummary =
      state.todayOrderSummary && state.todayOrderSummary.dateKey === today
        ? state.todayOrderSummary
        : KiranaDB.aggregateOrdersForDate(state.sales, state.expenses, today);

    return `
      <div class="page-header-row">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <h1 class="page-title">${t('nav_dashboard')}</h1>
          <button
            id="dashboard-header-alert-badge"
            type="button"
            class="dashboard-alert-badge ${lowStockItems.length > 0 ? '' : 'hidden'}"
            onclick="KiranaApp.scrollToLowStockPanel()"
            title="${esc(t('low_stock_alert_title'))}"
          >
            <span class="dashboard-alert-dot"></span>
            <span id="dashboard-header-alert-text">${esc(t('low_stock_alert_badge'))}: ${lowStockItems.length}</span>
          </button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-orange" onclick="KiranaApp.navigate('billing')">+ ${t('nav_billing')}</button>
          <button class="btn-outline" onclick="KiranaApp.openProductModal(null)">+ ${t('add_product')}</button>
          <button class="btn-outline" onclick="KiranaApp.openExpenseModal(null)">+ ${t('new_expense')}</button>
          <button class="btn-outline" onclick="KiranaApp.navigate('purchase_entry')">${t('nav_purchase_entry')}</button>
          <button class="btn-outline" onclick="KiranaApp.navigate('expenses')">${t('nav_expenses')}</button>
        </div>
      </div>

      ${renderDashboardTabs(ctx, 'dashboard')}

      <div id="dashboard-today-summary-card" class="panel-card today-summary-card">
        ${renderTodayOrderSummaryCardHtml(ctx, todaySummary)}
      </div>

      <div class="kpi-grid">
        <div class="kpi-card accent-orange">
          <div class="kpi-label">${t('today_sales')}</div>
          <div id="kpi-today-sales" class="kpi-value">${fmt(todaySummary.totalSales)}</div>
          <div id="kpi-today-sales-sub" class="cart-item-sub">${todaySummary.orderCount} bills today</div>
        </div>
        <div class="kpi-card accent-green">
          <div class="kpi-label">${t('today_profit')}</div>
          <div id="kpi-today-profit" class="kpi-value" style="color:${todaySummary.netProfit >= 0 ? 'var(--green)' : 'var(--red)'}">${fmt(todaySummary.netProfit)}</div>
          <div id="kpi-today-profit-sub" class="cart-item-sub">Gross: ${fmt(todaySummary.orderProfit)}</div>
        </div>
        <div class="kpi-card accent-blue">
          <div class="kpi-label">${t('total_products')}</div>
          <div class="kpi-value">${totalProducts}</div>
          <div class="cart-item-sub">${state.categories.length} categories</div>
        </div>
        <div class="kpi-card accent-blue">
          <div class="kpi-label">${t('total_stock')}</div>
          <div class="kpi-value">${Number(totalStock.toFixed(2))}</div>
          <div class="cart-item-sub">Available inventory units</div>
        </div>
        <div class="kpi-card accent-red" style="cursor:pointer;" onclick="KiranaApp.scrollToLowStockPanel()">
          <div class="kpi-label-row">
            <span class="kpi-label">${t('low_stock_products')}</span>
            <span id="kpi-low-stock-badge" class="kpi-alert-badge ${lowStockItems.length > 0 ? '' : 'hidden'}">${esc(t('alert_pill_short'))} · ${lowStockItems.length}</span>
          </div>
          <div id="kpi-low-stock-count" class="kpi-value" style="color:${lowStockItems.length ? 'var(--red)' : 'var(--green)'}">${lowStockItems.length}</div>
          <div id="kpi-low-stock-sub" class="cart-item-sub">Below threshold (&lt; ${threshold})</div>
        </div>
        <div class="kpi-card accent-red">
          <div class="kpi-label">${t('today_expenses')}</div>
          <div class="kpi-value">${fmt(todayExpensesTotal)}</div>
          <div class="cart-item-sub">Month: ${fmt(monthExpensesTotal)}</div>
        </div>
        <div class="kpi-card accent-orange">
          <div class="kpi-label">${t('monthly_sales')}</div>
          <div class="kpi-value">${fmt(monthSalesTotal)}</div>
          <div class="cart-item-sub">${monthSales.length} bills this month</div>
        </div>
        <div class="kpi-card accent-green">
          <div class="kpi-label">${t('monthly_profit')}</div>
          <div class="kpi-value" style="color:${monthNetProfit >= 0 ? 'var(--green)' : 'var(--red)'}">${fmt(monthNetProfit)}</div>
          <div class="cart-item-sub">After operating expenses</div>
        </div>
      </div>

      <div class="panel-card">
        <div class="dashboard-chart-header">
          <div>
            <h3 class="panel-title" style="margin-bottom:2px;">${t('sales_trend_7d')}</h3>
            <div class="cart-item-sub">${t('sales_trend_sub')}</div>
          </div>
          <div class="chart-summary-pills">
            <span class="badge badge-orange">${t('seven_day_total')}: ${fmt(sevenDayTotal)}</span>
            <span class="badge badge-blue">${sevenDayBills} ${t('bills_count_label')}</span>
          </div>
        </div>
        <div id="dashboard-sales-chart" class="dashboard-chart-wrap" aria-label="${esc(t('sales_trend_7d'))}"></div>
        ${sevenDayBills === 0 ? `<div class="alert-banner alert-info" style="margin-top:10px;margin-bottom:0;">${t('no_sales_7d')}</div>` : ''}
      </div>

      <div class="two-col-grid">
        <div id="dashboard-low-stock-panel" class="panel-card">
          ${renderLowStockAlertListHtml(ctx, lowStockItems, threshold, monitor?.checkedAt, totalProducts)}
        </div>

        <div class="panel-card">
          <h3 class="panel-title">
            <span>Recent Bills</span>
            <button class="btn-outline" style="min-height:32px;padding:4px 10px;font-size:12px;" onclick="KiranaApp.navigate('sales_history')">All Bills</button>
          </h3>
          ${
            recentSales.length === 0
              ? `<div class="alert-banner alert-info">No bills generated yet. Go to Billing to ring up your first sale!</div>`
              : `<div class="table-wrap"><table class="pos-table">
                  <thead><tr><th>Bill #</th><th>Mode</th><th>Total</th><th>Action</th></tr></thead>
                  <tbody>
                    ${recentSales.map((s) => `
                      <tr>
                        <td><strong>${esc(s.billNumber)}</strong><br><small>${new Date(s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></td>
                        <td><span class="badge ${s.paymentMethod === 'UPI' ? 'badge-blue' : 'badge-green'}">${esc(s.paymentMethod)}</span></td>
                        <td><strong>${fmt(s.grandTotal)}</strong></td>
                        <td><button class="btn-outline" style="min-height:30px;padding:3px 9px;font-size:11.5px;" onclick="KiranaApp.viewSaleReceipt('${s.id}')">80mm Bill</button></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table></div>`
          }
        </div>
      </div>
    `;
  }

  function computeCartTotals(state) {
    const subtotal = state.cart.reduce((sum, item) => sum + Number(item.sellingPrice) * Number(item.quantity), 0);
    const cleanSub = Number(subtotal.toFixed(2));
    const discount = Math.min(cleanSub, Math.max(0, Number(state.billingDiscount) || 0));
    const taxable = Math.max(0, cleanSub - discount);
    const settings = state.settings;
    let gstAmount = 0;
    let grandTotal = taxable;
    if (settings.gstEnabled) {
      const rate = Number(settings.gstRate) || 0;
      if (settings.gstMode === 'inclusive') {
        gstAmount = Number((taxable - taxable / (1 + rate / 100)).toFixed(2));
        grandTotal = Number(taxable.toFixed(2));
      } else {
        gstAmount = Number(((taxable * rate) / 100).toFixed(2));
        grandTotal = Number((taxable + gstAmount).toFixed(2));
      }
    } else {
      grandTotal = Number(taxable.toFixed(2));
    }
    return { subtotal: cleanSub, discount, gstAmount, grandTotal };
  }

  function categoryPlaceholderSvg(cat) {
    return `<svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="#94a3b8" stroke-width="2">
      <rect x="8" y="10" width="32" height="28" rx="6" fill="#ffffff"/>
      <path d="M16 20h16M16 27h10"/>
    </svg>`;
  }

  function renderBilling(ctx) {
    const { state, t, tCategory, fmt, esc } = ctx;
    const catList = ['All Products', ...state.categories.map((c) => c.name)];
    const query = (state.billingSearch || '').trim().toLowerCase();

    const filteredProducts = state.products.filter((p) => {
      const catMatch = state.selectedCategory === 'All Products' || p.category === state.selectedCategory;
      if (!catMatch) return false;
      if (!query) return true;
      return (
        (p.name || '').toLowerCase().includes(query) ||
        (p.barcode || '').toLowerCase().includes(query) ||
        (p.sku || '').toLowerCase().includes(query) ||
        (p.category || '').toLowerCase().includes(query)
      );
    });

    const totals = computeCartTotals(state);
    const threshold = Number(state.settings.lowStockThreshold ?? 5);
    const totalQtyCount = state.cart.reduce((a, c) => a + Number(c.quantity || 0), 0);

    return `
      <div class="billing-layout">
        <!-- Left Panel: Product Categories -->
        <aside class="billing-categories">
          ${catList.map((catName) => {
            const count = catName === 'All Products'
              ? state.products.length
              : state.products.filter((p) => p.category === catName).length;
            const active = state.selectedCategory === catName ? 'active' : '';
            return `
              <button class="cat-btn ${active}" type="button" onclick="KiranaApp.setCategory('${esc(catName)}')">
                <span>${esc(tCategory(catName))}</span>
                <span class="cat-count">${count}</span>
              </button>
            `;
          }).join('')}
        </aside>

        <!-- Center Panel: Product Grid -->
        <section class="billing-products-pane">
          <div class="billing-pane-toolbar">
            <div class="billing-pane-title">
              <span>${esc(tCategory(state.selectedCategory))}</span>
              <span class="badge badge-orange">${filteredProducts.length}</span>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button id="btn-billing-toolbar-scan" class="btn-outline" style="min-height:36px;padding:6px 11px;font-size:12.5px;border-color:var(--orange);color:var(--orange-dark);" type="button" onclick="KiranaScanner.openCameraScanner('billing')">
                ${t('scan_camera')}
              </button>
              <button id="btn-quick-sale-toolbar" class="btn-dark" style="min-height:36px;padding:6px 12px;font-size:12.5px;" type="button" onclick="KiranaApp.openQuickSaleModal()">
                + ${t('quick_sale')} <kbd class="kbd-inline">F4</kbd>
              </button>
              <button class="btn-outline" style="min-height:36px;padding:6px 11px;font-size:12.5px;" type="button" onclick="KiranaApp.navigate('products')">
                ${t('nav_products')}
              </button>
              <button class="btn-orange" style="min-height:36px;padding:6px 12px;font-size:12.5px;" type="button" onclick="KiranaApp.openProductModal(${state.selectedCategory !== 'All Products' ? `{ category: '${esc(state.selectedCategory.replace(/\\/g, '\\\\').replace(/'/g, "\\'"))}' }` : 'null'})">
                + ${t('add_product')}
              </button>
            </div>
          </div>
          <div class="shortcut-strip hide-xs" aria-label="${esc(t('shortcuts_title'))}">
            <button type="button" class="shortcut-chip" onclick="KiranaApp.triggerNewBillShortcut()"><kbd class="kbd-badge">F1</kbd> ${esc(t('sc_f1_title'))}</button>
            <button type="button" class="shortcut-chip" onclick="KiranaApp.triggerSearchShortcut()"><kbd class="kbd-badge">F2</kbd> ${esc(t('sc_f2_title'))}</button>
            <button type="button" class="shortcut-chip" onclick="KiranaApp.triggerPrintInvoiceShortcut()"><kbd class="kbd-badge">F3</kbd> ${esc(t('sc_f3_title'))}</button>
            <button type="button" class="shortcut-chip" onclick="KiranaApp.openQuickSaleModal()"><kbd class="kbd-badge">F4</kbd> ${esc(t('sc_f4_title'))}</button>
            <button type="button" class="shortcut-chip" onclick="KiranaApp.openShortcutsModal()"><kbd class="kbd-badge">?</kbd> ${esc(t('shortcuts_label'))}</button>
          </div>
          <form id="inline-quick-sale-form" class="quick-sale-inline-bar" onsubmit="KiranaApp.submitInlineQuickSale(event)">
            <span class="quick-sale-inline-label">
              <span>&#9889; ${esc(t('quick_sale'))}</span>
            </span>
            <div class="quick-sale-inline-inputs">
              <input
                type="text"
                id="inline-qs-name"
                class="quick-sale-input name-field"
                placeholder="${esc(t('quick_sale_name').replace(' *', ''))} (e.g. Misc Item, Carry Bag)"
                autocomplete="off"
                required
              />
              <input
                type="number"
                id="inline-qs-price"
                class="quick-sale-input price-field"
                min="0.01"
                step="any"
                placeholder="Price ₹ *"
                required
              />
              <input
                type="number"
                id="inline-qs-qty"
                class="quick-sale-input qty-field"
                min="0.01"
                step="any"
                value="1"
                title="${esc(t('quick_sale_qty'))}"
              />
              <button id="btn-inline-qs-add" class="btn-orange" style="min-height:38px;padding:6px 14px;font-size:13px;" type="submit">
                + ${esc(t('quick_sale_add'))}
              </button>
            </div>
          </form>

          ${
            state.products.length === 0
              ? `<div class="panel-card" style="max-width:480px;margin:28px auto;text-align:center;">
                  <h3 style="margin-top:0;">${t('no_data_title')}</h3>
                  <p style="color:var(--text-secondary);">Your store catalog is empty. Add products manually, scan barcodes, or use Quick Sale above for miscellaneous items.</p>
                  <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
                    <button class="btn-dark" type="button" onclick="KiranaApp.openQuickSaleModal()">+ ${t('quick_sale')}</button>
                    <button class="btn-orange" onclick="KiranaApp.openProductModal(null)">+ ${t('add_product')}</button>
                    <button class="btn-outline" onclick="KiranaApp.navigate('backup')">${t('import_backup')}</button>
                  </div>
                </div>`
              : filteredProducts.length === 0
              ? `<div class="panel-card" style="text-align:center;max-width:460px;margin:24px auto;">
                  <p>${state.billingSearch ? `${t('no_matching_products')} "${esc(state.billingSearch)}".` : t('no_products_in_cat')}</p>
                  <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
                    <button class="btn-dark" type="button" onclick="KiranaApp.openQuickSaleModal('${esc((state.billingSearch || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"))}')">+ ${t('quick_sale')}</button>
                    <button class="btn-orange" onclick="KiranaApp.openProductModal({ barcode: '${esc((state.billingSearch || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"))}', category: '${esc((state.selectedCategory !== 'All Products' ? state.selectedCategory : (state.categories[0]?.name || 'Grocery')).replace(/\\/g, '\\\\').replace(/'/g, "\\'"))}' })">+ ${t('add_product')}</button>
                  </div>
                </div>`
              : `<div class="product-grid">
                  ${filteredProducts.map((p) => {
                    const stk = Number(p.stock || 0);
                    const stkClass = stk <= 0 ? 'out' : stk <= threshold ? 'low' : '';
                    return `
                      <div class="pos-product-card" onclick="KiranaApp.addToCart('${p.id}')">
                        <div class="pos-product-img">
                          ${p.image ? `<img src="${p.image}" alt="${esc(p.name)}" />` : categoryPlaceholderSvg(p.category)}
                        </div>
                        <div class="pos-product-name">${esc(p.name)}</div>
                        <div class="pos-product-meta">
                          <span class="pos-price">${fmt(p.sellingPrice)}</span>
                          <span class="stock-pill ${stkClass}">${stk <= 0 ? t('out_of_stock') : `${stk} ${esc(p.unit)}`}</span>
                        </div>
                        <button class="pos-add-btn" type="button" onclick="event.stopPropagation();KiranaApp.addToCart('${p.id}')">
                          + ${t('add_to_cart')}
                        </button>
                      </div>
                    `;
                  }).join('')}
                </div>`
          }
        </section>

        <!-- Right Panel: Shopping Cart & Bottom Billing Controls -->
        <aside class="billing-cart-pane ${state.mobileCartOpen ? 'mobile-cart-open' : ''}">
          <div class="cart-header">
            <div class="cart-title">
              <span>${t('cart_title')}</span>
              <span class="badge badge-orange">${state.cart.length} items</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button id="btn-quick-sale-cart" class="btn-outline" style="min-height:34px;padding:4px 10px;font-size:12px;border-color:var(--orange);color:var(--orange-dark);" type="button" onclick="KiranaApp.openQuickSaleModal()">+ ${t('quick_sale')}</button>
              <button class="btn-danger-soft" type="button" onclick="KiranaApp.clearCart()" ${state.cart.length === 0 ? 'disabled' : ''}>${t('clear_cart')}</button>
              <button class="btn-outline close-nav-mobile" style="min-height:34px;padding:0 10px;" type="button" onclick="KiranaApp.toggleMobileCart(false)">Done</button>
            </div>
          </div>

          <div class="cart-items-list">
            ${
              state.cart.length === 0
                ? `<div style="text-align:center;color:var(--text-muted);padding:34px 16px;font-size:13px;">
                    <div>${t('cart_empty')}</div>
                    <button class="btn-outline" style="margin-top:12px;min-height:36px;padding:6px 12px;font-size:12.5px;" type="button" onclick="KiranaApp.openQuickSaleModal()">+ ${t('quick_sale')}</button>
                  </div>`
                : state.cart.map((item) => {
                    const lineTotal = Number(item.sellingPrice) * Number(item.quantity);
                    return `
                      <div class="cart-item-row">
                        <div class="cart-item-top">
                          <div>
                            <div class="cart-item-name">${esc(item.name)}</div>
                            <div class="cart-item-sub">
                              ${item.isQuickSale ? `<span class="badge badge-blue" style="margin-right:4px;">${esc(t('quick_sale_badge'))}</span>` : ''}
                              ${item.barcode ? `#${esc(item.barcode)} · ` : ''}${fmt(item.sellingPrice)} / ${esc(item.unit)}
                            </div>
                          </div>
                          <button class="cart-remove-btn" type="button" title="Remove" onclick="KiranaApp.removeFromCart('${item.productId}')">&times;</button>
                        </div>
                        <div class="cart-item-controls">
                          <div class="qty-stepper">
                            <button class="qty-btn" type="button" onclick="KiranaApp.stepCartQty('${item.productId}', -1)">&minus;</button>
                            <input
                              type="number"
                              step="any"
                              min="0.01"
                              class="qty-input"
                              value="${item.quantity}"
                              onchange="KiranaApp.setCartQty('${item.productId}', this.value)"
                            />
                            <button class="qty-btn" type="button" onclick="KiranaApp.stepCartQty('${item.productId}', 1)">+</button>
                          </div>
                          <div class="cart-line-total">${fmt(lineTotal)}</div>
                        </div>
                      </div>
                    `;
                  }).join('')
            }
          </div>

          <div class="billing-bottom-panel">
            <div class="billing-inputs-row">
              <div class="mini-input-group">
                <label>${t('discount')} (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  class="mini-input"
                  value="${state.billingDiscount || ''}"
                  placeholder="0"
                  oninput="KiranaApp.setBillingDiscount(this.value)"
                />
              </div>
              <div class="mini-input-group">
                <label>${t('notes')}</label>
                <input
                  type="text"
                  class="mini-input"
                  value="${esc(state.billingNotes)}"
                  placeholder="Optional bill note..."
                  oninput="KiranaApp.setBillingNotes(this.value)"
                />
              </div>
            </div>

            <div class="totals-box">
              <div class="total-line"><span>${t('subtotal')}</span><span>${fmt(totals.subtotal)}</span></div>
              ${totals.discount > 0 ? `<div class="total-line"><span>${t('discount')}</span><span>-${fmt(totals.discount)}</span></div>` : ''}
              ${state.settings.gstEnabled ? `<div class="total-line"><span>${t('gst_label')} (${state.settings.gstRate}% ${state.settings.gstMode === 'inclusive' ? 'Incl.' : 'Excl.'})</span><span>${fmt(totals.gstAmount)}</span></div>` : ''}
              <div class="total-line grand"><span>${t('grand_total')}</span><span>${fmt(totals.grandTotal)}</span></div>
            </div>

            <div class="payment-btn-row">
              <button class="btn-dark" type="button" onclick="KiranaApp.openPaymentModal('CASH')" ${state.cart.length === 0 ? 'disabled' : ''}>
                ${t('pay_cash')} <kbd class="kbd-inline hide-xs">F8</kbd>
              </button>
              <button class="btn-orange" type="button" onclick="KiranaApp.openPaymentModal('UPI')" ${state.cart.length === 0 ? 'disabled' : ''}>
                ${t('pay_upi')} <kbd class="kbd-inline hide-xs">F9</kbd>
              </button>
            </div>
          </div>
        </aside>

        <!-- Portrait Mobile Sticky Cart Bar -->
        <div class="mobile-cart-bar">
          <div>
            <div style="font-size:12px;color:#cbd5e1;">${state.cart.length} items (${Number(totalQtyCount.toFixed(2))} qty)</div>
            <div style="font-size:17px;font-weight:800;">${fmt(totals.grandTotal)}</div>
          </div>
          <button class="btn-orange" type="button" onclick="KiranaApp.toggleMobileCart(true)">
            ${t('cart_title')} &amp; Pay &rarr;
          </button>
        </div>
      </div>
    `;
  }

  function showPaymentModal(ctx, method) {
    const { state, t, fmt, esc, openModal, closeModal, showToast } = ctx;
    if (state.cart.length === 0) return;

    const totals = computeCartTotals(state);
    if (totals.grandTotal <= 0) {
      showToast('Grand total must be greater than ₹0 to checkout.', 'error');
      return;
    }

    const checkoutSessionId = KiranaDB.uid('chk');

    if (method === 'CASH') {
      openModal(`
        <div class="modal-header">
          <h3 class="modal-title">${t('cash_confirm_title')}</h3>
          <button class="icon-btn" style="min-width:36px;min-height:36px;" onclick="KiranaApp.closeModal()">&times;</button>
        </div>
        <div class="success-details">
          <div class="success-row"><span>Items</span><strong>${state.cart.length}</strong></div>
          <div class="success-row"><span>${t('grand_total')}</span><strong style="font-size:18px;color:var(--orange-dark);">${fmt(totals.grandTotal)}</strong></div>
        </div>
        <div class="form-field" style="margin-bottom:14px;">
          <label>Cash Tendered by Customer (₹) — Optional for Change Calc</label>
          <input type="number" id="cash-tendered-input" class="form-control" min="0" step="any" placeholder="${totals.grandTotal.toFixed(2)}" />
          <div id="cash-change-preview" style="font-size:13px;font-weight:700;color:var(--green);margin-top:4px;"></div>
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end;">
          <button class="btn-outline" onclick="KiranaApp.closeModal()">${t('cancel')}</button>
          <button class="btn-green" id="btn-confirm-cash-pay">${t('confirm')} Cash Received (${fmt(totals.grandTotal)})</button>
        </div>
      `);

      const tenderedEl = document.getElementById('cash-tendered-input');
      const changeEl = document.getElementById('cash-change-preview');
      tenderedEl.addEventListener('input', () => {
        const val = Number(tenderedEl.value);
        if (val >= totals.grandTotal) {
          changeEl.textContent = `Change to Return: ${fmt(val - totals.grandTotal)}`;
        } else if (val > 0) {
          changeEl.textContent = `Balance Remaining: ${fmt(totals.grandTotal - val)}`;
        } else {
          changeEl.textContent = '';
        }
      });

      const confirmBtn = document.getElementById('btn-confirm-cash-pay');
      confirmBtn.onclick = async () => {
        confirmBtn.disabled = true;
        try {
          const sale = await KiranaDB.commitPaidSale({
            checkoutSessionId,
            items: state.cart,
            discount: totals.discount,
            notes: state.billingNotes,
            paymentMethod: 'CASH',
            verificationMode: 'CASH_COUNTER',
            txRef: `CASH-${Date.now().toString().slice(-6)}`,
          });
          await ctx.onSaleCompleted(sale);
        } catch (err) {
          showToast(err.message || 'Failed to complete cash bill', 'error');
          confirmBtn.disabled = false;
        }
      };
      return;
    }

    // UPI PAYMENT FLOW
    const merchantUpiId = (state.settings.merchantUpiId || '').trim();
    if (!merchantUpiId || !merchantUpiId.includes('@')) {
      openModal(`
        <div class="modal-header">
          <h3 class="modal-title">Merchant UPI ID Required</h3>
          <button class="icon-btn" style="min-width:36px;min-height:36px;" onclick="KiranaApp.closeModal()">&times;</button>
        </div>
        <div class="alert-banner alert-warn">
          Please configure your valid Merchant UPI ID (e.g., <strong>shopname@okicici</strong> or <strong>9876543210@ybl</strong>) in Settings before generating Dynamic UPI QR codes.
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end;">
          <button class="btn-outline" onclick="KiranaApp.closeModal()">${t('cancel')}</button>
          <button class="btn-orange" onclick="KiranaApp.closeModal();KiranaApp.navigate('settings');">Open Settings</button>
        </div>
      `);
      return;
    }

    const pendingTxRef = KiranaPayment.generatePendingTxRef();
    const upiUri = KiranaPayment.buildUpiUri({
      merchantUpiId,
      shopName: state.settings.shopName,
      amount: totals.grandTotal,
      billRef: pendingTxRef,
      txRef: pendingTxRef,
    });
    const isGatewayMode = state.settings.upiIntegrationMode === 'gateway' && (state.settings.upiGatewayEndpoint || '').trim();

    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${t('upi_confirm_title')}</h3>
        <button class="icon-btn" style="min-width:36px;min-height:36px;" onclick="KiranaApp.closeModal()">&times;</button>
      </div>
      <div class="qr-box">
        <div style="font-size:22px;font-weight:900;color:var(--orange-dark);">${fmt(totals.grandTotal)}</div>
        <canvas id="upi-qr-canvas"></canvas>
        <div style="font-size:12px;font-weight:700;color:var(--text-primary);">UPI ID: ${esc(merchantUpiId)}</div>
        <div style="font-size:11px;color:var(--text-muted);text-align:center;">${t('scan_and_pay')}</div>
        <div style="font-size:11px;color:var(--text-secondary);">Ref: <strong>${esc(pendingTxRef)}</strong></div>
      </div>

      ${
        isGatewayMode
          ? `<div class="alert-banner alert-info">
              <strong>Gateway Verification Enabled:</strong> Click below after customer completes UPI payment to verify status from your configured merchant gateway.
            </div>
            <div style="display:flex;gap:10px;justify-content:flex-end;">
              <button class="btn-outline" onclick="KiranaApp.closeModal()">${t('cancel')}</button>
              <button class="btn-green" id="btn-gateway-verify">${t('check_gateway_upi')}</button>
            </div>`
          : `<div class="alert-banner alert-warn" style="font-size:12px;">
              ${t('upi_manual_notice')}
            </div>
            <div class="form-field" style="margin-bottom:12px;">
              <label>${t('enter_utr')}</label>
              <input type="text" id="upi-utr-input" class="form-control" placeholder="e.g. 433412894512" autocomplete="off" />
            </div>
            <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">
              <button class="btn-outline" onclick="KiranaApp.closeModal()">${t('cancel')}</button>
              <button class="btn-green" id="btn-manual-upi-confirm">${t('verify_confirm_upi')}</button>
            </div>`
      }
    `);

    const canvas = document.getElementById('upi-qr-canvas');
    try {
      KiranaPayment.renderUpiQr(canvas, upiUri);
    } catch (e) {
      showToast('Could not render QR: ' + e.message, 'error');
    }

    if (isGatewayMode) {
      const gwBtn = document.getElementById('btn-gateway-verify');
      gwBtn.onclick = async () => {
        gwBtn.disabled = true;
        gwBtn.textContent = 'Verifying...';
        try {
          const result = await KiranaPayment.verifyUpiViaGateway(state.settings, {
            txRef: pendingTxRef,
            amount: totals.grandTotal,
          });
          const sale = await KiranaDB.commitPaidSale({
            checkoutSessionId,
            items: state.cart,
            discount: totals.discount,
            notes: state.billingNotes,
            paymentMethod: 'UPI',
            verificationMode: result.mode,
            txRef: result.utr,
          });
          await ctx.onSaleCompleted(sale);
        } catch (err) {
          showToast(err.message || 'Payment not verified yet', 'error');
          gwBtn.disabled = false;
          gwBtn.textContent = t('check_gateway_upi');
        }
      };
    } else {
      const manualBtn = document.getElementById('btn-manual-upi-confirm');
      const utrInput = document.getElementById('upi-utr-input');
      manualBtn.onclick = async () => {
        const utr = (utrInput.value || '').trim();
        if (utr.length < 6 || !/^[a-zA-Z0-9_-]+$/.test(utr)) {
          showToast('Please enter a valid UPI Ref / UTR number (at least 6 alphanumeric characters).', 'error');
          return;
        }
        manualBtn.disabled = true;
        try {
          const sale = await KiranaDB.commitPaidSale({
            checkoutSessionId,
            items: state.cart,
            discount: totals.discount,
            notes: state.billingNotes,
            paymentMethod: 'UPI',
            verificationMode: 'MANUAL_CASHIER_UTR',
            txRef: utr.toUpperCase(),
          });
          await ctx.onSaleCompleted(sale);
        } catch (err) {
          showToast(err.message || 'UPI confirmation failed', 'error');
          manualBtn.disabled = false;
        }
      };
    }
  }

  function showPaymentSuccessModal(ctx, sale) {
    const { t, fmt, esc, openModal, state, showToast } = ctx;
    // Note: QR code is completely removed when this modal replaces the modal contents!
    openModal(`
      <div class="success-screen">
        <div class="success-circle">
          <svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="3">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <div class="success-title">${t('payment_successful')}</div>
        <div class="success-details">
          <div class="success-row"><span>${t('paid_amount')}</span><strong style="font-size:17px;">${fmt(sale.grandTotal)}</strong></div>
          <div class="success-row"><span>${t('payment_method')}</span><strong>${esc(sale.paymentMethod)}</strong></div>
          <div class="success-row"><span>${t('tx_reference')}</span><strong>${esc(sale.txRef)}</strong></div>
          <div class="success-row"><span>${t('bill_number')}</span><strong>${esc(sale.billNumber)}</strong></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button class="btn-dark" id="btn-success-print">${t('print_bill')} <kbd class="kbd-inline hide-xs">F3</kbd></button>
          <button class="btn-orange" id="btn-success-new-bill">${t('new_billing')} <kbd class="kbd-inline hide-xs">F1</kbd></button>
        </div>
        <div style="margin-top:10px;">
          <button class="btn-outline" style="width:100%;" onclick="KiranaApp.viewSaleReceipt('${sale.id}')">Preview 80mm Thermal Receipt</button>
        </div>
      </div>
    `);

    document.getElementById('btn-success-print').onclick = async () => {
      try {
        await KiranaPrinter.printBill80mm(sale, state.settings);
        showToast('Sent to 80mm printer!', 'success');
      } catch (e) {
        showToast(e.message || 'Printer error — check Printer Settings', 'error');
      }
    };
    document.getElementById('btn-success-new-bill').onclick = () => {
      ctx.closeModal();
      ctx.navigate('billing');
    };
  }

  function showReceiptPreviewModal(ctx, sale) {
    const { state, openModal, showToast } = ctx;
    const html = KiranaPrinter.buildReceiptHtml(sale, state.settings);
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">80mm Thermal Receipt — ${sale.billNumber}</h3>
        <button class="icon-btn" style="min-width:36px;min-height:36px;" onclick="KiranaApp.closeModal()">&times;</button>
      </div>
      <div class="thermal-preview-wrap">
        ${html}
      </div>
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:12px;">
        <button class="btn-outline" onclick="KiranaApp.closeModal()">Close</button>
        <button class="btn-orange" id="btn-modal-reprint">Print 80mm Receipt <kbd class="kbd-inline hide-xs">F3</kbd></button>
      </div>
    `);
    document.getElementById('btn-modal-reprint').onclick = async () => {
      try {
        await KiranaPrinter.printBill80mm(sale, state.settings);
        showToast('80mm receipt sent to printer', 'success');
      } catch (e) {
        showToast(e.message || 'Print failed', 'error');
      }
    };
  }

  function showShortcutsModal(ctx) {
    const { t, esc, openModal } = ctx;
    const items = [
      { key: 'F1', title: t('sc_f1_title'), desc: t('sc_f1_desc') },
      { key: 'F2', title: t('sc_f2_title'), desc: t('sc_f2_desc') },
      { key: 'F3', title: t('sc_f3_title'), desc: t('sc_f3_desc') },
      { key: 'F4', title: t('sc_f4_title'), desc: t('sc_f4_desc') },
      { key: 'F8', title: t('sc_f8_title'), desc: t('sc_f8_desc') },
      { key: 'F9', title: t('sc_f9_title'), desc: t('sc_f9_desc') },
      { key: 'Esc', title: t('sc_esc_title'), desc: t('sc_esc_desc') },
    ];
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${esc(t('shortcuts_title'))}</h3>
        <button class="icon-btn" style="min-width:36px;min-height:36px;" type="button" onclick="KiranaApp.closeModal()">&times;</button>
      </div>
      <div class="shortcut-list">
        ${items.map((it) => `
          <div class="shortcut-row">
            <div>
              <div style="font-weight:800;font-size:13.5px;color:var(--text-primary);">${esc(it.title)}</div>
              <div style="font-size:12px;color:var(--text-secondary);">${esc(it.desc)}</div>
            </div>
            <kbd class="shortcut-row-key">${esc(it.key)}</kbd>
          </div>
        `).join('')}
      </div>
      <div style="display:flex;justify-content:flex-end;margin-top:14px;">
        <button class="btn-orange" type="button" onclick="KiranaApp.closeModal()">OK</button>
      </div>
    `);
  }

  function showQuickSaleModal(ctx, prefillName) {
    const { t, fmt, esc, openModal, closeModal, showToast } = ctx;
    const presetNames = ['Misc Item', 'Carry Bag', 'Loose Grocery', 'Ice / Water', 'Packing Charge'];
    const presetPrices = [5, 10, 20, 50, 100];
    const units = ['Piece', 'Kg', 'Gram', 'Litre', 'Pack', 'Bag'];
    const initialName = String(prefillName || '').trim();

    openModal(`
      <div class="modal-header">
        <div>
          <h3 class="modal-title">${esc(t('quick_sale_title'))}</h3>
          <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${esc(t('quick_sale_sub'))}</div>
        </div>
        <button class="icon-btn" style="min-width:36px;min-height:36px;" type="button" onclick="KiranaApp.closeModal()">&times;</button>
      </div>
      <form id="quick-sale-form">
        <div class="form-field" style="margin-bottom:12px;">
          <label for="qs-name">${esc(t('quick_sale_name'))}</label>
          <input type="text" id="qs-name" class="form-control" required value="${esc(initialName)}" placeholder="e.g. Loose Coriander, Carry Bag, Misc Item" autocomplete="off" />
          <div class="quick-preset-row">
            ${presetNames.map((n) => `<button type="button" class="quick-preset-chip" data-qs-name="${esc(n)}">${esc(n)}</button>`).join('')}
          </div>
        </div>

        <div class="form-grid">
          <div class="form-field">
            <label for="qs-price">${esc(t('quick_sale_price'))}</label>
            <input type="number" id="qs-price" class="form-control" min="0.01" step="any" required placeholder="0.00" />
            <div class="quick-preset-row">
              ${presetPrices.map((p) => `<button type="button" class="quick-preset-chip" data-qs-price="${p}">+₹${p}</button>`).join('')}
            </div>
          </div>

          <div class="form-field">
            <label for="qs-qty">${esc(t('quick_sale_qty'))}</label>
            <div style="display:flex;gap:8px;">
              <input type="number" id="qs-qty" class="form-control" min="0.01" step="any" value="1" required style="flex:1;" />
              <select id="qs-unit" class="form-control" style="width:108px;">
                ${units.map((u) => `<option value="${esc(u)}">${esc(u)}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>

        <div class="quick-total-preview">
          <span>Line Total</span>
          <strong id="qs-line-total" style="font-size:17px;">${fmt(0)}</strong>
        </div>

        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap;">
          <button type="button" class="btn-outline" onclick="KiranaApp.closeModal()">${esc(t('cancel'))}</button>
          <button type="button" class="btn-dark" id="btn-qs-add-another">${esc(t('quick_sale_add_another'))}</button>
          <button type="submit" class="btn-orange" id="btn-qs-submit">+ ${esc(t('quick_sale_add'))}</button>
        </div>
      </form>
    `);

    const nameEl = document.getElementById('qs-name');
    const priceEl = document.getElementById('qs-price');
    const qtyEl = document.getElementById('qs-qty');
    const unitEl = document.getElementById('qs-unit');
    const totalEl = document.getElementById('qs-line-total');

    function updatePreview() {
      const p = Number(priceEl.value);
      const q = Number(qtyEl.value);
      const val = Number.isFinite(p) && p > 0 && Number.isFinite(q) && q > 0 ? p * q : 0;
      totalEl.textContent = fmt(val);
    }

    priceEl.addEventListener('input', updatePreview);
    qtyEl.addEventListener('input', updatePreview);

    document.querySelectorAll('[data-qs-name]').forEach((btn) => {
      btn.addEventListener('click', () => {
        nameEl.value = btn.getAttribute('data-qs-name') || '';
        priceEl.focus();
      });
    });

    document.querySelectorAll('[data-qs-price]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inc = Number(btn.getAttribute('data-qs-price') || 0);
        const cur = Math.max(0, Number(priceEl.value) || 0);
        priceEl.value = String(Number((cur + inc).toFixed(2)));
        updatePreview();
      });
    });

    function commitEntry(keepOpen) {
      const name = (nameEl.value || '').trim();
      const price = Number(priceEl.value);
      const quantity = Number(qtyEl.value);
      const unit = unitEl.value || 'Piece';

      if (!name) {
        showToast('Please enter an item name.', 'error');
        nameEl.focus();
        return;
      }
      if (!Number.isFinite(price) || price <= 0) {
        showToast('Please enter a valid selling price greater than 0.', 'error');
        priceEl.focus();
        return;
      }
      if (!Number.isFinite(quantity) || quantity <= 0) {
        showToast('Please enter a valid quantity greater than 0.', 'error');
        qtyEl.focus();
        return;
      }

      const added = KiranaApp.addQuickSaleToCart({ name, price, quantity, unit });
      if (!added) return;

      if (keepOpen) {
        nameEl.value = '';
        priceEl.value = '';
        qtyEl.value = '1';
        unitEl.value = 'Piece';
        updatePreview();
        nameEl.focus();
      } else {
        closeModal();
      }
    }

    document.getElementById('quick-sale-form').addEventListener('submit', (e) => {
      e.preventDefault();
      commitEntry(false);
    });
    document.getElementById('btn-qs-add-another').addEventListener('click', () => {
      commitEntry(true);
    });

    setTimeout(() => (initialName ? priceEl : nameEl).focus(), 40);
  }

  function renderLowStockAlertListHtml(ctx, lowStockItems, threshold, checkedAt, totalProducts) {
    const { t, esc } = ctx;
    const checkedLabel = checkedAt
      ? new Date(checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : 'Just now';

    return `
      <h3 class="panel-title" style="flex-wrap:wrap;">
        <span style="display:flex;align-items:center;gap:8px;">
          <span>${t('low_stock_alert_title')}</span>
          <span class="badge ${lowStockItems.length > 0 ? 'badge-red-solid' : 'badge-green'}">${lowStockItems.length > 0 ? `${esc(t('alert_pill_short'))} · ${lowStockItems.length}` : '0'}</span>
        </span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-outline" style="min-height:32px;padding:4px 10px;font-size:12px;" onclick="KiranaApp.checkLowStockProducts(true)">${t('low_stock_check_now')}</button>
          <button class="btn-outline" style="min-height:32px;padding:4px 10px;font-size:12px;" onclick="KiranaApp.navigate('stock')">Manage Stock</button>
        </div>
      </h3>
      <div class="cart-item-sub" style="margin-bottom:10px;">
        Threshold: &lt; ${threshold} · ${t('low_stock_auto_note')} · Last checked: <strong>${esc(checkedLabel)}</strong>
      </div>
      ${
        lowStockItems.length === 0
          ? `<div class="alert-banner alert-info">${totalProducts === 0 ? 'No products added yet. Add products to start billing and tracking stock.' : t('low_stock_healthy')}</div>`
          : `<div class="table-wrap" style="max-height:320px;overflow-y:auto;">
              <table class="pos-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Available Stock</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${lowStockItems.map((p) => {
                    const stk = Number(p.stock || 0);
                    const isOut = stk <= 0;
                    return `
                      <tr>
                        <td>
                          <strong>${esc(p.name)}</strong>
                          <br><small style="color:var(--text-muted);">${esc(p.category || '')}${p.barcode ? ` · #${esc(p.barcode)}` : ''}</small>
                        </td>
                        <td>
                          <strong style="color:${isOut ? 'var(--red)' : 'var(--amber)'}">${stk} ${esc(p.unit || '')}</strong>
                          <br><small style="color:var(--text-muted);">Min: ${threshold}</small>
                        </td>
                        <td>
                          <span class="badge ${isOut ? 'badge-red' : 'badge-orange'}">${isOut ? t('out_of_stock') : 'LOW STOCK'}</span>
                        </td>
                        <td>
                          <button class="btn-green" style="min-height:32px;padding:3px 9px;font-size:11.5px;" onclick="KiranaApp.openStockAdjustModal('${p.id}', 'IN')">${t('restock_btn')}</button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>`
      }
    `;
  }

  let dashboardChartRoot = null;

  function buildLast7DaysSalesSeries(sales, lang, referenceDate) {
    const now = referenceDate ? new Date(referenceDate) : new Date();
    const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
    const byDate = Object.create(null);

    for (const s of sales || []) {
      const dk = s.dateKey || (s.createdAt ? KiranaDB.toDateKey(new Date(s.createdAt)) : '');
      if (!dk) continue;
      if (!byDate[dk]) byDate[dk] = { total: 0, count: 0 };
      byDate[dk].total += Number(s.grandTotal || 0);
      byDate[dk].count += 1;
    }

    const result = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
      const dateKey = KiranaDB.toDateKey(d);
      const bucket = byDate[dateKey] || { total: 0, count: 0 };
      result.push({
        dateKey,
        label: d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric' }),
        fullDate: d.toLocaleDateString(locale, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }),
        salesTotal: Number(bucket.total.toFixed(2)),
        billCount: bucket.count,
        isToday: offset === 0,
      });
    }
    return result;
  }

  function formatCompactCurrency(val, sym) {
    const n = Number(val || 0);
    if (n >= 100000) return `${sym}${(n / 100000).toFixed(1).replace(/\.0$/, '')}L`;
    if (n >= 1000) return `${sym}${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
    return `${sym}${Math.round(n)}`;
  }

  function unmountDashboardSalesChart() {
    if (dashboardChartRoot) {
      try {
        dashboardChartRoot.unmount();
      } catch (_) {}
      dashboardChartRoot = null;
    }
  }

  function mountDashboardSalesChart(ctx) {
    unmountDashboardSalesChart();
    const container = document.getElementById('dashboard-sales-chart');
    if (!container) return;

    const React = global.React;
    const ReactDOM = global.ReactDOM;
    const Recharts = global.Recharts;
    if (!React || !ReactDOM || !Recharts) {
      container.innerHTML = `<div class="alert-banner alert-warn">Chart library unavailable.</div>`;
      return;
    }

    const { state, t, fmt } = ctx;
    const lang = (global.KiranaI18n && KiranaI18n.getLang()) || 'en';
    const sym = (state.settings && state.settings.currencySymbol) || '₹';
    const data = buildLast7DaysSalesSeries(state.sales, lang);
    const maxVal = data.reduce((m, d) => Math.max(m, d.salesTotal), 0);

    const h = React.createElement;
    const {
      ResponsiveContainer,
      BarChart,
      Bar,
      XAxis,
      YAxis,
      CartesianGrid,
      Tooltip,
      Cell,
    } = Recharts;

    function CustomTooltip(props) {
      if (!props.active || !props.payload || !props.payload.length) return null;
      const point = props.payload[0].payload;
      return h(
        'div',
        { className: 'recharts-custom-tooltip' },
        h('div', { className: 'tt-date' }, point.fullDate),
        h('div', { className: 'tt-val' }, fmt(point.salesTotal)),
        h('div', { className: 'tt-bills' }, `${point.billCount} ${t('bills_count_label')}`)
      );
    }

    const chartElement = h(
      ResponsiveContainer,
      { width: '100%', height: 245 },
      h(
        BarChart,
        {
          data,
          margin: { top: 12, right: 10, left: -4, bottom: 4 },
        },
        h(CartesianGrid, { strokeDasharray: '3 3', vertical: false, stroke: '#e2e8f0' }),
        h(XAxis, {
          dataKey: 'label',
          tick: { fill: '#475569', fontSize: 11.5, fontWeight: 600 },
          axisLine: { stroke: '#cbd5e1' },
          tickLine: false,
          interval: 0,
        }),
        h(YAxis, {
          tick: { fill: '#64748b', fontSize: 11 },
          axisLine: false,
          tickLine: false,
          width: 54,
          domain: maxVal > 0 ? [0, (dMax) => Math.ceil(dMax * 1.15)] : [0, 1000],
          tickFormatter: (v) => formatCompactCurrency(v, sym),
        }),
        h(Tooltip, {
          content: h(CustomTooltip),
          cursor: { fill: 'rgba(249, 115, 22, 0.08)' },
        }),
        h(
          Bar,
          {
            dataKey: 'salesTotal',
            name: t('today_sales'),
            radius: [6, 6, 0, 0],
            maxBarSize: 44,
            isAnimationActive: true,
          },
          data.map((entry) =>
            h(Cell, {
              key: entry.dateKey,
              fill: entry.isToday ? '#ea580c' : '#f97316',
            })
          )
        )
      )
    );

    if (typeof ReactDOM.createRoot === 'function') {
      dashboardChartRoot = ReactDOM.createRoot(container);
      dashboardChartRoot.render(chartElement);
    } else if (typeof ReactDOM.render === 'function') {
      ReactDOM.render(chartElement, container);
    }
  }

  function renderTodayOrderSummaryCardHtml(ctx, summary) {
    const { t, fmt, esc } = ctx;
    const updatedLabel = summary.updatedAt
      ? new Date(summary.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : '';
    const netProfitColor = summary.netProfit >= 0 ? 'var(--green)' : 'var(--red)';

    return `
      <div class="today-summary-top">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <h3 class="panel-title" style="margin:0;">${t('today_summary_title')}</h3>
          <span class="live-pill"><span class="live-dot"></span> ${t('live_realtime_badge')}</span>
          <span class="badge badge-orange">${summary.orderCount} ${t('orders_count_label')}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="cart-item-sub">${esc(summary.dateKey)}${updatedLabel ? ` · ${esc(updatedLabel)}` : ''}</span>
          <button class="btn-outline" style="min-height:32px;padding:4px 10px;font-size:12px;" type="button" onclick="KiranaApp.refreshTodayOrderSummary(true)">${t('refresh_now')}</button>
        </div>
      </div>

      <div class="today-summary-metrics">
        <div class="today-metric-box">
          <div class="today-metric-label">${t('today_sales')}</div>
          <div class="today-metric-value" style="color:var(--orange-dark);">${fmt(summary.totalSales)}</div>
          <div class="today-metric-sub">
            ${summary.orderCount} ${t('orders_count_label')} · ${summary.itemsSold} ${t('items_sold_label')} · ${t('avg_order_label')}: <strong>${fmt(summary.avgOrderValue)}</strong>
          </div>
        </div>

        <div class="today-metric-box">
          <div class="today-metric-label">${t('net_profit_label')}</div>
          <div class="today-metric-value" style="color:${netProfitColor};">${fmt(summary.netProfit)}</div>
          <div class="today-metric-sub">
            ${t('order_profit_label')}: <strong style="color:var(--green);">${fmt(summary.orderProfit)}</strong> (${summary.marginPct}% margin) · ${t('today_expenses')}: -${fmt(summary.todayExpenses)}
          </div>
        </div>
      </div>

      <div class="today-summary-breakdown">
        <div class="today-breakdown-chips">
          <span class="badge badge-green">Cash: ${fmt(summary.cashSales)} (${summary.cashCount})</span>
          <span class="badge badge-blue">UPI: ${fmt(summary.upiSales)} (${summary.upiCount})</span>
          <span class="badge badge-orange">COGS: ${fmt(summary.totalCost)}</span>
        </div>
        <button class="btn-outline" style="min-height:32px;padding:4px 10px;font-size:12px;" type="button" onclick="KiranaApp.navigate('sales_history')">${t('nav_sales_history')} &rarr;</button>
      </div>
    `;
  }

  function renderDashboardTabs(ctx, activeTab) {
    const { t } = ctx;
    return `
      <div class="view-tabs" role="tablist" aria-label="Dashboard Views">
        <button
          class="view-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}"
          type="button"
          role="tab"
          aria-selected="${activeTab === 'dashboard' ? 'true' : 'false'}"
          onclick="KiranaApp.navigate('dashboard')"
        >
          ${t('tab_overview')}
        </button>
        <button
          class="view-tab-btn ${activeTab === 'performance' ? 'active' : ''}"
          type="button"
          role="tab"
          aria-selected="${activeTab === 'performance' ? 'true' : 'false'}"
          onclick="KiranaApp.navigate('performance')"
        >
          ${t('tab_performance')}
        </button>
      </div>
    `;
  }

  function renderPerformance(ctx) {
    const { state, t, fmt, esc } = ctx;
    const lang = (global.KiranaI18n && KiranaI18n.getLang()) || 'en';
    const perf = state.performance7d || KiranaDB.aggregateOrderTrends(state.sales, 7, lang);
    const { series, summary } = perf;
    const mode = state.perfChartMode || 'sales';

    return `
      <div class="page-header-row">
        <h1 class="page-title">${t('nav_performance')}</h1>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-orange" onclick="KiranaApp.navigate('billing')">+ ${t('nav_billing')}</button>
          <button class="btn-outline" onclick="KiranaApp.refreshPerformanceTrends(true)">${t('refresh_now')}</button>
          <button class="btn-outline" onclick="KiranaApp.navigate('sales_history')">${t('nav_sales_history')}</button>
        </div>
      </div>

      ${renderDashboardTabs(ctx, 'performance')}

      <div class="kpi-grid">
        <div class="kpi-card accent-orange">
          <div class="kpi-label">${t('seven_day_total')}</div>
          <div class="kpi-value">${fmt(summary.totalSales)}</div>
          <div class="cart-item-sub">${summary.totalOrders} ${t('orders_count_label')} · ${summary.totalItems} ${t('items_sold_label')}</div>
        </div>
        <div class="kpi-card accent-green">
          <div class="kpi-label">${t('perf_gross_profit')}</div>
          <div class="kpi-value" style="color:${summary.totalProfit >= 0 ? 'var(--green)' : 'var(--red)'}">${fmt(summary.totalProfit)}</div>
          <div class="cart-item-sub">${summary.totalSales > 0 ? `${((summary.totalProfit / summary.totalSales) * 100).toFixed(1)}% margin` : 'From Orders COGS'}</div>
        </div>
        <div class="kpi-card accent-blue">
          <div class="kpi-label">${t('perf_avg_daily')}</div>
          <div class="kpi-value">${fmt(summary.avgDailySales)}</div>
          <div class="cart-item-sub">Across trailing 7 days</div>
        </div>
        <div class="kpi-card accent-orange">
          <div class="kpi-label">${t('perf_best_day')}</div>
          <div class="kpi-value">${summary.bestDay ? fmt(summary.bestDay.salesTotal) : fmt(0)}</div>
          <div class="cart-item-sub">${summary.bestDay ? `${esc(summary.bestDay.fullDate)} (${summary.bestDay.orderCount} ${t('orders_count_label')})` : 'No orders yet'}</div>
        </div>
      </div>

      <div class="panel-card">
        <div class="dashboard-chart-header">
          <div>
            <h3 class="panel-title" style="margin-bottom:2px;">${t('perf_title')}</h3>
            <div class="cart-item-sub">${t('perf_sub')}</div>
          </div>
          <div class="chart-summary-pills">
            <button class="filter-chip ${mode === 'sales' ? 'active' : ''}" type="button" onclick="KiranaApp.setPerfChartMode('sales')">${t('perf_mode_sales')}</button>
            <button class="filter-chip ${mode === 'compare' ? 'active' : ''}" type="button" onclick="KiranaApp.setPerfChartMode('compare')">${t('perf_mode_compare')}</button>
          </div>
        </div>
        <div id="performance-sales-chart" class="dashboard-chart-wrap" style="height:290px;" aria-label="${esc(t('perf_title'))}"></div>
        ${summary.totalOrders === 0 ? `<div class="alert-banner alert-info" style="margin-top:10px;margin-bottom:0;">${t('no_sales_7d')}</div>` : ''}
      </div>

      <div class="panel-card">
        <h3 class="panel-title">
          <span>Daily Orders Breakdown (Last 7 Days)</span>
          <span class="badge badge-orange">${summary.totalOrders} ${t('orders_count_label')}</span>
        </h3>
        <div class="table-wrap">
          <table class="pos-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Orders</th>
                <th>Items Sold</th>
                <th>Cash</th>
                <th>UPI</th>
                <th>Daily Sales</th>
                <th>Gross Profit</th>
              </tr>
            </thead>
            <tbody>
              ${[...series].reverse().map((d) => `
                <tr>
                  <td>
                    <strong>${esc(d.fullDate)}</strong>
                    ${d.isToday ? ' <span class="badge badge-orange">Today</span>' : ''}
                  </td>
                  <td>${d.orderCount}</td>
                  <td>${d.itemsSold}</td>
                  <td>${fmt(d.cashSales)}</td>
                  <td>${fmt(d.upiSales)}</td>
                  <td><strong>${fmt(d.salesTotal)}</strong></td>
                  <td style="color:${d.grossProfit >= 0 ? 'var(--green)' : 'var(--red)'};font-weight:700;">${fmt(d.grossProfit)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function mountPerformanceChart(ctx) {
    unmountDashboardSalesChart();
    const container = document.getElementById('performance-sales-chart');
    if (!container) return;

    const React = global.React;
    const ReactDOM = global.ReactDOM;
    const Recharts = global.Recharts;
    if (!React || !ReactDOM || !Recharts) {
      container.innerHTML = `<div class="alert-banner alert-warn">Recharts library unavailable.</div>`;
      return;
    }

    const { state, t, fmt } = ctx;
    const lang = (global.KiranaI18n && KiranaI18n.getLang()) || 'en';
    const sym = (state.settings && state.settings.currencySymbol) || '₹';
    const perf = state.performance7d || KiranaDB.aggregateOrderTrends(state.sales, 7, lang);
    const data = perf.series || [];
    const mode = state.perfChartMode || 'sales';
    const maxVal = data.reduce((m, d) => Math.max(m, d.salesTotal, mode === 'compare' ? d.grossProfit : 0), 0);

    const h = React.createElement;
    const {
      ResponsiveContainer,
      BarChart,
      Bar,
      XAxis,
      YAxis,
      CartesianGrid,
      Tooltip,
      Legend,
      Cell,
    } = Recharts;

    function PerfTooltip(props) {
      if (!props.active || !props.payload || !props.payload.length) return null;
      const point = props.payload[0].payload;
      return h(
        'div',
        { className: 'recharts-custom-tooltip' },
        h('div', { className: 'tt-date' }, point.fullDate),
        h('div', { className: 'tt-val' }, `${t('perf_mode_sales')}: ${fmt(point.salesTotal)}`),
        h('div', { className: 'tt-bills', style: { color: '#16a34a', fontWeight: 700 } }, `${t('order_profit_label')}: ${fmt(point.grossProfit)}`),
        h('div', { className: 'tt-bills' }, `${point.orderCount} ${t('orders_count_label')} · ${point.itemsSold} ${t('items_sold_label')}`)
      );
    }

    const bars = [
      h(
        Bar,
        {
          key: 'sales',
          dataKey: 'salesTotal',
          name: t('perf_mode_sales'),
          fill: '#f97316',
          radius: [6, 6, 0, 0],
          maxBarSize: mode === 'compare' ? 28 : 44,
          isAnimationActive: true,
        },
        mode === 'sales'
          ? data.map((entry) =>
              h(Cell, {
                key: entry.dateKey,
                fill: entry.isToday ? '#ea580c' : '#f97316',
              })
            )
          : null
      ),
    ];

    if (mode === 'compare') {
      bars.push(
        h(Bar, {
          key: 'profit',
          dataKey: 'grossProfit',
          name: t('order_profit_label'),
          fill: '#16a34a',
          radius: [6, 6, 0, 0],
          maxBarSize: 28,
          isAnimationActive: true,
        })
      );
    }

    const chartElement = h(
      ResponsiveContainer,
      { width: '100%', height: 285 },
      h(
        BarChart,
        {
          data,
          margin: { top: 14, right: 12, left: -2, bottom: 6 },
        },
        h(CartesianGrid, { strokeDasharray: '3 3', vertical: false, stroke: '#e2e8f0' }),
        h(XAxis, {
          dataKey: 'label',
          tick: { fill: '#475569', fontSize: 11.5, fontWeight: 600 },
          axisLine: { stroke: '#cbd5e1' },
          tickLine: false,
          interval: 0,
        }),
        h(YAxis, {
          tick: { fill: '#64748b', fontSize: 11 },
          axisLine: false,
          tickLine: false,
          width: 56,
          domain: maxVal > 0 ? [0, (dMax) => Math.ceil(dMax * 1.15)] : [0, 1000],
          tickFormatter: (v) => formatCompactCurrency(v, sym),
        }),
        h(Tooltip, {
          content: h(PerfTooltip),
          cursor: { fill: 'rgba(249, 115, 22, 0.08)' },
        }),
        mode === 'compare' ? h(Legend, { wrapperStyle: { fontSize: '12px', paddingTop: '6px' } }) : null,
        ...bars
      )
    );

    if (typeof ReactDOM.createRoot === 'function') {
      dashboardChartRoot = ReactDOM.createRoot(container);
      dashboardChartRoot.render(chartElement);
    } else if (typeof ReactDOM.render === 'function') {
      ReactDOM.render(chartElement, container);
    }
  }

  function findProductByBarcode(products, rawCode) {
    const clean = String(rawCode || '').trim();
    if (!clean) return null;
    const cleanLower = clean.toLowerCase();
    const list = Array.isArray(products) ? products : [];

    // 1. Exact barcode or SKU match (case-insensitive)
    let match = list.find((p) => {
      const bc = String(p.barcode || '').trim().toLowerCase();
      const sku = String(p.sku || '').trim().toLowerCase();
      return (bc && bc === cleanLower) || (sku && sku === cleanLower);
    });
    if (match) return match;

    // 2. Fallback: numeric leading-zero normalization (e.g. UPC-A vs EAN-13)
    if (/^\d+$/.test(clean)) {
      const stripped = clean.replace(/^0+/, '');
      if (stripped) {
        match = list.find((p) => {
          const bc = String(p.barcode || '').trim();
          const sku = String(p.sku || '').trim();
          return (
            (/^\d+$/.test(bc) && bc.replace(/^0+/, '') === stripped) ||
            (/^\d+$/.test(sku) && sku.replace(/^0+/, '') === stripped)
          );
        });
      }
    }
    return match || null;
  }

  function handleBarcodeDetected(ctx, rawCode, source = 'camera') {
    const { state, showToast, navigate, addToCart } = ctx;
    const clean = String(rawCode || '').trim();
    if (!clean) return { status: 'ignored' };

    if (state.currentPage === 'products' && source !== 'billing') {
      state.productSearch = clean;
      if (typeof ctx.reloadData === 'function' && global.KiranaViewsInventory) {
        const main = document.getElementById('main-view');
        if (main) main.innerHTML = global.KiranaViewsInventory.renderProducts(ctx);
      }
      return { status: 'filtered_products', code: clean };
    }

    const cleanLower = clean.toLowerCase();
    let match = findProductByBarcode(state.products, clean);

    // For manual search submissions, also allow exact or unique partial product name match
    if (!match && source === 'manual') {
      match = (state.products || []).find((p) => String(p.name || '').trim().toLowerCase() === cleanLower) || null;
      if (!match && !/^\d+$/.test(clean)) {
        const nameMatches = (state.products || []).filter((p) =>
          String(p.name || '').toLowerCase().includes(cleanLower)
        );
        if (nameMatches.length === 1) match = nameMatches[0];
      }
    }

    const searchEl = document.getElementById('pos-barcode-search');
    const clearBtn = document.getElementById('btn-clear-search');
    const goBtn = document.getElementById('btn-search-submit');

    if (match) {
      if (searchEl) searchEl.value = '';
      if (clearBtn) clearBtn.classList.add('hidden');
      if (goBtn) goBtn.classList.add('hidden');
      state.billingSearch = '';

      if (state.currentPage !== 'billing' && typeof navigate === 'function') {
        navigate('billing');
      }
      const added = typeof addToCart === 'function' ? addToCart(match.id, 1) : false;
      if (added) {
        showToast(`Added ${match.name}`, 'success');
        return { status: 'added', product: match };
      }
      return { status: 'not_added', product: match };
    }

    // Product does not exist -> open 'Add New Product' modal pre-filled with this barcode
    if (searchEl) searchEl.value = '';
    if (clearBtn) clearBtn.classList.add('hidden');
    if (goBtn) goBtn.classList.add('hidden');
    state.billingSearch = '';

    if (state.currentPage !== 'billing' && typeof navigate === 'function') {
      navigate('billing');
    }

    if (global.KiranaViewsInventory && typeof global.KiranaViewsInventory.openProductModal === 'function') {
      global.KiranaViewsInventory.openProductModal(ctx, {
        barcode: clean,
        autoAddToCartOnSave: true,
        unknownBarcodePrompt: true,
      });
    }
    return { status: 'not_found', code: clean };
  }

  function showManualScanModal(ctx, purpose = 'billing') {
    const { t, esc, openModal, closeModal } = ctx;
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${esc(t('scan_camera'))}</h3>
        <button class="icon-btn" style="min-width:36px;min-height:36px;" type="button" onclick="KiranaApp.closeModal()">&times;</button>
      </div>
      <form id="manual-scan-form">
        <div class="alert-banner alert-info" style="font-size:12.5px;">
          Camera preview is available on Android devices. Enter a barcode below to scan and add to ${purpose === 'product_form' ? 'the product form' : 'your bill'}.
        </div>
        <div class="form-field" style="margin-bottom:14px;">
          <label for="manual-scan-code-input">Barcode / SKU *</label>
          <input type="text" id="manual-scan-code-input" class="form-control" required placeholder="e.g. 8901058001" autocomplete="off" />
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end;">
          <button type="button" class="btn-outline" onclick="KiranaApp.closeModal()">${esc(t('cancel'))}</button>
          <button type="submit" class="btn-orange">Scan &amp; Continue</button>
        </div>
      </form>
    `);
    const inp = document.getElementById('manual-scan-code-input');
    document.getElementById('manual-scan-form').onsubmit = (e) => {
      e.preventDefault();
      const val = (inp?.value || '').trim();
      if (!val) return;
      closeModal();
      if (global.KiranaScanner && typeof global.KiranaScanner.onBarcodeDetected === 'function') {
        global.KiranaScanner.onBarcodeDetected(val, purpose, 'manual');
      }
    };
    setTimeout(() => inp && inp.focus(), 30);
  }

  global.KiranaViewsPOS = {
    renderDashboard,
    renderPerformance,
    mountPerformanceChart,
    renderTodayOrderSummaryCardHtml,
    renderLowStockAlertListHtml,
    buildLast7DaysSalesSeries,
    mountDashboardSalesChart,
    unmountDashboardSalesChart,
    renderBilling,
    computeCartTotals,
    findProductByBarcode,
    handleBarcodeDetected,
    showManualScanModal,
    showPaymentModal,
    showPaymentSuccessModal,
    showReceiptPreviewModal,
    showQuickSaleModal,
    showShortcutsModal,
  };
})(typeof window !== 'undefined' ? window : globalThis);
