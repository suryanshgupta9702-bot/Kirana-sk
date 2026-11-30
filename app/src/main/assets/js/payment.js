/**
 * Payment Module for Kirana Store POS
 * Supports Cash Payment & Dynamic UPI QR Payment with Genuine Verification.
 * Never simulates UPI payment success or marks paid simply on QR scan / app return.
 */
(function (global) {
  'use strict';

  function buildUpiUri({ merchantUpiId, shopName, amount, billRef, txRef }) {
    const pa = encodeURIComponent(merchantUpiId.trim());
    const pn = encodeURIComponent((shopName || 'Kirana Store').trim().slice(0, 50));
    const am = Number(amount).toFixed(2);
    const tn = encodeURIComponent(`Bill ${billRef || txRef}`);
    const tr = encodeURIComponent(txRef);
    return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}&tr=${tr}`;
  }

  function generatePendingTxRef() {
    const ts = Date.now().toString(36).toUpperCase();
    const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `KRN${ts}${rnd}`;
  }

  function renderUpiQr(canvasEl, upiUri) {
    if (!canvasEl || !global.KiranaQR) return;
    global.KiranaQR.renderToCanvas(canvasEl, upiUri, 236);
  }

  /**
   * Gateway Verification (used ONLY when merchant explicitly configures a real payment gateway status endpoint)
   */
  async function verifyUpiViaGateway(settings, { txRef, amount }) {
    const endpoint = (settings.upiGatewayEndpoint || '').trim();
    if (!endpoint) {
      throw new Error('Payment Gateway verification URL is not configured in Settings.');
    }
    const headers = { 'Content-Type': 'application/json' };
    if (settings.upiGatewayAuthHeader && settings.upiGatewayAuthHeader.trim()) {
      headers['Authorization'] = settings.upiGatewayAuthHeader.trim();
    }
    const url = new URL(endpoint);
    url.searchParams.set('txRef', txRef);
    url.searchParams.set('amount', Number(amount).toFixed(2));

    const resp = await fetch(url.toString(), { method: 'GET', headers });
    if (!resp.ok) {
      throw new Error(`Gateway verification failed (HTTP ${resp.status}).`);
    }
    const data = await resp.json();
    const status = String(data.status || data.paymentStatus || '').toUpperCase();
    const paidStatuses = ['PAID', 'SUCCESS', 'CAPTURED', 'COMPLETED'];
    if (!paidStatuses.includes(status)) {
      throw new Error(`Payment not confirmed yet (Gateway status: ${status || 'PENDING'}).`);
    }
    if (data.amount !== undefined && Math.abs(Number(data.amount) - Number(amount)) > 0.01) {
      throw new Error('Gateway paid amount mismatch.');
    }
    return {
      verified: true,
      utr: String(data.utr || data.rrn || data.transactionId || txRef),
      mode: 'GATEWAY_API',
    };
  }

  global.KiranaPayment = {
    buildUpiUri,
    generatePendingTxRef,
    renderUpiQr,
    verifyUpiViaGateway,
  };
})(typeof window !== 'undefined' ? window : globalThis);
