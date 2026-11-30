/**
 * Products, Stock Management, and Purchase Entry Views
 */
(function (global) {
  'use strict';

  const UNITS = ['Piece', 'KG', 'Gram', 'Litre', 'ML', 'Packet', 'Box'];

  function renderProducts(ctx) {
    const { state, t, tCategory, fmt, esc } = ctx;
    const search = (state.productSearch || '').trim().toLowerCase();
    const catFilter = state.productCatFilter || 'All Products';

    const list = state.products.filter((p) => {
      if (catFilter !== 'All Products' && p.category !== catFilter) return false;
      if (!search) return true;
      return (
        (p.name || '').toLowerCase().includes(search) ||
        (p.barcode || '').toLowerCase().includes(search) ||
        (p.category || '').toLowerCase().includes(search)
      );
    });

    const threshold = Number(state.settings.lowStockThreshold ?? 5);

    return `
      <div class="page-header-row">
        <h1 class="page-title">${t('nav_products')} (${state.products.length})</h1>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-outline" onclick="KiranaApp.openCategoryModal()">+ Category</button>
          <button class="btn-orange" onclick="KiranaApp.openProductModal(null)">+ ${t('add_product')}</button>
        </div>
      </div>

      <div class="panel-card">
        <div class="form-grid" style="margin-bottom:12px;">
          <div class="form-field">
            <label>Search Name or Barcode</label>
            <div class="input-with-btn">
              <input
                type="text"
                id="prod-search-input"
                class="form-control"
                placeholder="Search product or barcode..."
                value="${esc(state.productSearch || '')}"
                oninput="KiranaApp.setProductSearch(this.value)"
              />
              <button class="btn-outline" type="button" onclick="KiranaScanner.openCameraScanner('product_search')">Scan</button>
            </div>
          </div>
          <div class="form-field">
            <label>Filter by Category</label>
            <select class="form-control" onchange="KiranaApp.setProductCatFilter(this.value)">
              <option value="All Products">${tCategory('All Products')}</option>
              ${state.categories.map((c) => `<option value="${esc(c.name)}" ${catFilter === c.name ? 'selected' : ''}>${esc(tCategory(c.name))}</option>`).join('')}
            </select>
          </div>
        </div>

        ${
          list.length === 0
            ? `<div class="panel-card" style="text-align:center;margin-top:8px;">
                <p style="margin-top:0;color:var(--text-secondary);">No products found${state.productSearch ? ` for "${esc(state.productSearch)}"` : ''}. Tap below to add it to inventory.</p>
                <button class="btn-orange" onclick="KiranaApp.openProductModal(${state.productSearch ? `{ barcode: '${esc(state.productSearch.replace(/\\/g, '\\\\').replace(/'/g, "\\'"))}' }` : 'null'})">+ ${t('add_product')}</button>
              </div>`
            : `<div class="table-wrap"><table class="pos-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU / Barcode</th>
                    <th>Category</th>
                    <th>Cost</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Expiry</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${list.map((p) => {
                    const stk = Number(p.stock || 0);
                    return `
                      <tr>
                        <td>
                          <div style="display:flex;align-items:center;gap:8px;">
                            ${p.image ? `<img src="${p.image}" style="width:36px;height:36px;border-radius:6px;object-fit:cover;">` : ''}
                            <strong>${esc(p.name)}</strong>
                          </div>
                        </td>
                        <td><code>${esc(p.barcode || '—')}</code></td>
                        <td>${esc(tCategory(p.category))}</td>
                        <td>${fmt(p.purchasePrice)}</td>
                        <td><strong>${fmt(p.sellingPrice)}</strong></td>
                        <td>
                          <span class="badge ${stk <= 0 ? 'badge-red' : stk <= threshold ? 'badge-orange' : 'badge-green'}">
                            ${stk} ${esc(p.unit)}
                          </span>
                        </td>
                        <td>${p.expiryDate ? esc(p.expiryDate) : '—'}</td>
                        <td>
                          <div style="display:flex;gap:6px;">
                            <button class="btn-outline" style="min-height:32px;padding:3px 9px;font-size:12px;" onclick="KiranaApp.editProductById('${p.id}')">Edit</button>
                            <button class="btn-danger-soft" style="min-height:32px;padding:3px 9px;font-size:12px;" onclick="KiranaApp.deleteProduct('${p.id}')">Del</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table></div>`
        }
      </div>
    `;
  }

  function openProductModal(ctx, initialData) {
    const { state, t, tCategory, fmt, esc, openModal, showToast } = ctx;
    const isEdit = !!(initialData && initialData.id);
    const defaults = {
      name: '',
      barcode: '',
      category: state.categories[0]?.name || 'Grocery',
      image: '',
      purchasePrice: '',
      sellingPrice: '',
      stock: 0,
      unit: 'Piece',
      expiryDate: '',
    };
    const p = initialData ? { ...defaults, ...initialData } : defaults;

    let currentImg = p.image || '';
    let saveAnotherMode = false;

    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${isEdit ? t('edit_product') : t('add_product')}</h3>
        <button class="icon-btn" style="min-width:36px;min-height:36px;" onclick="KiranaApp.closeModal()">&times;</button>
      </div>
      <form id="product-form" class="form-grid">
        ${!isEdit && initialData && initialData.unknownBarcodePrompt && p.barcode ? `
          <div id="pf-unknown-barcode-banner" class="alert-banner alert-warn" style="grid-column:1 / -1;margin-bottom:2px;">
            <strong>${esc(t('unknown_barcode_title'))}:</strong> ${esc(t('unknown_barcode_msg'))} <strong style="font-size:14.5px;">${esc(p.barcode)}</strong>
          </div>
        ` : ''}
        <div class="form-field" style="grid-column:1 / -1;">
          <label for="pf-name">${t('product_name_label')}</label>
          <input type="text" id="pf-name" class="form-control" required value="${esc(p.name)}" placeholder="e.g. Tata Salt 1kg" autocomplete="off" />
        </div>
        <div class="form-field" style="grid-column:1 / -1;">
          <label for="pf-barcode">${t('sku_barcode_label')}</label>
          <div class="input-with-btn">
            <input type="text" id="pf-barcode" class="form-control" value="${esc(p.barcode || p.sku || '')}" placeholder="Scan barcode or enter SKU (e.g. 8901058001)" autocomplete="off" />
            <button type="button" class="btn-outline" id="pf-scan-btn">Scan</button>
            <button type="button" class="btn-outline" id="pf-gen-barcode">Auto</button>
          </div>
        </div>
        <div class="form-field">
          <label for="pf-category">${t('category_label')}</label>
          <select id="pf-category" class="form-control">
            ${state.categories.map((c) => `<option value="${esc(c.name)}" ${p.category === c.name ? 'selected' : ''}>${esc(tCategory(c.name))}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label for="pf-unit">${t('unit_label')}</label>
          <select id="pf-unit" class="form-control">
            ${UNITS.map((u) => `<option value="${u}" ${p.unit === u ? 'selected' : ''}>${u}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label for="pf-cost">${t('cost_price_label')}</label>
          <input type="number" id="pf-cost" class="form-control" min="0" step="any" required value="${p.purchasePrice !== '' ? p.purchasePrice : ''}" placeholder="0.00" />
        </div>
        <div class="form-field">
          <label for="pf-price">${t('selling_price_label')}</label>
          <input type="number" id="pf-price" class="form-control" min="0" step="any" required value="${p.sellingPrice !== '' ? p.sellingPrice : ''}" placeholder="0.00" />
        </div>
        <div id="pf-margin-preview" style="grid-column:1 / -1;font-size:12px;font-weight:700;color:var(--text-muted);margin-top:-4px;"></div>
        <div class="form-field">
          <label for="pf-stock">${isEdit ? t('available_stock_label') : t('opening_stock_label')}</label>
          <input type="number" id="pf-stock" class="form-control" step="any" required value="${p.stock ?? 0}" onfocus="this.select()" placeholder="0" />
        </div>
        <div class="form-field">
          <label for="pf-expiry">${t('expiry_label')}</label>
          <input type="date" id="pf-expiry" class="form-control" value="${esc(p.expiryDate || '')}" />
        </div>
        <div class="form-field" style="grid-column:1 / -1;">
          <label>${t('product_image_label')}</label>
          <div style="display:flex;align-items:center;gap:10px;">
            <div id="pf-img-preview" style="width:52px;height:52px;border-radius:8px;border:1px solid var(--border);display:flex;align-items:center;justify-content:center;overflow:hidden;background:var(--bg-panel);">
              ${currentImg ? `<img src="${currentImg}" style="width:100%;height:100%;object-fit:cover;">` : '<small>None</small>'}
            </div>
            <button type="button" class="btn-outline" id="pf-pick-img">Choose Image</button>
            <button type="button" class="btn-danger-soft" id="pf-clear-img">Remove</button>
          </div>
        </div>
        <div style="grid-column:1 / -1;display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:6px;">
          <button type="button" class="btn-outline" onclick="KiranaApp.closeModal()">${t('cancel')}</button>
          ${!isEdit && initialData && initialData.unknownBarcodePrompt ? `<button type="button" class="btn-dark" id="pf-quick-sale-btn">+ ${t('quick_sale')}</button>` : ''}
          ${!isEdit ? `<button type="button" class="btn-outline" id="pf-save-another">${t('save_add_another')}</button>` : ''}
          <button type="submit" class="btn-orange" id="pf-submit-btn">${t('save')}</button>
        </div>
      </form>
    `);

    const nameEl = document.getElementById('pf-name');
    const barcodeEl = document.getElementById('pf-barcode');
    const costEl = document.getElementById('pf-cost');
    const priceEl = document.getElementById('pf-price');
    const stockEl = document.getElementById('pf-stock');
    const marginEl = document.getElementById('pf-margin-preview');
    const submitBtn = document.getElementById('pf-submit-btn');
    const saveAnotherBtn = document.getElementById('pf-save-another');
    const quickSaleAltBtn = document.getElementById('pf-quick-sale-btn');

    function updateMarginPreview() {
      const costVal = Number(costEl.value);
      const priceVal = Number(priceEl.value);
      if (costEl.value === '' || priceEl.value === '' || !Number.isFinite(costVal) || !Number.isFinite(priceVal)) {
        marginEl.textContent = '';
        return;
      }
      const profit = priceVal - costVal;
      const pct = costVal > 0 ? ((profit / costVal) * 100).toFixed(1) : (priceVal > 0 ? '100.0' : '0.0');
      if (profit < 0) {
        marginEl.style.color = 'var(--red)';
        marginEl.textContent = `Warning: Selling below cost (${fmt(profit)} / unit)`;
      } else {
        marginEl.style.color = 'var(--green)';
        marginEl.textContent = `Profit Margin: ${fmt(profit)} / unit (${pct}% markup)`;
      }
    }

    costEl.addEventListener('input', updateMarginPreview);
    priceEl.addEventListener('input', updateMarginPreview);
    updateMarginPreview();

    // Prevent USB/BT barcode scanner Enter key in SKU/Barcode input from accidentally submitting incomplete form
    barcodeEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!nameEl.value.trim()) {
          nameEl.focus();
        } else {
          costEl.focus();
        }
      }
    });

    setTimeout(() => {
      if (!nameEl.value) nameEl.focus();
    }, 40);

    document.getElementById('pf-scan-btn').onclick = () => {
      KiranaScanner.openCameraScanner('product_form');
    };
    document.getElementById('pf-gen-barcode').onclick = () => {
      const code = '890' + String(Date.now()).slice(-9) + Math.floor(Math.random() * 9);
      barcodeEl.value = code;
    };
    document.getElementById('pf-pick-img').onclick = () => {
      ctx.pickImage((dataUrl) => {
        currentImg = dataUrl;
        document.getElementById('pf-img-preview').innerHTML = `<img src="${currentImg}" style="width:100%;height:100%;object-fit:cover;">`;
      });
    };
    document.getElementById('pf-clear-img').onclick = () => {
      currentImg = '';
      document.getElementById('pf-img-preview').innerHTML = '<small>None</small>';
    };

    if (saveAnotherBtn) {
      saveAnotherBtn.onclick = () => {
        saveAnotherMode = true;
        document.getElementById('product-form').requestSubmit();
      };
    }

    if (quickSaleAltBtn) {
      quickSaleAltBtn.onclick = () => {
        const prefill = barcodeEl.value.trim() || p.barcode || '';
        ctx.closeModal();
        if (global.KiranaViewsPOS && typeof global.KiranaViewsPOS.showQuickSaleModal === 'function') {
          global.KiranaViewsPOS.showQuickSaleModal(ctx, prefill);
        }
      };
    }

    document.getElementById('product-form').onsubmit = async (e) => {
      e.preventDefault();
      const name = nameEl.value.trim();
      const cost = Number(costEl.value);
      const price = Number(priceEl.value);
      const stock = Number(stockEl.value);
      if (!name) {
        showToast('Product name is required', 'error');
        nameEl.focus();
        return;
      }
      if (!Number.isFinite(cost) || cost < 0) {
        showToast('Enter a valid cost price (0 or more).', 'error');
        costEl.focus();
        return;
      }
      if (!Number.isFinite(price) || price < 0) {
        showToast('Enter a valid selling price (0 or more).', 'error');
        priceEl.focus();
        return;
      }
      if (!Number.isFinite(stock) || (stock < 0 && !state.settings.allowNegativeStock)) {
        showToast('Negative stock is disabled in Settings.', 'error');
        stockEl.focus();
        return;
      }

      submitBtn.disabled = true;
      if (saveAnotherBtn) saveAnotherBtn.disabled = true;

      const selectedCategory = document.getElementById('pf-category').value;
      const selectedUnit = document.getElementById('pf-unit').value;

      try {
        const savedRecord = await KiranaDB.saveProduct({
          id: isEdit ? p.id : undefined,
          name,
          barcode: barcodeEl.value.trim(),
          category: selectedCategory,
          unit: selectedUnit,
          purchasePrice: cost,
          sellingPrice: price,
          stock,
          expiryDate: document.getElementById('pf-expiry').value,
          image: currentImg,
        });
        await ctx.reloadData();

        let addedToBill = false;
        const autoAddRequested = !isEdit && initialData && initialData.autoAddToCartOnSave && savedRecord;
        if (autoAddRequested && (Number(savedRecord.stock || 0) > 0 || state.settings.allowNegativeStock)) {
          if (state.currentPage !== 'billing') ctx.navigate('billing');
          addedToBill = typeof ctx.addToCart === 'function' ? ctx.addToCart(savedRecord.id, 1) : false;
        }

        showToast(
          isEdit
            ? 'Product updated'
            : addedToBill
            ? `"${name}" saved & added to bill`
            : autoAddRequested && Number(savedRecord?.stock || 0) <= 0
            ? `"${name}" saved to Inventory (0 stock — restock to add to bill)`
            : `"${name}" saved to Inventory`,
          'success'
        );
        if (saveAnotherMode && !isEdit) {
          saveAnotherMode = false;
          openProductModal(ctx, { category: selectedCategory, unit: selectedUnit });
        } else {
          ctx.closeModal();
        }
      } catch (err) {
        saveAnotherMode = false;
        submitBtn.disabled = false;
        if (saveAnotherBtn) saveAnotherBtn.disabled = false;
        showToast(err.message || 'Could not save product', 'error');
      }
    };
  }

  function renderStock(ctx) {
    const { state, t, fmt, esc } = ctx;
    const tab = state.stockTab || 'all';
    const threshold = Number(state.settings.lowStockThreshold ?? 5);
    const today = KiranaDB.toDateKey();
    const soonDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

    const lowList = state.products.filter((p) => Number(p.stock || 0) <= threshold);
    const expiryList = state.products.filter((p) => p.expiryDate && p.expiryDate <= soonDate);

    let displayProds = state.products;
    if (tab === 'low') displayProds = lowList;
    if (tab === 'expiry') displayProds = expiryList;

    const logs = [...state.stockLogs].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 60);

    return `
      <div class="page-header-row">
        <h1 class="page-title">${t('nav_stock')}</h1>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-outline" onclick="KiranaApp.openProductModal(null)">+ ${t('add_product')}</button>
          <button class="btn-orange" onclick="KiranaApp.navigate('purchase_entry')">+ ${t('nav_purchase_entry')}</button>
        </div>
      </div>

      <div class="chip-row">
        <button class="filter-chip ${tab === 'all' ? 'active' : ''}" onclick="KiranaApp.setStockTab('all')">All Stock (${state.products.length})</button>
        <button class="filter-chip ${tab === 'low' ? 'active' : ''}" onclick="KiranaApp.setStockTab('low')">Low Stock Alerts (${lowList.length})</button>
        <button class="filter-chip ${tab === 'expiry' ? 'active' : ''}" onclick="KiranaApp.setStockTab('expiry')">Expiry Alerts &le;30d (${expiryList.length})</button>
        <button class="filter-chip ${tab === 'logs' ? 'active' : ''}" onclick="KiranaApp.setStockTab('logs')">Stock Movement Logs (${logs.length})</button>
      </div>

      <div class="panel-card">
        ${
          tab === 'logs'
            ? `<div class="table-wrap"><table class="pos-table">
                <thead><tr><th>Date</th><th>Product</th><th>Type</th><th>Qty</th><th>Prev &rarr; New</th><th>Reason</th></tr></thead>
                <tbody>
                  ${logs.length === 0 ? '<tr><td colspan="6">No stock movements recorded yet.</td></tr>' : logs.map((l) => `
                    <tr>
                      <td>${new Date(l.createdAt).toLocaleString()}</td>
                      <td><strong>${esc(l.productName)}</strong></td>
                      <td><span class="badge ${l.type === 'IN' ? 'badge-green' : l.type === 'OUT' ? 'badge-red' : 'badge-blue'}">${esc(l.type)}</span></td>
                      <td>${l.quantity}</td>
                      <td>${l.previousStock} &rarr; <strong>${l.newStock}</strong></td>
                      <td>${esc(l.reason)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table></div>`
            : `<div class="table-wrap"><table class="pos-table">
                <thead><tr><th>Product</th><th>Cost</th><th>Selling</th><th>Current Stock</th><th>Expiry</th><th>Adjust</th></tr></thead>
                <tbody>
                  ${displayProds.length === 0 ? '<tr><td colspan="6">No matching items in this stock view.</td></tr>' : displayProds.map((p) => {
                    const stk = Number(p.stock || 0);
                    const isExpired = p.expiryDate && p.expiryDate < today;
                    return `
                      <tr>
                        <td><strong>${esc(p.name)}</strong><br><small>${esc(p.barcode || '')}</small></td>
                        <td>${fmt(p.purchasePrice)}</td>
                        <td>${fmt(p.sellingPrice)}</td>
                        <td><span class="badge ${stk <= 0 ? 'badge-red' : stk <= threshold ? 'badge-orange' : 'badge-green'}">${stk} ${esc(p.unit)}</span></td>
                        <td>${p.expiryDate ? `<span class="badge ${isExpired ? 'badge-red' : 'badge-orange'}">${esc(p.expiryDate)}</span>` : '—'}</td>
                        <td>
                          <div style="display:flex;gap:6px;">
                            <button class="btn-green" style="min-height:32px;padding:3px 9px;font-size:12px;" onclick="KiranaApp.openStockAdjustModal('${p.id}', 'IN')">+ In</button>
                            <button class="btn-danger-soft" style="min-height:32px;padding:3px 9px;font-size:12px;" onclick="KiranaApp.openStockAdjustModal('${p.id}', 'OUT')">- Out</button>
                            <button class="btn-outline" style="min-height:32px;padding:3px 9px;font-size:12px;" onclick="KiranaApp.openStockAdjustModal('${p.id}', 'SET')">Set</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table></div>`
        }
      </div>
    `;
  }

  function openStockAdjustModal(ctx, productId, mode) {
    const { state, esc, openModal, showToast } = ctx;
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return;

    const title = mode === 'IN' ? 'Stock In' : mode === 'OUT' ? 'Stock Out' : 'Set Exact Stock';
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${title} — ${esc(prod.name)}</h3>
        <button class="icon-btn" style="min-width:36px;min-height:36px;" onclick="KiranaApp.closeModal()">&times;</button>
      </div>
      <div class="alert-banner alert-info">
        Current Stock: <strong>${prod.stock} ${esc(prod.unit)}</strong>
      </div>
      <form id="stock-adj-form" class="form-grid">
        <div class="form-field">
          <label>${mode === 'SET' ? 'New Stock Quantity' : 'Quantity'} (${esc(prod.unit)}) *</label>
          <input type="number" id="sa-qty" class="form-control" step="any" min="0.01" required placeholder="Enter quantity" />
        </div>
        <div class="form-field">
          <label>Reason / Note</label>
          <input type="text" id="sa-reason" class="form-control" value="${mode === 'IN' ? 'Stock Restock' : mode === 'OUT' ? 'Damaged / Spoilage' : 'Physical Count Correction'}" />
        </div>
        <div style="grid-column:1 / -1;display:flex;gap:10px;justify-content:flex-end;">
          <button type="button" class="btn-outline" onclick="KiranaApp.closeModal()">Cancel</button>
          <button type="submit" class="btn-orange">Save Adjustment</button>
        </div>
      </form>
    `);

    document.getElementById('stock-adj-form').onsubmit = async (e) => {
      e.preventDefault();
      try {
        await KiranaDB.adjustStock({
          productId: prod.id,
          type: mode,
          quantity: Number(document.getElementById('sa-qty').value),
          reason: document.getElementById('sa-reason').value.trim(),
          allowNegative: !!state.settings.allowNegativeStock,
        });
        await ctx.reloadData();
        ctx.closeModal();
        showToast('Stock updated successfully', 'success');
      } catch (err) {
        showToast(err.message || 'Stock adjustment failed', 'error');
      }
    };
  }

  function renderPurchaseEntry(ctx) {
    const { state, t, fmt, esc } = ctx;
    const draft = state.purchaseDraft || [];
    const draftTotal = draft.reduce((s, d) => s + Number(d.quantity) * Number(d.purchasePrice), 0);
    const purchases = [...state.purchases].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    return `
      <div class="page-header-row">
        <h1 class="page-title">${t('nav_purchase_entry')}</h1>
      </div>

      <div class="two-col-grid">
        <div class="panel-card">
          <h3 class="panel-title">New Wholesale Purchase</h3>
          <div class="form-grid" style="margin-bottom:12px;">
            <div class="form-field">
              <label>Invoice / Bill Ref</label>
              <input type="text" id="pur-invoice" class="form-control" placeholder="e.g. INV-2026-14" value="${esc(state.purInvoice || '')}" oninput="KiranaApp.setPurchaseMeta('purInvoice', this.value)" />
            </div>
            <div class="form-field">
              <label>Purchase Date</label>
              <input type="date" id="pur-date" class="form-control" value="${esc(state.purDate || KiranaDB.toDateKey())}" onchange="KiranaApp.setPurchaseMeta('purDate', this.value)" />
            </div>
            <div class="form-field" style="grid-column:1 / -1;">
              <label>Supplier / Wholesaler Note (optional)</label>
              <input type="text" id="pur-note" class="form-control" placeholder="e.g. Metro Wholesale / Cash" value="${esc(state.purNote || '')}" oninput="KiranaApp.setPurchaseMeta('purNote', this.value)" />
            </div>
          </div>

          <div style="border-top:1px solid var(--border);padding-top:10px;margin-bottom:10px;">
            <strong style="font-size:13px;">Add Item to Purchase</strong>
            <div class="form-grid" style="margin-top:8px;">
              <div class="form-field">
                <label>Product</label>
                <select id="pur-prod-select" class="form-control">
                  ${state.products.length === 0 ? '<option value="">No products available</option>' : state.products.map((p) => `<option value="${p.id}">${esc(p.name)} (Cur: ${p.stock} ${esc(p.unit)})</option>`).join('')}
                </select>
              </div>
              <div class="form-field">
                <label>Qty Received</label>
                <input type="number" id="pur-item-qty" class="form-control" min="0.01" step="any" placeholder="e.g. 20" />
              </div>
              <div class="form-field">
                <label>Purchase Cost / Unit (₹)</label>
                <input type="number" id="pur-item-cost" class="form-control" min="0" step="any" placeholder="e.g. 42.00" />
              </div>
              <div class="form-field">
                <label>Update Selling Price (optional ₹)</label>
                <input type="number" id="pur-item-sell" class="form-control" min="0" step="any" placeholder="Leave blank to keep" />
              </div>
            </div>
            <button class="btn-outline" style="margin-top:10px;" type="button" onclick="KiranaApp.addPurchaseLine()">+ Add Item to List</button>
          </div>

          ${
            draft.length > 0
              ? `<div class="table-wrap" style="margin-top:10px;">
                  <table class="pos-table">
                    <thead><tr><th>Product</th><th>Qty</th><th>Cost</th><th>Total</th><th></th></tr></thead>
                    <tbody>
                      ${draft.map((line, idx) => `
                        <tr>
                          <td>${esc(line.name)}</td>
                          <td>${line.quantity}</td>
                          <td>${fmt(line.purchasePrice)}</td>
                          <td><strong>${fmt(line.quantity * line.purchasePrice)}</strong></td>
                          <td><button class="btn-danger-soft" style="min-height:28px;padding:2px 8px;" onclick="KiranaApp.removePurchaseLine(${idx})">&times;</button></td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">
                  <strong>Purchase Total: ${fmt(draftTotal)}</strong>
                  <button class="btn-orange" onclick="KiranaApp.commitPurchase()">Save Purchase &amp; Stock In</button>
                </div>`
              : `<div class="alert-banner alert-info">Add purchased items above to increase stock and update purchase cost.</div>`
          }
        </div>

        <div class="panel-card">
          <h3 class="panel-title">Recent Purchase Entries</h3>
          ${
            purchases.length === 0
              ? `<div class="alert-banner alert-info">No purchase entries recorded yet.</div>`
              : `<div class="table-wrap"><table class="pos-table">
                  <thead><tr><th>Ref</th><th>Date</th><th>Items</th><th>Total</th></tr></thead>
                  <tbody>
                    ${purchases.slice(0, 20).map((pu) => `
                      <tr>
                        <td><strong>${esc(pu.invoiceRef)}</strong><br><small>${esc(pu.supplierNote || '')}</small></td>
                        <td>${esc(pu.dateKey)}</td>
                        <td>${pu.items.map((i) => `${esc(i.name)} (${i.quantity})`).join(', ')}</td>
                        <td><strong>${fmt(pu.totalAmount)}</strong></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table></div>`
          }
        </div>
      </div>
    `;
  }

  global.KiranaViewsInventory = {
    renderProducts,
    openProductModal,
    renderStock,
    openStockAdjustModal,
    renderPurchaseEntry,
  };
})(typeof window !== 'undefined' ? window : globalThis);
