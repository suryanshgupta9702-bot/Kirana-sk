/**
 * 80mm Thermal Printer Module (80mm Thermal ONLY — No A4 support)
 * Supports:
 * 1. Bluetooth Classic SPP ESC/POS 80mm (48 columns) via AndroidPOS native bridge
 * 2. Android System PrintManager 80mm thermal layout
 * 3. In-app 80mm receipt preview
 */
(function (global) {
  'use strict';

  const LINE_WIDTH = 48; // Standard 80mm thermal paper (Font A: 48 chars/line)

  function padRight(str, len) {
    const s = String(str || '');
    return s.length >= len ? s.slice(0, len) : s + ' '.repeat(len - s.length);
  }

  function padLeft(str, len) {
    const s = String(str || '');
    return s.length >= len ? s.slice(0, len) : ' '.repeat(len - s.length) + s;
  }

  function twoCol(left, right, width = LINE_WIDTH) {
    const r = String(right || '');
    const maxL = Math.max(4, width - r.length - 1);
    const l = String(left || '').slice(0, maxL);
    const spaces = Math.max(1, width - l.length - r.length);
    return l + ' '.repeat(spaces) + r;
  }

  function formatDateTime(iso) {
    const d = new Date(iso);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildReceiptHtml(sale, settings) {
    const sym = settings.currencySymbol || '₹';
    const itemsRows = sale.items
      .map(
        (it) => `
        <tr>
          <td class="col-item">${escapeHtml(it.name)}<br><small>${escapeHtml(it.unit)}</small></td>
          <td class="col-num">${sym}${Number(it.sellingPrice).toFixed(2)}</td>
          <td class="col-num">${it.quantity}</td>
          <td class="col-num">${sym}${Number(it.lineTotal).toFixed(2)}</td>
        </tr>`
      )
      .join('');

    return `
      <div class="thermal-80mm-paper">
        ${settings.shopLogo ? `<div class="t-center"><img src="${settings.shopLogo}" class="t-logo" alt="Shop Logo"></div>` : ''}
        <div class="t-center t-shop-name">${escapeHtml(settings.shopName || 'Kirana Store')}</div>
        ${settings.shopAddress ? `<div class="t-center t-sub">${escapeHtml(settings.shopAddress)}</div>` : ''}
        ${settings.shopPhone ? `<div class="t-center t-sub">Ph: ${escapeHtml(settings.shopPhone)}</div>` : ''}
        <div class="t-dash"></div>
        <div class="t-row"><span>Bill No:</span><strong>${escapeHtml(sale.billNumber)}</strong></div>
        <div class="t-row"><span>Date:</span><span>${escapeHtml(formatDateTime(sale.createdAt))}</span></div>
        <div class="t-dash"></div>
        <table class="t-table">
          <thead>
            <tr>
              <th class="col-item">Item</th>
              <th class="col-num">Rate</th>
              <th class="col-num">Qty</th>
              <th class="col-num">Amt</th>
            </tr>
          </thead>
          <tbody>
            ${itemsRows}
          </tbody>
        </table>
        <div class="t-dash"></div>
        <div class="t-row"><span>Subtotal</span><span>${sym}${Number(sale.subtotal).toFixed(2)}</span></div>
        ${Number(sale.discount) > 0 ? `<div class="t-row"><span>Discount</span><span>-${sym}${Number(sale.discount).toFixed(2)}</span></div>` : ''}
        ${sale.gstEnabled ? `<div class="t-row"><span>GST (${sale.gstRate}% ${sale.gstMode === 'inclusive' ? 'Incl.' : 'Excl.'})</span><span>${sym}${Number(sale.gstAmount).toFixed(2)}</span></div>` : ''}
        <div class="t-dash"></div>
        <div class="t-row t-grand"><span>GRAND TOTAL</span><span>${sym}${Number(sale.grandTotal).toFixed(2)}</span></div>
        <div class="t-dash"></div>
        <div class="t-row"><span>Payment:</span><strong>${escapeHtml(sale.paymentMethod)} (PAID)</strong></div>
        ${sale.txRef ? `<div class="t-row"><span>Ref / UTR:</span><span>${escapeHtml(sale.txRef)}</span></div>` : ''}
        ${sale.notes ? `<div class="t-note">Note: ${escapeHtml(sale.notes)}</div>` : ''}
        <div class="t-dash"></div>
        <div class="t-center t-paid-badge">*** PAID ***</div>
        <div class="t-center t-footer">${escapeHtml(settings.receiptFooter || 'Thank you! Visit Again.')}</div>
      </div>
    `;
  }

  /**
   * Build raw ESC/POS bytes for 80mm Thermal Printer (ASCII safe + Rs. for Rupee)
   */
  function buildEscPosBase64(sale, settings) {
    const bytes = [];
    const pushBytes = (...arr) => {
      for (const b of arr) bytes.push(b & 0xff);
    };
    const pushText = (str) => {
      // Replace ₹ with Rs. for standard thermal printer codepage compatibility
      const clean = String(str || '').replace(/₹/g, 'Rs.');
      for (let i = 0; i < clean.length; i++) {
        const code = clean.charCodeAt(i);
        bytes.push(code < 128 ? code : 63);
      }
    };
    const nl = (count = 1) => {
      for (let i = 0; i < count; i++) pushBytes(0x0a);
    };
    const dash = () => {
      pushText('-'.repeat(LINE_WIDTH));
      nl();
    };

    // ESC @ (Initialize)
    pushBytes(0x1b, 0x40);
    // Center align + Bold + Double height/width for Shop Name
    pushBytes(0x1b, 0x61, 0x01);
    pushBytes(0x1b, 0x45, 0x01);
    pushBytes(0x1d, 0x21, 0x11);
    pushText((settings.shopName || 'KIRANA STORE').slice(0, 24));
    nl();
    // Normal size, not bold
    pushBytes(0x1d, 0x21, 0x00);
    pushBytes(0x1b, 0x45, 0x00);
    if (settings.shopAddress) {
      pushText(settings.shopAddress.slice(0, LINE_WIDTH));
      nl();
    }
    if (settings.shopPhone) {
      pushText('Ph: ' + settings.shopPhone);
      nl();
    }

    // Left align metadata
    pushBytes(0x1b, 0x61, 0x00);
    dash();
    pushText(twoCol('Bill: ' + sale.billNumber, formatDateTime(sale.createdAt)));
    nl();
    dash();

    // Header: Item (20) Rate (8) Qty (6) Amt (11)
    pushBytes(0x1b, 0x45, 0x01);
    pushText(padRight('Item', 21) + padLeft('Rate', 8) + padLeft('Qty', 7) + padLeft('Amount', 12));
    nl();
    pushBytes(0x1b, 0x45, 0x00);
    dash();

    for (const it of sale.items) {
      const name = String(it.name || '');
      if (name.length > 20) {
        pushText(name.slice(0, LINE_WIDTH));
        nl();
        pushText(
          padRight('  ' + (it.unit || ''), 21) +
            padLeft(Number(it.sellingPrice).toFixed(2), 8) +
            padLeft(String(it.quantity), 7) +
            padLeft(Number(it.lineTotal).toFixed(2), 12)
        );
        nl();
      } else {
        pushText(
          padRight(name, 21) +
            padLeft(Number(it.sellingPrice).toFixed(2), 8) +
            padLeft(String(it.quantity), 7) +
            padLeft(Number(it.lineTotal).toFixed(2), 12)
        );
        nl();
      }
    }

    dash();
    pushText(twoCol('Subtotal', 'Rs.' + Number(sale.subtotal).toFixed(2)));
    nl();
    if (Number(sale.discount) > 0) {
      pushText(twoCol('Discount', '-Rs.' + Number(sale.discount).toFixed(2)));
      nl();
    }
    if (sale.gstEnabled) {
      pushText(twoCol(`GST (${sale.gstRate}%)`, 'Rs.' + Number(sale.gstAmount).toFixed(2)));
      nl();
    }
    dash();
    pushBytes(0x1b, 0x45, 0x01);
    pushBytes(0x1d, 0x21, 0x01);
    pushText(twoCol('GRAND TOTAL', 'Rs.' + Number(sale.grandTotal).toFixed(2)));
    nl();
    pushBytes(0x1d, 0x21, 0x00);
    pushBytes(0x1b, 0x45, 0x00);
    dash();

    pushText(twoCol('Payment Mode', `${sale.paymentMethod} (PAID)`));
    nl();
    if (sale.txRef) {
      pushText(twoCol('Tx Ref / UTR', sale.txRef));
      nl();
    }
    if (sale.notes) {
      pushText('Note: ' + sale.notes.slice(0, 42));
      nl();
    }
    dash();

    pushBytes(0x1b, 0x61, 0x01);
    pushBytes(0x1b, 0x45, 0x01);
    pushText('*** PAID ***');
    nl();
    pushBytes(0x1b, 0x45, 0x00);
    pushText(settings.receiptFooter || 'Thank you! Visit Again.');
    nl(4);

    // GS V 66 3 -> Feed & partial cut
    pushBytes(0x1d, 0x56, 0x42, 0x03);

    // Base64 encode
    let binary = '';
    const u8 = new Uint8Array(bytes);
    for (let i = 0; i < u8.length; i++) binary += String.fromCharCode(u8[i]);
    return btoa(binary);
  }

  function buildFullPrintDocumentHtml(receiptInnerHtml, title) {
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${escapeHtml(title || '80mm Receipt')}</title>
<style>
  @page { size: 80mm auto; margin: 2mm; }
  body { margin: 0; padding: 0; font-family: 'Courier New', monospace; font-size: 12px; color: #000; background: #fff; }
  .thermal-80mm-paper { width: 76mm; margin: 0 auto; padding: 2mm 0; }
  .t-center { text-align: center; }
  .t-logo { max-width: 48px; max-height: 48px; margin-bottom: 4px; }
  .t-shop-name { font-size: 16px; font-weight: bold; letter-spacing: 0.3px; }
  .t-sub { font-size: 11px; margin-top: 2px; }
  .t-dash { border-top: 1px dashed #000; margin: 6px 0; }
  .t-row { display: flex; justify-content: space-between; font-size: 12px; margin: 2px 0; }
  .t-grand { font-size: 15px; font-weight: bold; }
  .t-table { width: 100%; border-collapse: collapse; font-size: 11px; }
  .t-table th { border-bottom: 1px dashed #000; text-align: left; padding: 3px 0; }
  .t-table td { padding: 3px 0; vertical-align: top; }
  .col-num { text-align: right; white-space: nowrap; }
  .t-note { font-size: 11px; margin-top: 4px; }
  .t-paid-badge { font-weight: bold; margin-top: 4px; }
  .t-footer { font-size: 11px; margin-top: 4px; }
</style>
</head>
<body>${receiptInnerHtml}</body>
</html>`;
  }

  async function printBill80mm(sale, settings) {
    const innerHtml = buildReceiptHtml(sale, settings);
    if (
      settings.printerType === 'bluetooth' &&
      settings.printerBtAddress &&
      global.AndroidPOS &&
      typeof global.AndroidPOS.printThermalEscPos === 'function'
    ) {
      const b64 = buildEscPosBase64(sale, settings);
      const resStr = global.AndroidPOS.printThermalEscPos(b64, settings.printerBtAddress);
      try {
        const res = JSON.parse(resStr);
        if (res.ok) return { ok: true, method: 'bluetooth_escpos' };
        throw new Error(res.error || 'Bluetooth print failed');
      } catch (e) {
        if (e.message && !e.message.includes('JSON')) throw e;
      }
    }

    // Fallback or system printer mode: Android PrintManager 80mm thermal layout
    if (global.AndroidPOS && typeof global.AndroidPOS.printHtml80mm === 'function') {
      const fullHtml = buildFullPrintDocumentHtml(innerHtml, sale.billNumber);
      global.AndroidPOS.printHtml80mm(fullHtml, sale.billNumber);
      return { ok: true, method: 'android_print_80mm' };
    }

    // Standard browser fallback
    const printArea = document.getElementById('print-only-80mm');
    if (printArea) {
      printArea.innerHTML = innerHtml;
      window.print();
    }
    return { ok: true, method: 'web_print' };
  }

  global.KiranaPrinter = {
    buildReceiptHtml,
    buildEscPosBase64,
    buildFullPrintDocumentHtml,
    printBill80mm,
  };
})(typeof window !== 'undefined' ? window : globalThis);
