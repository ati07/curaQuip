'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { RentalRecord } from '@/types';
import { RentalService } from '@/services';
import { COMPANY } from '@/lib/company';
import Image from 'next/image';
import { Printer, ArrowLeft, FileText } from 'lucide-react';

interface ReceiptPageProps {
  params: Promise<{ rentalId: string }>;
}

const fmt = (n: number) =>
  `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const DURATION_LABEL: Record<string, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  threeMonths: '3 Months',
  sixMonths: '6 Months',
  yearly: 'Yearly',
};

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

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function AdminRentalReceiptPage({ params }: ReceiptPageProps) {
  const { rentalId } = use(params);
  const [rental, setRental] = useState<RentalRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    RentalService.getById(rentalId).then((r) => { setRental(r); setLoading(false); });
  }, [rentalId]);

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-100 py-10 px-4">
        <div className="max-w-3xl mx-auto h-96 rounded-xl bg-slate-200 animate-pulse" />
      </main>
    );
  }

  if (!rental) {
    return (
      <main className="min-h-screen bg-slate-100 flex flex-col items-center justify-center px-4 text-center">
        <FileText className="w-12 h-12 text-slate-300 mb-3" />
        <h1 className="text-lg font-bold text-slate-900 mb-1">Receipt not available</h1>
        <p className="text-xs text-slate-500 mb-6">Rental not found.</p>
        <Link href="/admin/rentals" className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold">
          Back to Rentals
        </Link>
      </main>
    );
  }

  const grandTotal = rental.totalAmount + rental.securityDeposit;
  const taxableValue = Math.round((rental.totalAmount / 1.05) * 100) / 100;
  const cgst = Math.round((taxableValue * 0.025) * 100) / 100;
  const sgst = Math.round((taxableValue * 0.025) * 100) / 100;
  const isPaid = rental.rentalPaymentStatus === 'Paid';
  const receiptNo = rental.rentalId;
  const receiptDate = fmtDate(rental.startDate);

  return (
    <main className="min-h-screen bg-slate-100 py-6 px-4 print:bg-white print:p-0">
      <div className="max-w-3xl mx-auto mb-4 flex items-center justify-between print:hidden">
        <Link href="/admin/rentals" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900">
          <ArrowLeft className="w-4 h-4" /> Back to Rentals
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 py-2 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors shadow-sm"
        >
          <Printer className="w-4 h-4" /> Print / Save as PDF
        </button>
      </div>

      <div className="max-w-3xl mx-auto bg-white rounded-xl border border-slate-200 shadow-sm p-8 sm:p-10 print:shadow-none print:border-0 print:rounded-none print:max-w-none">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h1 className="text-xl font-black text-slate-900">{COMPANY.legalName}</h1>
            <p className="text-[11px] text-slate-500 leading-relaxed mt-1 max-w-xs">
              {COMPANY.addressLine1}, {COMPANY.addressLine2}
              <br />{COMPANY.city}, {COMPANY.state} {COMPANY.postalCode}, {COMPANY.country}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">{COMPANY.phone} • {COMPANY.email}</p>
            {COMPANY.cin && <p className="text-[11px] text-slate-500 mt-1">CIN: {COMPANY.cin}</p>}
            <p className="text-[11px] text-slate-500 mt-1">GST No: {COMPANY.gstIn}</p>
          </div>
          <div className="sm:text-right shrink-0">
            <Image
              src="/logo.png"
              alt="Zimedcare"
              width={160}
              height={44}
              className="h-10 w-auto mb-2 sm:ml-auto"
            />
            <div className="text-lg font-black tracking-tight text-teal-700 uppercase">Rental Receipt</div>
            <div className="text-xs text-slate-600 mt-2 space-y-0.5">
              <div><span className="text-slate-400">Receipt No:</span> <strong className="text-slate-900">{receiptNo}</strong></div>
              <div><span className="text-slate-400">Start Date:</span> <strong className="text-slate-900">{receiptDate}</strong></div>
              <div><span className="text-slate-400">End Date:</span> <strong className="text-slate-900">{fmtDate(rental.endDate)}</strong></div>
            </div>
            <span className={`inline-block mt-2 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              isPaid ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}>
              {isPaid ? 'PAID' : `PAYMENT ${(rental.rentalPaymentStatus ?? 'PENDING').toUpperCase()}`}
            </span>
          </div>
        </div>

        {/* Bill To */}
        <div className="py-6 border-b border-slate-200">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Bill To</div>
          <div className="text-sm font-bold text-slate-900">{rental.customerName}</div>
          <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
            {rental.deliveryAddress}
            <br />Phone: {rental.customerPhone}
            {rental.customerEmail && <><br />Email: {rental.customerEmail}</>}
            {rental.patientPhone && rental.patientPhone !== rental.customerPhone && (
              <><br />Patient Phone: {rental.patientPhone}</>
            )}
          </p>
        </div>

        {/* Line items */}
        <table className="w-full text-xs mt-6">
          <thead>
            <tr className="text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <th className="py-2 pr-2">#</th>
              <th className="py-2 pr-2">Description</th>
              <th className="py-2 px-2 text-center">Duration</th>
              <th className="py-2 px-2 text-right">Rate</th>
              <th className="py-2 pl-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr className="align-top">
              <td className="py-3 pr-2 text-slate-400">1</td>
              <td className="py-3 pr-2">
                <div className="font-semibold text-slate-900">{rental.productName}</div>
                <div className="text-[10px] text-slate-500">
                  Rental · {DURATION_LABEL[rental.duration] ?? rental.duration} · {fmtDate(rental.startDate)} to {fmtDate(rental.endDate)}
                </div>
              </td>
              <td className="py-3 px-2 text-center text-slate-700">{DURATION_LABEL[rental.duration] ?? rental.duration}</td>
              <td className="py-3 px-2 text-right text-slate-700">{fmt(rental.monthlyAmount)}</td>
              <td className="py-3 pl-2 text-right font-semibold text-slate-900">{fmt(rental.totalAmount)}</td>
            </tr>
            {rental.securityDeposit > 0 && (
              <tr className="align-top">
                <td className="py-3 pr-2 text-slate-400">2</td>
                <td className="py-3 pr-2">
                  <div className="font-semibold text-slate-900">Security Deposit</div>
                  <div className="text-[10px] text-slate-500">Refundable on return of equipment</div>
                </td>
                <td className="py-3 px-2 text-center text-slate-700">—</td>
                <td className="py-3 px-2 text-right text-slate-700">—</td>
                <td className="py-3 pl-2 text-right font-semibold text-slate-900">{fmt(rental.securityDeposit)}</td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Totals */}
        <div className="flex justify-end mt-6">
          <div className="w-full sm:w-72 text-xs space-y-1.5">
            <div className="flex justify-between text-slate-600">
              <span>Rental Amount</span>
              <span className="text-slate-900 font-medium">{fmt(rental.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-600 pt-2 mt-1 border-t border-slate-200">
              <span>Taxable Value</span>
              <span className="text-slate-900 font-medium">{fmt(taxableValue)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>CGST @ 2.5%</span>
              <span className="text-slate-900 font-medium">{fmt(cgst)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>SGST @ 2.5%</span>
              <span className="text-slate-900 font-medium">{fmt(sgst)}</span>
            </div>
            {rental.securityDeposit > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Security Deposit</span>
                <span className="text-slate-900 font-medium">{fmt(rental.securityDeposit)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 mt-1 border-t border-slate-200 text-sm font-black text-slate-900">
              <span>Grand Total</span>
              <span>{fmt(grandTotal)}</span>
            </div>
          </div>
        </div>

        {/* Amount in words */}
        <div className="mt-6 pt-4 border-t border-slate-200 text-[11px] text-slate-600">
          <span className="font-semibold text-slate-700">Amount in words:</span> {rupeesToWords(grandTotal)}
        </div>
        {(rental.paymentMethod || rental.rentalPaymentStatus) && (
          <div className="mt-2 text-[11px] text-slate-600">
            <span className="font-semibold text-slate-700">Payment:</span>{' '}
            {rental.paymentMethod ?? '—'} · {rental.rentalPaymentStatus ?? 'Pending'}
          </div>
        )}
        {rental.notes && (
          <div className="mt-2 text-[11px] text-slate-600">
            <span className="font-semibold text-slate-700">Notes:</span> {rental.notes}
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 pt-5 border-t border-slate-200 flex flex-col sm:flex-row justify-between gap-4">
          <p className="text-[10px] text-slate-400 leading-relaxed max-w-xs">
            This is a computer-generated receipt. For billing queries, contact {COMPANY.email} or {COMPANY.phone}.
          </p>
          <div className="sm:text-right">
            <div className="text-[11px] text-slate-500">For {COMPANY.legalName}</div>
            <img src="/Signature.jpeg" alt="Authorised Signatory" className="h-12 w-auto mt-1 ml-auto print:h-14 invert" />
            <div className="text-[11px] font-semibold text-slate-700 border-t border-slate-300 pt-1 inline-block">
              Authorised Signatory
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
