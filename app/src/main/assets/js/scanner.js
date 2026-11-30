/**
 * Unified Barcode Scanner Module
 * Supports:
 * 1. Mobile Camera Barcode Scanner (Native Android CameraX + ML Kit via AndroidPOS bridge)
 * 2. USB Barcode Scanner (HID Keyboard Wedge)
 * 3. Bluetooth Barcode Scanner (HID Keyboard Wedge)
 */
(function (global) {
  'use strict';

  let hidBuffer = '';
  let hidLastTime = 0;
  let onScanCallback = null;
  let activePurpose = 'billing'; // 'billing' | 'product_form' | 'product_search'
  let onProductFormScan = null;
  let listenerBound = false;

  function init({ onBillingScan, onFormScan } = {}) {
    if (typeof onBillingScan === 'function') {
      onScanCallback = onBillingScan;
    }
    if (typeof onFormScan === 'function') {
      onProductFormScan = onFormScan;
    }

    if (listenerBound) return;
    listenerBound = true;

    // Global HID keyboard-wedge listener for USB / Bluetooth Barcode Scanners
    document.addEventListener('keydown', (e) => {
      const now = Date.now();
      const target = e.target;
      const isScanInput = target && target.id === 'pos-barcode-search';
      const isOtherInput =
        target &&
        !isScanInput &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);

      // Allow normal typing inside other inputs unless user explicitly uses camera button
      if (isOtherInput) return;

      if (e.key === 'Enter' || e.keyCode === 13) {
        if (isScanInput) {
          // Handled directly by the search input Enter handler
          hidBuffer = '';
          return;
        }
        if (hidBuffer.length >= 4 && now - hidLastTime < 350) {
          e.preventDefault();
          const code = hidBuffer.trim();
          hidBuffer = '';
          onBarcodeDetected(code, 'billing', 'hid_scanner');
        } else {
          hidBuffer = '';
        }
        return;
      }

      if (e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (now - hidLastTime > 250) {
          hidBuffer = '';
        }
        hidBuffer += e.key;
        hidLastTime = now;
      }
    });

    // Support standard DOM 'onBarcodeDetected' CustomEvent
    global.addEventListener('onBarcodeDetected', (e) => {
      const detail = e && e.detail;
      const raw = typeof detail === 'string' ? detail : (detail && (detail.code || detail.barcode || detail.rawValue));
      if (!raw) return;
      const purpose = (detail && detail.purpose) || 'billing';
      const source = (detail && detail.source) || 'event';
      onBarcodeDetected(raw, purpose, source);
    });
  }

  function openCameraScanner(purpose = 'billing') {
    activePurpose = purpose || 'billing';
    if (global.AndroidPOS && typeof global.AndroidPOS.openBarcodeScanner === 'function') {
      global.AndroidPOS.openBarcodeScanner(activePurpose);
    } else if (global.KiranaViewsPOS && typeof global.KiranaViewsPOS.showManualScanModal === 'function' && global.KiranaApp && typeof global.KiranaApp.getCtx === 'function') {
      global.KiranaViewsPOS.showManualScanModal(global.KiranaApp.getCtx(), activePurpose);
    } else {
      const manual = typeof global.prompt === 'function'
        ? global.prompt('Enter barcode to scan / test:')
        : '';
      if (manual && manual.trim()) {
        onBarcodeDetected(manual.trim(), activePurpose, 'manual_prompt');
      }
    }
  }

  function onBarcodeDetected(code, purpose, source) {
    const clean = String(code || '').trim();
    if (!clean) return;
    const p = purpose || activePurpose || 'billing';
    activePurpose = 'billing';

    if (p === 'product_form') {
      if (typeof onProductFormScan === 'function') {
        onProductFormScan(clean);
      } else {
        const bcInput = document.getElementById('pf-barcode');
        if (bcInput) bcInput.value = clean;
      }
      return;
    }

    dispatchScannedCode(clean, source || 'camera');
  }

  function onNativeBarcodeScanned(code, purpose) {
    onBarcodeDetected(code, purpose, 'camera');
  }

  function dispatchScannedCode(code, source) {
    if (typeof onScanCallback === 'function') {
      onScanCallback(code, source);
      return;
    }
    if (global.KiranaApp && typeof global.KiranaApp.handleBarcodeScan === 'function') {
      global.KiranaApp.handleBarcodeScan(code, source);
    } else if (global.KiranaViewsPOS && typeof global.KiranaViewsPOS.handleBarcodeDetected === 'function' && global.KiranaApp && typeof global.KiranaApp.getCtx === 'function') {
      global.KiranaViewsPOS.handleBarcodeDetected(global.KiranaApp.getCtx(), code, source);
    }
  }

  global.KiranaScanner = {
    init,
    openCameraScanner,
    onBarcodeDetected,
    onNativeBarcodeScanned,
    dispatchScannedCode,
  };
})(typeof window !== 'undefined' ? window : globalThis);
