'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { Order } from '@/types';
import { OrderService } from '@/services';
import { COMPANY } from '@/lib/company';
import { Printer, ArrowLeft, FileText } from 'lucide-react';

interface InvoicePageProps {
  params: Promise<{ orderId: string }>;
}

const fmt = (n: number) =>
  `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Indian-system (lakh/crore) integer-to-words for the amount-in-words line. */
function rupeesToWords(amount: number): string {
  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (n: number): string => {
    if (n < 20) return ones[n];
    return `${tens[Math.floor(n / 10)]}${n % 10 ? ' ' + ones[n % 10] : ''}`;
  };
  const threeDigits = (n: number): string => {
    const h = Math.floor(n / 100);
    const rest = n % 100;
    return `${h ? ones[h] + ' Hundred' + (rest ? ' ' : '') : ''}${rest ? twoDigits(rest) : ''}`;
  };

  const toWords = (n: number): string => {
    if (n === 0) return 'Zero';
    const crore = Math.floor(n / 10000000);
    const lakh = Math.floor((n % 10000000) / 100000);
    const thousand = Math.floor((n % 100000) / 1000);
    const rest = n % 1000;
    let out = '';
    if (crore) out += `${toWords(crore)} Crore `;
    if (lakh) out += `${twoDigits(lakh)} Lakh `;
    if (thousand) out += `${twoDigits(thousand)} Thousand `;
    if (rest) out += threeDigits(rest);
    return out.trim();
  };

  let words = `${toWords(rupees)} Rupees`;
  if (paise > 0) words += ` and ${twoDigits(paise)} Paise`;
  return `${words} Only`;
}

export default function InvoicePage({ params }: InvoicePageProps) {
  const { orderId } = use(params);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const o = await OrderService.getById(orderId);
      setOrder(o);
      setLoading(false);
    }
    load();
  }, [orderId]);

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-100 py-10 px-4">
        <div className="max-w-3xl mx-auto h-96 rounded-xl bg-slate-200 animate-pulse" />
      </main>
    );
  }

  if (!order) {
    return (
      <main className="min-h-screen bg-slate-100 flex flex-col items-center justify-center px-4 text-center">
        <FileText className="w-12 h-12 text-slate-300 mb-3" />
        <h1 className="text-lg font-bold text-slate-900 mb-1">Invoice not available</h1>
        <p className="text-xs text-slate-500 mb-6">
          We couldn&apos;t find this order under your account.
        </p>
        <Link href="/account/orders" className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold">
          Back to Orders
        </Link>
      </main>
    );
  }

  const bill = order.billingAddress ?? order.shippingAddress;
  const ship = order.shippingAddress;
  const grandTotal = order.totalAmount ?? order.total;
  const taxableValue = order.subtotal - order.discount;
  const intraState = bill.state?.trim().toLowerCase() === COMPANY.state.toLowerCase();
  const isPaid = order.paymentStatus === 'Paid';
  const invoiceNo = `INV-${order.orderNumber}`;
  const invoiceDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <main className="min-h-screen bg-slate-100 py-6 px-4 print:bg-white print:p-0">
      {/* Toolbar — hidden when printing */}
      <div className="max-w-3xl mx-auto mb-4 flex items-center justify-between print:hidden">
        <Link
          href="/account/orders"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Orders
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 py-2 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors shadow-sm"
        >
          <Printer className="w-4 h-4" /> Print / Save as PDF
        </button>
      </div>

      {/* Invoice document */}
      <div className="max-w-3xl mx-auto bg-white rounded-xl border border-slate-200 shadow-sm p-8 sm:p-10 print:shadow-none print:border-0 print:rounded-none print:max-w-none">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h1 className="text-xl font-black text-slate-900">{COMPANY.legalName}</h1>
            <p className="text-[11px] text-slate-500 leading-relaxed mt-1 max-w-xs">
              {COMPANY.addressLine1}, {COMPANY.addressLine2}
              <br />
              {COMPANY.city}, {COMPANY.state} {COMPANY.postalCode}, {COMPANY.country}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {COMPANY.phone} • {COMPANY.email}
            </p>
            <p className="text-[11px] text-slate-700 mt-1 font-semibold">GSTIN: {COMPANY.gstin}</p>
            {COMPANY.cin && <p className="text-[11px] text-slate-500">CIN: {COMPANY.cin}</p>}
          </div>
          <div className="sm:text-right shrink-0">
            <div className="text-lg font-black tracking-tight text-teal-700 uppercase">Tax Invoice</div>
            <div className="text-xs text-slate-600 mt-2 space-y-0.5">
              <div>
                <span className="text-slate-400">Invoice No:</span>{' '}
                <strong className="text-slate-900">{invoiceNo}</strong>
              </div>
              <div>
                <span className="text-slate-400">Invoice Date:</span>{' '}
                <strong className="text-slate-900">{invoiceDate}</strong>
              </div>
              <div>
                <span className="text-slate-400">Order Ref:</span>{' '}
                <strong className="text-slate-900">{order.orderNumber}</strong>
              </div>
            </div>
            <span
              className={`inline-block mt-2 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                isPaid
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {isPaid ? 'PAID' : `PAYMENT ${order.paymentStatus.toUpperCase()}`}
            </span>
          </div>
        </div>

        {/* Bill-to / Ship-to */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-slate-200">
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Bill To</div>
            <div className="text-sm font-bold text-slate-900">{bill.fullName || order.customerName}</div>
            <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
              {bill.addressLine1}
              {bill.addressLine2 && <>, {bill.addressLine2}</>}
              <br />
              {bill.landmark && `${bill.landmark}, `}
              {bill.city}, {bill.state} - {bill.postalCode}
              <br />
              Phone: {bill.phone || order.customerPhone}
              {order.customerEmail && (
                <>
                  <br />
                  Email: {order.customerEmail}
                </>
              )}
            </p>
          </div>
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Ship To</div>
            <div className="text-sm font-bold text-slate-900">{ship.fullName || order.customerName}</div>
            <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
              {ship.addressLine1}
              {ship.addressLine2 && <>, {ship.addressLine2}</>}
              <br />
              {ship.landmark && `${ship.landmark}, `}
              {ship.city}, {ship.state} - {ship.postalCode}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Place of Supply: <strong className="text-slate-700">{bill.state}</strong>
            </p>
          </div>
        </div>

        {/* Line items */}
        <table className="w-full text-xs mt-6">
          <thead>
            <tr className="text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <th className="py-2 pr-2">#</th>
              <th className="py-2 pr-2">Description</th>
              <th className="py-2 px-2">HSN/SAC</th>
              <th className="py-2 px-2 text-center">Qty</th>
              <th className="py-2 px-2 text-right">Rate</th>
              <th className="py-2 pl-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {order.items.map((item, i) => (
              <tr key={i} className="align-top">
                <td className="py-3 pr-2 text-slate-400">{i + 1}</td>
                <td className="py-3 pr-2">
                  <div className="font-semibold text-slate-900">{item.productName}</div>
                  <div className="text-[10px] text-slate-500">
                    {item.orderType === 'rent'
                      ? `Rental${item.rentalDuration ? ` — ${item.rentalDuration}` : ''}`
                      : 'Purchase'}
                  </div>
                </td>
                <td className="py-3 px-2 text-slate-600">{COMPANY.defaultHsn}</td>
                <td className="py-3 px-2 text-center text-slate-700">{item.quantity}</td>
                <td className="py-3 px-2 text-right text-slate-700">{fmt(item.unitPrice)}</td>
                <td className="py-3 pl-2 text-right font-semibold text-slate-900">{fmt(item.totalPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="flex justify-end mt-6">
          <div className="w-full sm:w-72 text-xs space-y-1.5">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="text-slate-900 font-medium">{fmt(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="font-medium">− {fmt(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Taxable Value</span>
              <span className="text-slate-900 font-medium">{fmt(taxableValue)}</span>
            </div>
            {intraState ? (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>CGST @ 6%</span>
                  <span className="text-slate-900 font-medium">{fmt(order.tax / 2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>SGST @ 6%</span>
                  <span className="text-slate-900 font-medium">{fmt(order.tax / 2)}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-slate-600">
                <span>IGST @ 12%</span>
                <span className="text-slate-900 font-medium">{fmt(order.tax)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Delivery &amp; Assembly</span>
              <span className="text-slate-900 font-medium">
                {order.deliveryFee === 0 ? 'FREE' : fmt(order.deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between pt-2 mt-1 border-t border-slate-200 text-sm font-black text-slate-900">
              <span>Grand Total</span>
              <span>{fmt(grandTotal)}</span>
            </div>
          </div>
        </div>

        {/* Amount in words */}
        <div className="mt-6 pt-4 border-t border-slate-200 text-[11px] text-slate-600">
          <span className="font-semibold text-slate-700">Amount in words:</span>{' '}
          {rupeesToWords(grandTotal)}
        </div>

        <div className="mt-2 text-[11px] text-slate-600">
          <span className="font-semibold text-slate-700">Payment Method:</span> {order.paymentMethod} ·{' '}
          {order.paymentStatus}
        </div>

        {/* Footer note */}
        <div className="mt-8 pt-5 border-t border-slate-200 flex flex-col sm:flex-row justify-between gap-4">
          <p className="text-[10px] text-slate-400 leading-relaxed max-w-xs">
            This is a computer-generated invoice and does not require a physical signature. For billing
            queries, contact {COMPANY.email} or {COMPANY.phone}.
          </p>
          <div className="sm:text-right">
            <div className="text-[11px] text-slate-500">For {COMPANY.legalName}</div>
            <div className="mt-8 text-[11px] font-semibold text-slate-700 border-t border-slate-300 pt-1 inline-block">
              Authorised Signatory
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
