'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export function BuyFaqList({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  return (
    <div className="space-y-3 max-w-3xl">
      {faqs.map((faq, idx) => (
        <div key={idx} className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden">
          <button
            type="button"
            onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
            className="w-full flex items-center justify-between gap-4 p-5 text-left"
          >
            <span className="text-sm font-bold text-slate-900">{faq.q}</span>
            <ChevronDown
              className={`w-4 h-4 text-teal-600 shrink-0 transition-transform ${openIdx === idx ? 'rotate-180' : ''}`}
            />
          </button>
          {openIdx === idx && (
            <div className="px-5 pb-5 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-4">
              {faq.a}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
