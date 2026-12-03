'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Script from 'next/script';
import { CheckCircle2, CreditCard, FileText, Loader2, ShieldCheck, AlertCircle } from 'lucide-react';

interface PaySummary {
  orderId: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  boutiqueName: string;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  deliveryDate: string | null;
  invoiceUrl: string;
  razorpayKeyId: string;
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
    } catch (err: any) {
      setError(err?.message || 'Unable to load order payment details');
    } finally {
      setLoading(false);
    }
  }, [API_BASE, orderId]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const handlePayNow = async () => {
    if (!summary || summary.balanceDue <= 0 || paying) return;
    setPaying(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/whatsapp/orders/${summary.orderId}/razorpay-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: summary.balanceDue }),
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

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        onLoad={() => setScriptLoaded(true)}
      />

      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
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
                <div className="flex justify-between px-4 py-3 bg-slate-50">
                  <span className="font-bold text-slate-900">Balance Due</span>
                  <span className="font-extrabold text-base text-[#5B43EE]">
                    ₹{summary.balanceDue.toFixed(2)}
                  </span>
                </div>
              </div>

              {summary.balanceDue > 0 ? (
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
                      Pay ₹{summary.balanceDue.toFixed(2)} Now
                    </>
                  )}
                </button>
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
