'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Script from 'next/script';
import {
  CheckCircle2,
  CreditCard,
  FileText,
  Loader2,
  ShieldCheck,
  AlertCircle,
  Smartphone,
  Copy,
  Clock,
  Camera,
  MessageCircle,
} from 'lucide-react';

interface PendingUpi {
  paymentId: number;
  billId: string;
  amount: number;
  utr: string;
  createdAt: string;
}

interface PaySummary {
  orderId: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  boutiqueName: string;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  requestedAdvance?: number;
  payableNow?: number;
  deliveryDate: string | null;
  invoiceUrl: string;
  razorpayKeyId: string;
  upiId?: string;
  upiPayeeName?: string;
  paymentModePreference?: 'BOTH' | 'DIRECT_UPI' | 'RAZORPAY';
  boutiqueWhatsAppPhone?: string;
  pendingUpiSubmissions?: PendingUpi[];
}

interface VerifiedReceipt {
  billId: string;
  amount: number;
  paymentMode: string;
  transactionId: string;
  balanceDue: number;
  orderNumber: string;
  invoiceUrl: string;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function OrderPayPage() {
  const params = useParams();
  const orderId = String(params?.orderId || '');
  const API_BASE =
    process.env.NEXT_PUBLIC_API_URL || 'https://api-stage.sewvee.com';

  const [summary, setSummary] = useState<PaySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [receipt, setReceipt] = useState<VerifiedReceipt | null>(null);

  const [payTab, setPayTab] = useState<'UPI' | 'RAZORPAY'>('RAZORPAY');
  const [upiAttempted, setUpiAttempted] = useState(false);
  const [utrInput, setUtrInput] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | null>(null);
  const [submittingUtr, setSubmittingUtr] = useState(false);
  const [upiSubmittedMsg, setUpiSubmittedMsg] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [markingTestPaid, setMarkingTestPaid] = useState(false);

  const payableAmount = summary
    ? summary.payableNow && summary.payableNow > 0 && summary.payableNow < summary.balanceDue
      ? summary.payableNow
      : summary.balanceDue
    : 0;
  const isAdvancePay = Boolean(summary && payableAmount > 0 && payableAmount < summary.balanceDue);

  const loadSummary = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/whatsapp/orders/${encodeURIComponent(orderId)}/pay-summary`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || 'Unable to load order payment details');
      }
      setSummary(data);
      const pref = data?.paymentModePreference || 'BOTH';
      if (pref === 'DIRECT_UPI' || (!data?.razorpayKeyId && data?.upiId)) {
        setPayTab('UPI');
      } else if (data?.upiId && pref === 'BOTH') {
        setPayTab('UPI');
      } else {
        setPayTab('RAZORPAY');
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to load order payment details');
    } finally {
      setLoading(false);
    }
  }, [API_BASE, orderId]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    if (typeof window === 'undefined' || !orderId) return;
    const key = `sewvee_upi_attempted_${orderId}`;
    if (window.sessionStorage.getItem(key) === '1') {
      setUpiAttempted(true);
    }
    const onReturn = () => {
      if (document.visibilityState === 'visible' && window.sessionStorage.getItem(key) === '1') {
        setUpiAttempted(true);
      }
    };
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('focus', onReturn);
    return () => {
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('focus', onReturn);
    };
  }, [orderId]);

  const handlePayNow = async () => {
    if (!summary || summary.balanceDue <= 0 || paying) return;
    setPaying(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/whatsapp/orders/${summary.orderId}/razorpay-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: payableAmount }),
      });
      const orderData = await res.json();
      if (!res.ok) {
        throw new Error(orderData?.message || 'Failed to initiate Razorpay payment');
      }

      if (!window.Razorpay) {
        throw new Error('Razorpay checkout script is still loading. Please try again.');
      }

      const options = {
        key: orderData.keyId || summary.razorpayKeyId,
        amount: orderData.amountPaise,
        currency: orderData.currency || 'INR',
        name: summary.boutiqueName || 'The Inba Boutique',
        description: `Order ${summary.orderNumber} Payment`,
        order_id: orderData.razorpayOrderId,
        prefill: {
          name: summary.customerName,
          contact: summary.customerPhone,
        },
        theme: { color: '#5B43EE' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch(
              `${API_BASE}/api/whatsapp/orders/${summary.orderId}/razorpay-verify`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(response),
              },
            );
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.success) {
              throw new Error(verifyData?.message || 'Payment verification failed');
            }
            setReceipt(verifyData);
            await loadSummary();
          } catch (vErr: any) {
            setError(vErr?.message || 'Payment verification failed');
          } finally {
            setPaying(false);
          }
        },
        modal: {
          ondismiss: () => setPaying(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp: any) => {
        setError(resp?.error?.description || 'Payment failed. Please try again.');
        setPaying(false);
      });
      rzp.open();
    } catch (err: any) {
      setError(err?.message || 'Unable to start payment');
      setPaying(false);
    }
  };

  const handleSubmitUtr = async () => {
    if (!summary || submittingUtr) return;
    const cleanUtr = utrInput.trim();
    if (!screenshotDataUrl && cleanUtr.length < 6) {
      setError('Please upload your GPay/UPI screenshot or enter the 12-digit UTR reference number.');
      return;
    }
    setSubmittingUtr(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/whatsapp/orders/${summary.orderId}/upi-submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          utr: cleanUtr || undefined,
          screenshotDataUrl: screenshotDataUrl || undefined,
          amount: payableAmount,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data?.message || 'Failed to submit payment proof');
      }
      setUpiSubmittedMsg(
        `Payment proof (${data.utr}) submitted for ₹${Number(data.amount).toFixed(2)}. Our boutique team will verify and send your official receipt on WhatsApp shortly!`,
      );
      setUtrInput('');
      setScreenshotDataUrl(null);
      await loadSummary();
    } catch (err: any) {
      setError(err?.message || 'Failed to submit payment proof');
    } finally {
      setSubmittingUtr(false);
    }
  };

  const upiAvailable = Boolean(summary?.upiId && summary?.paymentModePreference !== 'RAZORPAY');
  const razorpayAvailable = Boolean(summary?.razorpayKeyId && summary?.paymentModePreference !== 'DIRECT_UPI');

  const upiDeepLink =
    summary?.upiId && payableAmount > 0
      ? `upi://pay?pa=${encodeURIComponent(summary.upiId)}&pn=${encodeURIComponent(
          summary.upiPayeeName || summary.boutiqueName || 'Boutique',
        )}&am=${payableAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(summary.orderNumber)}`
      : '';

  const qrImageUrl = upiDeepLink
    ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiDeepLink)}`
    : '';

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 bg-[#FBF6F0]">
      <div
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: 'url(/login_bg.png)' }}
      />
      <div className="fixed inset-0 z-0 bg-black/15" />

      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        onLoad={() => setScriptLoaded(true)}
      />

      <div className="w-full max-w-md relative z-10 bg-white border border-slate-200 rounded-[24px] shadow-2xl overflow-hidden">
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Secure Order Payment
            </p>
            <h1 className="text-base font-bold mt-0.5">
              {summary?.boutiqueName || 'The Inba Boutique'}
            </h1>
          </div>
          <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0" />
        </div>

        <div className="p-5 space-y-4">
          {loading ? (
            <div className="py-12 flex flex-col items-center gap-2 text-slate-500 text-sm">
              <Loader2 className="w-6 h-6 animate-spin text-[#5B43EE]" />
              <span>Loading order details...</span>
            </div>
          ) : error && !summary ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          ) : receipt ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-bold text-sm">Payment Successful!</h2>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    Your receipt has been sent to your WhatsApp.
                  </p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-sm">
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500">Order ID</span>
                  <span className="font-semibold text-slate-900">{receipt.orderNumber}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500">Amount Paid</span>
                  <span className="font-bold text-emerald-700">₹{receipt.amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500">Mode</span>
                  <span className="font-semibold text-slate-900">{receipt.paymentMode}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500">Receipt No</span>
                  <span className="font-mono text-xs text-slate-800">{receipt.billId}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500">Transaction ID</span>
                  <span className="font-mono text-xs text-slate-800">{receipt.transactionId}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500">Remaining Balance</span>
                  <span className="font-semibold text-slate-900">₹{receipt.balanceDue.toFixed(2)}</span>
                </div>
              </div>

              <a
                href={receipt.invoiceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold text-sm transition"
              >
                <FileText className="w-4 h-4" />
                Download Updated Invoice PDF
              </a>
            </div>
          ) : summary ? (
            <>
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {upiSubmittedMsg && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{upiSubmittedMsg}</span>
                </div>
              )}

              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-sm">
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500">Order ID</span>
                  <span className="font-bold text-slate-900">{summary.orderNumber}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500">Customer</span>
                  <span className="font-medium text-slate-900">{summary.customerName}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500">Total Amount</span>
                  <span className="font-semibold text-slate-900">₹{summary.totalAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500">Paid So Far</span>
                  <span className="font-semibold text-emerald-700">₹{summary.paidAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-500">Total Balance Due</span>
                  <span className="font-semibold text-slate-900">₹{summary.balanceDue.toFixed(2)}</span>
                </div>
                <div className="flex justify-between px-4 py-3 bg-slate-50">
                  <span className="font-bold text-slate-900">
                    {isAdvancePay ? 'Advance Payable Now' : 'Payable Now'}
                  </span>
                  <span className="font-extrabold text-base text-[#5B43EE]">
                    ₹{payableAmount.toFixed(2)}
                  </span>
                </div>
              </div>

              {summary.pendingUpiSubmissions && summary.pendingUpiSubmissions.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    Pending UPI Verification
                  </div>
                  {summary.pendingUpiSubmissions.map((p) => (
                    <div key={p.paymentId} className="text-[11px] text-amber-800">
                      ₹{p.amount.toFixed(2)} • UTR: <span className="font-mono font-semibold">{p.utr}</span>
                    </div>
                  ))}
                </div>
              )}

              {summary.balanceDue > 0 ? (
                <div className="space-y-3">
                  {upiAvailable && razorpayAvailable && (
                    <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setPayTab('UPI')}
                        className={`py-2 px-2 rounded-lg text-xs font-bold transition ${
                          payTab === 'UPI'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        Direct UPI
                      </button>
                      <button
                        type="button"
                        onClick={() => setPayTab('RAZORPAY')}
                        className={`py-2 px-2 rounded-lg text-xs font-bold transition ${
                          payTab === 'RAZORPAY'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        Razorpay
                      </button>
                    </div>
                  )}

                  {payTab === 'UPI' && upiAvailable ? (
                    <div className="border border-slate-200 rounded-xl p-4 space-y-3.5 bg-slate-50/50">
                      {!upiAttempted ? (
                        <>
                          <a
                            href={upiDeepLink}
                            onClick={() => {
                              if (typeof window !== 'undefined') {
                                window.sessionStorage.setItem(`sewvee_upi_attempted_${summary.orderId}`, '1');
                              }
                              setUpiAttempted(true);
                            }}
                            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition shadow-sm"
                          >
                            <Smartphone className="w-4 h-4" />
                            Pay ₹{summary.balanceDue.toFixed(2)} via GPay / PhonePe
                          </a>

                          <div className="flex flex-col items-center gap-2 bg-white border border-slate-200 rounded-xl p-3">
                            <span className="text-[11px] font-semibold text-slate-500">
                              Or scan with any UPI app
                            </span>
                            {qrImageUrl && (
                              <img
                                src={qrImageUrl}
                                alt="UPI QR Code"
                                className="w-40 h-40 rounded-lg border border-slate-100"
                              />
                            )}
                            <div className="flex items-center gap-2 text-xs text-slate-700">
                              <span className="font-mono font-semibold">{summary.upiId}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (summary.upiId && navigator.clipboard) {
                                    void navigator.clipboard.writeText(summary.upiId);
                                    setCopiedUpi(true);
                                    setTimeout(() => setCopiedUpi(false), 1800);
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold"
                              >
                                <Copy className="w-3 h-3" />
                                {copiedUpi ? 'Copied' : 'Copy'}
                              </button>
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="space-y-3">
                          <div className="p-3 rounded-xl bg-[#F5F3FF] border border-[#5B43EE]/25 text-xs text-slate-800 space-y-1">
                            <div className="font-bold text-[#5B43EE]">
                              If paid, please share your screenshot
                            </div>
                            <p className="text-[11px] text-slate-600">
                              Upload your GPay / PhonePe payment screenshot below so we can confirm your order and send your receipt.
                            </p>
                          </div>

                          <label className="flex items-center justify-center gap-2 w-full py-3 px-3 rounded-xl border-2 border-dashed border-[#5B43EE]/40 bg-white hover:bg-[#F5F3FF] text-[#5B43EE] text-xs font-bold cursor-pointer transition">
                            <Camera className="w-4 h-4" />
                            {screenshotDataUrl ? 'Change Payment Screenshot' : 'Share / Upload Payment Screenshot'}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                const reader = new FileReader();
                                reader.onload = () => {
                                  if (typeof reader.result === 'string') {
                                    setScreenshotDataUrl(reader.result);
                                  }
                                };
                                reader.readAsDataURL(f);
                              }}
                            />
                          </label>

                          {screenshotDataUrl && (
                            <div className="relative w-24 h-24 rounded-xl overflow-hidden border border-slate-200">
                              <img src={screenshotDataUrl} alt="Payment Screenshot" className="w-full h-full object-cover" />
                            </div>
                          )}

                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={utrInput}
                              onChange={(e) => setUtrInput(e.target.value)}
                              placeholder="Optional: 12-digit UTR / Ref No."
                              className="flex-1 border border-slate-200 bg-white rounded-xl px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#5B43EE]"
                            />
                            <button
                              type="button"
                              onClick={handleSubmitUtr}
                              disabled={submittingUtr || (!screenshotDataUrl && utrInput.trim().length < 6)}
                              className="px-4 py-2 rounded-xl bg-[#5B43EE] hover:bg-[#4A34D4] disabled:bg-slate-300 text-white text-xs font-bold transition shrink-0"
                            >
                              {submittingUtr ? 'Sending...' : 'Submit'}
                            </button>
                          </div>

                          {summary.boutiqueWhatsAppPhone && (
                            <a
                              href={`https://wa.me/${summary.boutiqueWhatsAppPhone}?text=${encodeURIComponent(
                                `Hi! I just paid ₹${summary.balanceDue.toFixed(2)} for Order ${summary.orderNumber} via UPI. Sharing my payment screenshot here:`,
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full py-2.5 px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center gap-2 transition"
                            >
                              <MessageCircle className="w-4 h-4 text-emerald-600" />
                              Share Screenshot in WhatsApp Chat
                            </a>
                          )}

                          <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                            <span className="text-[11px] text-slate-500">Payment didn&apos;t go through?</span>
                            <a
                              href={upiDeepLink}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                            >
                              <Smartphone className="w-3.5 h-3.5" />
                              Retry Pay Now
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePayNow}
                      disabled={paying || !scriptLoaded}
                      className="w-full py-3 px-4 rounded-xl bg-[#5B43EE] hover:bg-[#4A34D4] disabled:bg-slate-300 text-white font-bold text-sm flex items-center justify-center gap-2 transition shadow-sm cursor-pointer"
                    >
                      {paying ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Processing Payment...
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-4 h-4" />
                          Pay ₹{payableAmount.toFixed(2)} Now
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={markingTestPaid}
                    onClick={async () => {
                      if (!summary || markingTestPaid) return;
                      setMarkingTestPaid(true);
                      setError(null);
                      try {
                        const res = await fetch(`${API_BASE}/api/whatsapp/simulator/mark-payment-paid`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            orderId: summary.orderId,
                            amount: payableAmount,
                            method: 'UPI',
                          }),
                        });
                        const data = await res.json();
                        if (!res.ok || !data.success) {
                          throw new Error(data?.error || 'Failed to mark payment paid');
                        }
                        setReceipt({
                          billId: `TEST-${summary.orderNumber}`,
                          amount: Number(data.paidAmount || payableAmount),
                          paymentMode: 'UPI',
                          transactionId: `TXN-${Date.now()}`,
                          balanceDue: Number(data.balanceAmount ?? 0),
                          orderNumber: summary.orderNumber,
                          invoiceUrl: summary.invoiceUrl,
                        });
                        await loadSummary();
                      } catch (err: any) {
                        setError(err?.message || 'Unable to confirm payment');
                      } finally {
                        setMarkingTestPaid(false);
                      }
                    }}
                    className="w-full py-2.5 px-4 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-emerald-800 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {markingTestPaid
                      ? 'Confirming Payment...'
                      : `Payment Done ✓ (Record ₹${payableAmount.toFixed(0)} & Send Invoice)`}
                  </button>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  This order is paid in full!
                </div>
              )}

              <a
                href={summary.invoiceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition"
              >
                <FileText className="w-4 h-4 text-slate-400" />
                View / Download Invoice PDF
              </a>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
