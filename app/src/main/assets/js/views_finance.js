/**
 * Sales History, Expenses, Profit & Loss, Reports, Settings, and Backup & Restore Views
 */
(function (global) {
  'use strict';

  function getDateBounds(filterType, customStart, customEnd) {
    const now = new Date();
    const today = KiranaDB.toDateKey(now);
    if (filterType === 'today') return { start: today, end: today };
    if (filterType === 'yesterday') {
      const y = new Date(now.getTime() - 86400000);
      const yk = KiranaDB.toDateKey(y);
      return { start: yk, end: yk };
    }
    if (filterType === 'week') {
      const w = new Date(now.getTime() - 6 * 86400000);
      return { start: KiranaDB.toDateKey(w), end: today };
    }
    if (filterType === 'month') {
      return { start: today.slice(0, 7) + '-01', end: today };
    }
    return { start: customStart || today, end: customEnd || today };
  }

  function renderSalesHistory(ctx) {
    const { state, t, fmt, esc } = ctx;
    const filter = state.salesFilter || 'today';
    const { start, end } = getDateBounds(filter, state.salesCustomStart, state.salesCustomEnd);

    const filtered = state.sales
      .filter((s) => (s.dateKey || '') >= start && (s.dateKey || '') <= end)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    const totalSum = filtered.reduce((a, s) => a + Number(s.grandTotal || 0), 0);

    return `
      <div class="page-header-row">
        <h1 class="page-title">${t('nav_sales_history')}</h1>
        <span class="badge badge-orange" style="font-size:13px;padding:6px 12px;">${filtered.length} Bills · ${fmt(totalSum)}</span>
      </div>

      <div class="chip-row">
        ${[
          ['today', 'Today'],
          ['yesterday', 'Yesterday'],
          ['week', 'This Week'],
          ['month', 'This Month'],
          ['custom', 'Custom Date'],
        ]
          .map(
            ([key, label]) =>
              `<button class="filter-chip ${filter === key ? 'active' : ''}" onclick="KiranaApp.setSalesFilter('${key}')">${label}</button>`
          )
          .join('')}
      </div>

      ${
        filter === 'custom'
          ? `<div class="panel-card">
              <div class="form-grid">
                <div class="form-field">
                  <label>From Date</label>
                  <input type="date" class="form-control" value="${esc(start)}" onchange="KiranaApp.setSalesCustomDate('salesCustomStart', this.value)" />
                </div>
                <div class="form-field">
                  <label>To Date</label>
                  <input type="date" class="form-control" value="${esc(end)}" onchange="KiranaApp.setSalesCustomDate('salesCustomEnd', this.value)" />
                </div>
              </div>
            </div>`
          : ''
      }

      <div class="panel-card">
        ${
          filtered.length === 0
            ? `<div class="alert-banner alert-info">No bills found for selected period (${esc(start)} to ${esc(end)}).</div>`
            : `<div class="table-wrap"><table class="pos-table">
                <thead>
                  <tr>
                    <th>Bill Number</th>
                    <th>Date &amp; Time</th>
                    <th>Items</th>
                    <th>Total Amount</th>
                    <th>Payment Method</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.map((s) => `
                    <tr>
                      <td><strong>${esc(s.billNumber)}</strong><br><small>${esc(s.txRef || '')}</small></td>
                      <td>${new Date(s.createdAt).toLocaleString()}</td>
                      <td>${s.items.length}</td>
                      <td><strong>${fmt(s.grandTotal)}</strong></td>
                      <td><span class="badge ${s.paymentMethod === 'UPI' ? 'badge-blue' : 'badge-green'}">${esc(s.paymentMethod)}</span></td>
                      <td><span class="badge badge-green">${esc(s.paymentStatus || 'PAID')}</span></td>
                      <td>
                        <div style="display:flex;gap:6px;">
                          <button class="btn-outline" style="min-height:32px;padding:3px 9px;font-size:12px;" onclick="KiranaApp.viewSaleReceipt('${s.id}')">View</button>
                          <button class="btn-orange" style="min-height:32px;padding:3px 9px;font-size:12px;" onclick="KiranaApp.reprintSale('${s.id}')">Reprint 80mm</button>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table></div>`
        }
      </div>
    `;
  }

  function openExpenseModal(ctx, initialData) {
    const { t, esc, openModal, showToast } = ctx;
    const isEdit = !!(initialData && initialData.id);
    const categories = KiranaDB.EXPENSE_CATEGORIES || ['Rent', 'Utility', 'Staff', 'Supplies', 'Transport', 'Maintenance', 'Other'];
    const defaults = {
      name: '',
      amount: '',
      category: 'Rent',
      dateKey: KiranaDB.toDateKey(),
      description: '',
    };
    const ex = initialData ? { ...defaults, ...initialData } : defaults;
    let saveAnotherMode = false;

    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${isEdit ? t('edit_expense') : t('new_expense')}</h3>
        <button class="icon-btn" style="min-width:36px;min-height:36px;" onclick="KiranaApp.closeModal()">&times;</button>
      </div>
      <form id="expense-modal-form" class="form-grid">
        <div class="form-field" style="grid-column:1 / -1;">
          <label for="em-name">${t('expense_item_label')}</label>
          <input type="text" id="em-name" class="form-control" required value="${esc(ex.name)}" placeholder="e.g. Shop Rent, Electricity Bill, Staff Tea" autocomplete="off" />
        </div>
        <div class="form-field">
          <label for="em-amount">${t('expense_amount_label')}</label>
          <input type="number" id="em-amount" class="form-control" min="0.01" step="any" required value="${ex.amount !== '' ? ex.amount : ''}" placeholder="0.00" />
        </div>
        <div class="form-field">
          <label for="em-category">${t('expense_category_label')}</label>
          <select id="em-category" class="form-control">
            ${categories.map((c) => `<option value="${esc(c)}" ${ex.category === c ? 'selected' : ''}>${esc(KiranaI18n.tExpenseCategory(c))}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label for="em-date">${t('expense_date_label')}</label>
          <input type="date" id="em-date" class="form-control" required value="${esc(ex.dateKey || KiranaDB.toDateKey())}" />
        </div>
        <div class="form-field">
          <label for="em-desc">${t('expense_notes_label')}</label>
          <input type="text" id="em-desc" class="form-control" value="${esc(ex.description || '')}" placeholder="Receipt / vendor note..." />
        </div>
        <div style="grid-column:1 / -1;display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:6px;">
          <button type="button" class="btn-outline" onclick="KiranaApp.closeModal()">${t('cancel')}</button>
          ${!isEdit ? `<button type="button" class="btn-outline" id="em-save-another">${t('save_add_another')}</button>` : ''}
          <button type="submit" class="btn-orange" id="em-submit-btn">${t('save_expense')}</button>
        </div>
      </form>
    `);

    const nameEl = document.getElementById('em-name');
    const amountEl = document.getElementById('em-amount');
    const catEl = document.getElementById('em-category');
    const dateEl = document.getElementById('em-date');
    const descEl = document.getElementById('em-desc');
    const submitBtn = document.getElementById('em-submit-btn');
    const saveAnotherBtn = document.getElementById('em-save-another');

    setTimeout(() => {
      if (!nameEl.value) nameEl.focus();
    }, 40);

    if (saveAnotherBtn) {
      saveAnotherBtn.onclick = () => {
        saveAnotherMode = true;
        document.getElementById('expense-modal-form').requestSubmit();
      };
    }

    document.getElementById('expense-modal-form').onsubmit = async (e) => {
      e.preventDefault();
      const name = nameEl.value.trim();
      const amount = Number(amountEl.value);
      const category = catEl.value || 'Other';
      const dateKey = dateEl.value || KiranaDB.toDateKey();
      const description = descEl.value.trim();

      if (!name) {
        showToast('Expense item name is required.', 'error');
        nameEl.focus();
        return;
      }
      if (!Number.isFinite(amount) || amount <= 0) {
        showToast('Enter a valid expense amount greater than zero.', 'error');
        amountEl.focus();
        return;
      }

      submitBtn.disabled = true;
      if (saveAnotherBtn) saveAnotherBtn.disabled = true;

      try {
        await KiranaDB.saveExpense({
          id: isEdit ? ex.id : undefined,
          name,
          amount,
          category,
          dateKey,
          description,
        });
        await ctx.reloadData();
        showToast(isEdit ? 'Expense updated' : `Expense "${name}" recorded`, 'success');
        if (saveAnotherMode && !isEdit) {
          saveAnotherMode = false;
          openExpenseModal(ctx, { category, dateKey });
        } else {
          ctx.closeModal();
        }
      } catch (err) {
        saveAnotherMode = false;
        submitBtn.disabled = false;
        if (saveAnotherBtn) saveAnotherBtn.disabled = false;
        showToast(err.message || 'Could not save expense', 'error');
      }
    };
  }

  function renderExpenses(ctx) {
    const { state, t, fmt, esc } = ctx;
    const today = KiranaDB.toDateKey();
    const monthPrefix = today.slice(0, 7);
    const categories = KiranaDB.EXPENSE_CATEGORIES || ['Rent', 'Utility', 'Staff', 'Supplies', 'Transport', 'Maintenance', 'Other'];
    const catFilter = state.expenseCatFilter || 'All';

    const dailyTotal = state.expenses
      .filter((e) => e.dateKey === today)
      .reduce((a, e) => a + Number(e.amount || 0), 0);
    const monthlyExpenses = state.expenses.filter((e) => (e.dateKey || '').startsWith(monthPrefix));
    const monthlyTotal = monthlyExpenses.reduce((a, e) => a + Number(e.amount || 0), 0);

    const sorted = [...state.expenses]
      .filter((e) => catFilter === 'All' || (e.category || 'Other') === catFilter)
      .sort((a, b) => (b.dateKey || '').localeCompare(a.dateKey || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));

    return `
      <div class="page-header-row">
        <h1 class="page-title">${t('nav_expenses')}</h1>
        <button class="btn-orange" onclick="KiranaApp.openExpenseModal(null)">+ ${t('new_expense')}</button>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card accent-red">
          <div class="kpi-label">Today's Expenses</div>
          <div class="kpi-value">${fmt(dailyTotal)}</div>
        </div>
        <div class="kpi-card accent-orange">
          <div class="kpi-label">This Month's Expenses</div>
          <div class="kpi-value">${fmt(monthlyTotal)}</div>
        </div>
        <div class="kpi-card accent-blue">
          <div class="kpi-label">Total Records</div>
          <div class="kpi-value">${state.expenses.length}</div>
        </div>
      </div>

      <div class="chip-row">
        <button class="filter-chip ${catFilter === 'All' ? 'active' : ''}" onclick="KiranaApp.setExpenseCatFilter('All')">All (${state.expenses.length})</button>
        ${categories.map((c) => {
          const cnt = state.expenses.filter((e) => (e.category || 'Other') === c).length;
          return `<button class="filter-chip ${catFilter === c ? 'active' : ''}" onclick="KiranaApp.setExpenseCatFilter('${esc(c)}')">${esc(KiranaI18n.tExpenseCategory(c))} (${cnt})</button>`;
        }).join('')}
      </div>

      <div class="two-col-grid">
        <div class="panel-card">
          <h3 class="panel-title">Quick Record Expense</h3>
          <form id="expense-form" class="form-grid" onsubmit="KiranaApp.submitExpense(event)">
            <div class="form-field">
              <label for="exp-name">${t('expense_item_label')}</label>
              <input type="text" id="exp-name" class="form-control" required placeholder="e.g. Shop Rent, Electricity, Helper Tea" />
            </div>
            <div class="form-field">
              <label for="exp-amount">${t('expense_amount_label')}</label>
              <input type="number" id="exp-amount" class="form-control" min="0.01" step="any" required placeholder="0.00" />
            </div>
            <div class="form-field">
              <label for="exp-cat">${t('expense_category_label')}</label>
              <select id="exp-cat" class="form-control">
                ${categories.map((c) => `<option value="${esc(c)}">${esc(KiranaI18n.tExpenseCategory(c))}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label for="exp-date">${t('expense_date_label')}</label>
              <input type="date" id="exp-date" class="form-control" required value="${today}" />
            </div>
            <div class="form-field" style="grid-column:1 / -1;">
              <label for="exp-desc">${t('expense_notes_label')}</label>
              <input type="text" id="exp-desc" class="form-control" placeholder="Optional details" />
            </div>
            <div style="grid-column:1 / -1;display:flex;gap:8px;flex-wrap:wrap;">
              <button type="submit" class="btn-orange">${t('save_expense')}</button>
              <button type="button" class="btn-outline" onclick="KiranaApp.openExpenseModal(null)">Open Modal Form</button>
            </div>
          </form>
        </div>

        <div class="panel-card">
          <h3 class="panel-title">
            <span>Expense History (${sorted.length})</span>
            <button class="btn-outline" style="min-height:32px;padding:4px 10px;font-size:12px;" onclick="KiranaApp.openExpenseModal(null)">+ ${t('new_expense')}</button>
          </h3>
          ${
            sorted.length === 0
              ? `<div class="alert-banner alert-info">No expenses recorded yet. Tap <strong>+ ${t('new_expense')}</strong> to track daily operating costs.</div>`
              : `<div class="table-wrap"><table class="pos-table">
                  <thead><tr><th>Date</th><th>Item</th><th>Category</th><th>Amount</th><th>Action</th></tr></thead>
                  <tbody>
                    ${sorted.map((ex) => `
                      <tr>
                        <td>${esc(ex.dateKey)}</td>
                        <td><strong>${esc(ex.name)}</strong>${ex.description ? `<br><small style="color:var(--text-muted);">${esc(ex.description)}</small>` : ''}</td>
                        <td><span class="badge badge-blue">${esc(KiranaI18n.tExpenseCategory(ex.category || 'Other'))}</span></td>
                        <td><strong>${fmt(ex.amount)}</strong></td>
                        <td>
                          <div style="display:flex;gap:6px;">
                            <button class="btn-outline" style="min-height:30px;padding:2px 8px;font-size:11.5px;" onclick="KiranaApp.editExpenseById('${ex.id}')">Edit</button>
                            <button class="btn-danger-soft" style="min-height:30px;padding:2px 8px;" onclick="KiranaApp.deleteExpense('${ex.id}')">Del</button>
                          </div>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table></div>`
          }
        </div>
      </div>
    `;
  }

  function calcPeriodPL(state, startDate, endDate) {
    const sales = state.sales.filter((s) => (s.dateKey || '') >= startDate && (s.dateKey || '') <= endDate);
    const expenses = state.expenses.filter((e) => (e.dateKey || '') >= startDate && (e.dateKey || '') <= endDate);

    const billTotal = sales.reduce((a, s) => a + Number(s.grandTotal || 0), 0);
    const revenueExclGst = sales.reduce((a, s) => a + Number(s.netRevenue ?? s.grandTotal ?? 0), 0);
    const cogs = sales.reduce((a, s) => a + Number(s.totalCost || 0), 0);
    const grossProfit = revenueExclGst - cogs;
    const opExpenses = expenses.reduce((a, e) => a + Number(e.amount || 0), 0);
    const netProfit = grossProfit - opExpenses;
    return {
      billCount: sales.length,
      billTotal,
      revenueExclGst,
      cogs,
      grossProfit,
      opExpenses,
      netProfit,
    };
  }

  function renderProfitLoss(ctx) {
    const { state, t, fmt } = ctx;
    const todayB = getDateBounds('today');
    const weekB = getDateBounds('week');
    const monthB = getDateBounds('month');

    const daily = calcPeriodPL(state, todayB.start, todayB.end);
    const weekly = calcPeriodPL(state, weekB.start, weekB.end);
    const monthly = calcPeriodPL(state, monthB.start, monthB.end);

    return `
      <div class="page-header-row">
        <h1 class="page-title">${t('nav_profit_loss')}</h1>
        <button class="btn-orange" onclick="KiranaApp.openExpenseModal(null)">+ ${t('new_expense')}</button>
      </div>

      <div class="alert-banner alert-info">
        <strong>Accounting Formula:</strong> Gross Profit = Sales Revenue (excl. GST) &minus; Cost of Goods Sold (Purchase Cost) &nbsp;|&nbsp;
        Net Profit = Gross Profit &minus; Operating Expenses.
      </div>

      <div class="kpi-grid">
        <div class="kpi-card accent-green">
          <div class="kpi-label">Daily Net Profit (Today)</div>
          <div class="kpi-value" style="color:${daily.netProfit >= 0 ? 'var(--green)' : 'var(--red)'}">${fmt(daily.netProfit)}</div>
          <div class="cart-item-sub">Gross: ${fmt(daily.grossProfit)} · Exp: ${fmt(daily.opExpenses)}</div>
        </div>
        <div class="kpi-card accent-green">
          <div class="kpi-label">Weekly Net Profit (7 Days)</div>
          <div class="kpi-value" style="color:${weekly.netProfit >= 0 ? 'var(--green)' : 'var(--red)'}">${fmt(weekly.netProfit)}</div>
          <div class="cart-item-sub">Gross: ${fmt(weekly.grossProfit)} · Exp: ${fmt(weekly.opExpenses)}</div>
        </div>
        <div class="kpi-card accent-green">
          <div class="kpi-label">Monthly Net Profit</div>
          <div class="kpi-value" style="color:${monthly.netProfit >= 0 ? 'var(--green)' : 'var(--red)'}">${fmt(monthly.netProfit)}</div>
          <div class="cart-item-sub">Gross: ${fmt(monthly.grossProfit)} · Exp: ${fmt(monthly.opExpenses)}</div>
        </div>
        <div class="kpi-card accent-red">
          <div class="kpi-label">Monthly Operating Expenses</div>
          <div class="kpi-value">${fmt(monthly.opExpenses)}</div>
          <div class="cart-item-sub">Daily Exp: ${fmt(daily.opExpenses)}</div>
        </div>
      </div>

      <div class="panel-card">
        <h3 class="panel-title">Sales &amp; Profit Summary Comparison</h3>
        <div class="table-wrap">
          <table class="pos-table">
            <thead>
              <tr>
                <th>Metric</th>
                <th>Today</th>
                <th>Last 7 Days</th>
                <th>This Month</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Bills Count</td><td>${daily.billCount}</td><td>${weekly.billCount}</td><td>${monthly.billCount}</td></tr>
              <tr><td>Gross Billed Sales (incl. GST)</td><td>${fmt(daily.billTotal)}</td><td>${fmt(weekly.billTotal)}</td><td>${fmt(monthly.billTotal)}</td></tr>
              <tr><td>Net Sales Revenue (excl. GST)</td><td>${fmt(daily.revenueExclGst)}</td><td>${fmt(weekly.revenueExclGst)}</td><td>${fmt(monthly.revenueExclGst)}</td></tr>
              <tr><td>Cost of Goods Sold (COGS)</td><td>${fmt(daily.cogs)}</td><td>${fmt(weekly.cogs)}</td><td>${fmt(monthly.cogs)}</td></tr>
              <tr><td><strong>Gross Profit</strong></td><td><strong>${fmt(daily.grossProfit)}</strong></td><td><strong>${fmt(weekly.grossProfit)}</strong></td><td><strong>${fmt(monthly.grossProfit)}</strong></td></tr>
              <tr><td>Operating Expenses</td><td>-${fmt(daily.opExpenses)}</td><td>-${fmt(weekly.opExpenses)}</td><td>-${fmt(monthly.opExpenses)}</td></tr>
              <tr>
                <td><strong>Net Profit / (Loss)</strong></td>
                <td><strong style="color:${daily.netProfit >= 0 ? 'var(--green)' : 'var(--red)'}">${fmt(daily.netProfit)}</strong></td>
                <td><strong style="color:${weekly.netProfit >= 0 ? 'var(--green)' : 'var(--red)'}">${fmt(weekly.netProfit)}</strong></td>
                <td><strong style="color:${monthly.netProfit >= 0 ? 'var(--green)' : 'var(--red)'}">${fmt(monthly.netProfit)}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function buildReportData(state, reportType, dateVal, monthVal) {
    const threshold = Number(state.settings.lowStockThreshold ?? 5);
    const today = dateVal || KiranaDB.toDateKey();
    const month = monthVal || today.slice(0, 7);

    if (reportType === 'daily_sales') {
      const rows = state.sales.filter((s) => s.dateKey === today);
      return {
        title: `Daily Sales Report (${today})`,
        headers: ['Bill No', 'Time', 'Method', 'Subtotal', 'Discount', 'GST', 'Grand Total'],
        rows: rows.map((s) => [s.billNumber, new Date(s.createdAt).toLocaleTimeString(), s.paymentMethod, s.subtotal, s.discount, s.gstAmount, s.grandTotal]),
      };
    }
    if (reportType === 'monthly_sales') {
      const rows = state.sales.filter((s) => (s.dateKey || '').startsWith(month));
      return {
        title: `Monthly Sales Report (${month})`,
        headers: ['Date', 'Bill No', 'Method', 'Net Revenue', 'GST', 'Grand Total', 'Gross Profit'],
        rows: rows.map((s) => [s.dateKey, s.billNumber, s.paymentMethod, s.netRevenue, s.gstAmount, s.grandTotal, s.grossProfit]),
      };
    }
    if (reportType === 'product_sales') {
      const map = new Map();
      for (const s of state.sales) {
        for (const it of s.items) {
          const cur = map.get(it.productId) || { name: it.name, qty: 0, rev: 0, cost: 0 };
          cur.qty += Number(it.quantity || 0);
          cur.rev += Number(it.lineTotal || 0);
          cur.cost += Number(it.lineCost || 0);
          map.set(it.productId, cur);
        }
      }
      return {
        title: 'Product Sales Report (All Time)',
        headers: ['Product', 'Qty Sold', 'Sales Value', 'COGS', 'Est. Margin'],
        rows: Array.from(map.values()).map((r) => [r.name, Number(r.qty.toFixed(2)), r.rev.toFixed(2), r.cost.toFixed(2), (r.rev - r.cost).toFixed(2)]),
      };
    }
    if (reportType === 'stock') {
      return {
        title: 'Complete Stock Report',
        headers: ['Product', 'Barcode', 'Category', 'Stock', 'Unit', 'Cost Price', 'Selling Price', 'Stock Value'],
        rows: state.products.map((p) => [p.name, p.barcode || '', p.category, p.stock, p.unit, p.purchasePrice, p.sellingPrice, (Number(p.stock) * Number(p.purchasePrice)).toFixed(2)]),
      };
    }
    if (reportType === 'low_stock') {
      const low = state.products.filter((p) => Number(p.stock || 0) <= threshold);
      return {
        title: `Low Stock Report (<= ${threshold})`,
        headers: ['Product', 'Barcode', 'Current Stock', 'Unit', 'Purchase Price', 'Selling Price'],
        rows: low.map((p) => [p.name, p.barcode || '', p.stock, p.unit, p.purchasePrice, p.sellingPrice]),
      };
    }
    if (reportType === 'profit') {
      const byDay = new Map();
      for (const s of state.sales) {
        const d = s.dateKey;
        const cur = byDay.get(d) || { date: d, rev: 0, cost: 0, gp: 0, exp: 0 };
        cur.rev += Number(s.netRevenue ?? s.grandTotal ?? 0);
        cur.cost += Number(s.totalCost || 0);
        cur.gp += Number(s.grossProfit || 0);
        byDay.set(d, cur);
      }
      for (const e of state.expenses) {
        const d = e.dateKey;
        const cur = byDay.get(d) || { date: d, rev: 0, cost: 0, gp: 0, exp: 0 };
        cur.exp += Number(e.amount || 0);
        byDay.set(d, cur);
      }
      return {
        title: 'Daily Profit Report',
        headers: ['Date', 'Net Revenue', 'COGS', 'Gross Profit', 'Expenses', 'Net Profit'],
        rows: Array.from(byDay.values())
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((r) => [r.date, r.rev.toFixed(2), r.cost.toFixed(2), r.gp.toFixed(2), r.exp.toFixed(2), (r.gp - r.exp).toFixed(2)]),
      };
    }
    if (reportType === 'expense') {
      const rows = [...state.expenses].sort((a, b) => (b.dateKey || '').localeCompare(a.dateKey || ''));
      return {
        title: 'Expense Report',
        headers: ['Date', 'Item Name', 'Category', 'Amount', 'Description'],
        rows: rows.map((e) => [e.dateKey, e.name, e.category || 'Other', e.amount, e.description || '']),
      };
    }
    if (reportType === 'cash_sales') {
      const rows = state.sales.filter((s) => s.paymentMethod === 'CASH');
      return {
        title: 'Cash Sales Report',
        headers: ['Date', 'Bill No', 'Ref', 'Grand Total'],
        rows: rows.map((s) => [s.dateKey, s.billNumber, s.txRef, s.grandTotal]),
      };
    }
    // upi_sales
    const rows = state.sales.filter((s) => s.paymentMethod === 'UPI');
    return {
      title: 'UPI Sales Report',
      headers: ['Date', 'Bill No', 'UTR / Tx Ref', 'Verification', 'Grand Total'],
      rows: rows.map((s) => [s.dateKey, s.billNumber, s.txRef, s.verificationMode || 'UPI', s.grandTotal]),
    };
  }

  function renderReports(ctx) {
    const { state, t, esc } = ctx;
    const activeRep = state.reportType || 'daily_sales';
    const repDate = state.reportDate || KiranaDB.toDateKey();
    const repMonth = state.reportMonth || repDate.slice(0, 7);
    const data = buildReportData(state, activeRep, repDate, repMonth);

    const tabs = [
      ['daily_sales', 'Daily Sales'],
      ['monthly_sales', 'Monthly Sales'],
      ['product_sales', 'Product Sales'],
      ['stock', 'Stock Report'],
      ['low_stock', 'Low Stock'],
      ['profit', 'Profit Report'],
      ['expense', 'Expense Report'],
      ['cash_sales', 'Cash Sales'],
      ['upi_sales', 'UPI Sales'],
    ];

    return `
      <div class="page-header-row">
        <h1 class="page-title">${t('nav_reports')}</h1>
        <button class="btn-orange" onclick="KiranaApp.exportActiveReportCsv()">Export CSV Report</button>
      </div>

      <div class="chip-row">
        ${tabs.map(([id, label]) => `<button class="filter-chip ${activeRep === id ? 'active' : ''}" onclick="KiranaApp.setReportType('${id}')">${label}</button>`).join('')}
      </div>

      <div class="panel-card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
          <h3 style="margin:0;">${esc(data.title)} (${data.rows.length} rows)</h3>
          <div style="display:flex;gap:8px;align-items:center;">
            ${activeRep === 'daily_sales' ? `<input type="date" class="form-control" style="width:auto;" value="${esc(repDate)}" onchange="KiranaApp.setReportDate(this.value)" />` : ''}
            ${activeRep === 'monthly_sales' ? `<input type="month" class="form-control" style="width:auto;" value="${esc(repMonth)}" onchange="KiranaApp.setReportMonth(this.value)" />` : ''}
          </div>
        </div>
        ${
          data.rows.length === 0
            ? `<div class="alert-banner alert-info">No records match this report yet.</div>`
            : `<div class="table-wrap"><table class="pos-table">
                <thead><tr>${data.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
                <tbody>
                  ${data.rows.map((r) => `<tr>${r.map((cell) => `<td>${esc(String(cell ?? ''))}</td>`).join('')}</tr>`).join('')}
                </tbody>
              </table></div>`
        }
      </div>
    `;
  }

  function renderSettings(ctx) {
    const { state, t, esc } = ctx;
    const s = state.settings;
    const pairedPrinters = ctx.getPairedPrinters();

    return `
      <div class="page-header-row">
        <h1 class="page-title">${t('nav_settings')}</h1>
        <div style="display:flex;gap:8px;">
          <button class="btn-outline" onclick="KiranaApp.openApkGuideModal()">APK Build Guide</button>
          <button class="btn-outline" onclick="KiranaApp.navigate('backup')">${t('nav_backup')}</button>
        </div>
      </div>

      <form id="settings-form" onsubmit="KiranaApp.saveSettingsForm(event)">
        <div class="two-col-grid">
          <div class="panel-card">
            <h3 class="panel-title">Shop Details &amp; Logo</h3>
            <div class="form-grid">
              <div class="form-field" style="grid-column:1 / -1;">
                <label>Shop Name *</label>
                <input type="text" id="set-shop-name" class="form-control" required value="${esc(s.shopName)}" />
              </div>
              <div class="form-field" style="grid-column:1 / -1;">
                <label>Shop Address</label>
                <input type="text" id="set-shop-addr" class="form-control" value="${esc(s.shopAddress)}" />
              </div>
              <div class="form-field">
                <label>Shop Phone Number</label>
                <input type="tel" id="set-shop-phone" class="form-control" value="${esc(s.shopPhone)}" placeholder="+91 9876543210" />
              </div>
              <div class="form-field">
                <label>Receipt Thank You Message</label>
                <input type="text" id="set-footer" class="form-control" value="${esc(s.receiptFooter)}" />
              </div>
              <div class="form-field" style="grid-column:1 / -1;">
                <label>Shop Logo (appears on header &amp; 80mm receipt)</label>
                <div style="display:flex;align-items:center;gap:10px;">
                  <div id="set-logo-preview" style="width:48px;height:48px;border-radius:8px;border:1px solid var(--border);display:flex;align-items:center;justify-content:center;overflow:hidden;background:var(--bg-panel);">
                    ${s.shopLogo ? `<img src="${s.shopLogo}" style="width:100%;height:100%;object-fit:cover;">` : '<small>None</small>'}
                  </div>
                  <button type="button" class="btn-outline" onclick="KiranaApp.pickShopLogo()">Upload Logo</button>
                  <button type="button" class="btn-danger-soft" onclick="KiranaApp.clearShopLogo()">Remove</button>
                </div>
              </div>
            </div>
          </div>

          <div class="panel-card">
            <h3 class="panel-title">UPI Payment &amp; Verification</h3>
            <div class="form-grid">
              <div class="form-field" style="grid-column:1 / -1;">
                <label>Merchant UPI ID (for Dynamic UPI QR)</label>
                <input type="text" id="set-upi-id" class="form-control" value="${esc(s.merchantUpiId)}" placeholder="e.g. merchant@okaxis or 9876543210@ybl" />
              </div>
              <div class="form-field" style="grid-column:1 / -1;">
                <label>UPI Verification Mode</label>
                <select id="set-upi-mode" class="form-control">
                  <option value="manual" ${s.upiIntegrationMode !== 'gateway' ? 'selected' : ''}>Manual Cashier Verification (Offline / Direct Merchant App UTR)</option>
                  <option value="gateway" ${s.upiIntegrationMode === 'gateway' ? 'selected' : ''}>Automatic Payment Gateway Status API</option>
                </select>
              </div>
              <div class="form-field" style="grid-column:1 / -1;">
                <label>Gateway Verification Endpoint (only if Gateway Mode selected)</label>
                <input type="url" id="set-gw-url" class="form-control" value="${esc(s.upiGatewayEndpoint)}" placeholder="https://your-server.example.com/api/upi-status" />
              </div>
              <div class="form-field" style="grid-column:1 / -1;">
                <label>Gateway Authorization Header (optional)</label>
                <input type="password" id="set-gw-auth" class="form-control" value="${esc(s.upiGatewayAuthHeader)}" placeholder="Bearer token..." />
              </div>
            </div>
          </div>

          <div class="panel-card">
            <h3 class="panel-title">Language, GST &amp; Inventory Rules</h3>
            <div class="form-grid">
              <div class="form-field">
                <label>${t('language')}</label>
                <select id="set-lang" class="form-control">
                  <option value="en" ${s.language === 'en' ? 'selected' : ''}>English</option>
                  <option value="hi" ${s.language === 'hi' ? 'selected' : ''}>हिन्दी (Hindi)</option>
                </select>
              </div>
              <div class="form-field">
                <label>Currency</label>
                <input type="text" class="form-control" value="INR (₹)" readonly />
              </div>
              <div class="form-field">
                <label>GST Billing</label>
                <select id="set-gst-enabled" class="form-control">
                  <option value="false" ${!s.gstEnabled ? 'selected' : ''}>Disabled (No GST on Bill)</option>
                  <option value="true" ${s.gstEnabled ? 'selected' : ''}>Enabled</option>
                </select>
              </div>
              <div class="form-field">
                <label>GST Rate (%)</label>
                <input type="number" id="set-gst-rate" class="form-control" min="0" max="28" step="0.5" value="${s.gstRate}" />
              </div>
              <div class="form-field">
                <label>GST Calculation Mode</label>
                <select id="set-gst-mode" class="form-control">
                  <option value="exclusive" ${s.gstMode === 'exclusive' ? 'selected' : ''}>Exclusive (Added on Subtotal)</option>
                  <option value="inclusive" ${s.gstMode === 'inclusive' ? 'selected' : ''}>Inclusive (Included in MRP)</option>
                </select>
              </div>
              <div class="form-field">
                <label>Low Stock Alert Threshold</label>
                <input type="number" id="set-low-stock" class="form-control" min="0" step="1" value="${s.lowStockThreshold}" />
              </div>
              <div class="form-field" style="grid-column:1 / -1;">
                <label>Allow Negative Stock (Authorized Override Only)</label>
                <select id="set-neg-stock" class="form-control">
                  <option value="false" ${!s.allowNegativeStock ? 'selected' : ''}>No — Strictly Prevent Negative Stock (Recommended)</option>
                  <option value="true" ${s.allowNegativeStock ? 'selected' : ''}>Yes — Allow Sales Even When Stock is Zero</option>
                </select>
              </div>
            </div>
          </div>

          <div class="panel-card">
            <h3 class="panel-title">80mm Thermal Printer Settings (80mm Only)</h3>
            <div class="form-grid">
              <div class="form-field" style="grid-column:1 / -1;">
                <label>Printer Connection Type</label>
                <select id="set-printer-type" class="form-control">
                  <option value="bluetooth" ${s.printerType === 'bluetooth' ? 'selected' : ''}>Bluetooth 80mm ESC/POS Thermal Printer</option>
                  <option value="system" ${s.printerType === 'system' ? 'selected' : ''}>Android System Print Service (USB / Network 80mm)</option>
                </select>
              </div>
              <div class="form-field" style="grid-column:1 / -1;">
                <label>Paired Bluetooth Thermal Printer</label>
                <div class="input-with-btn">
                  <select id="set-bt-printer" class="form-control">
                    <option value="">-- Select Paired Printer --</option>
                    ${pairedPrinters.map((pr) => `<option value="${esc(pr.address)}" data-name="${esc(pr.name)}" ${s.printerBtAddress === pr.address ? 'selected' : ''}>${esc(pr.name)} (${esc(pr.address)})</option>`).join('')}
                  </select>
                  <button type="button" class="btn-outline" onclick="KiranaApp.refreshBluetoothPrinters()">Refresh</button>
                </div>
              </div>
              <div class="form-field">
                <label>Auto-Print After Payment</label>
                <select id="set-auto-print" class="form-control">
                  <option value="false" ${!s.autoPrintReceipt ? 'selected' : ''}>Manual Print Button</option>
                  <option value="true" ${s.autoPrintReceipt ? 'selected' : ''}>Auto-Print 80mm Receipt</option>
                </select>
              </div>
              <div class="form-field" style="justify-content:flex-end;">
                <button type="button" class="btn-outline" onclick="KiranaApp.testThermalPrint()">Test 80mm Receipt</button>
              </div>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;margin-top:6px;">
          <button type="submit" class="btn-orange" style="min-width:200px;">Save All Settings</button>
        </div>
      </form>
    `;
  }

  function renderBackup(ctx) {
    const { state, t } = ctx;
    return `
      <div class="page-header-row">
        <h1 class="page-title">${t('nav_backup')}</h1>
      </div>

      <div class="alert-banner alert-danger">
        <strong>${t('backup_warning')}</strong>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card accent-blue"><div class="kpi-label">Products Stored</div><div class="kpi-value">${state.products.length}</div></div>
        <div class="kpi-card accent-orange"><div class="kpi-label">Bills / Sales Stored</div><div class="kpi-value">${state.sales.length}</div></div>
        <div class="kpi-card accent-green"><div class="kpi-label">Purchase Entries</div><div class="kpi-value">${state.purchases.length}</div></div>
        <div class="kpi-card accent-red"><div class="kpi-label">Expenses Stored</div><div class="kpi-value">${state.expenses.length}</div></div>
      </div>

      <div class="two-col-grid">
        <div class="panel-card">
          <h3 class="panel-title">Export JSON Backup</h3>
          <p style="color:var(--text-secondary);line-height:1.5;">
            Downloads a complete offline <code>.json</code> snapshot containing all products, categories, stock levels, bills, payments, purchases, expenses, and shop settings.
          </p>
          <button class="btn-orange" onclick="KiranaApp.exportBackupFile()">${t('export_backup')}</button>
        </div>

        <div class="panel-card">
          <h3 class="panel-title">Import &amp; Restore JSON Backup</h3>
          <p style="color:var(--text-secondary);line-height:1.5;">
            Restore a previously exported Kirana Store POS backup file. Restoring replaces the current local IndexedDB store with the backup file's records.
          </p>
          <button class="btn-dark" onclick="KiranaApp.triggerImportBackup()">${t('import_backup')}</button>
        </div>
      </div>
    `;
  }

  global.KiranaViewsFinance = {
    renderSalesHistory,
    renderExpenses,
    openExpenseModal,
    renderProfitLoss,
    renderReports,
    buildReportData,
    renderSettings,
    renderBackup,
  };
})(typeof window !== 'undefined' ? window : globalThis);
