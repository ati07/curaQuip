'use client';

import React from 'react';

export interface BarDatum {
  label: string;
  value: number;
}

/**
 * Lightweight dependency-free vertical bar chart (SVG-less, pure CSS).
 */
export function BarChart({ data, formatValue }: { data: BarDatum[]; formatValue?: (v: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex items-end justify-between gap-2 h-48">
      {data.map((d, i) => {
        const heightPct = Math.round((d.value / max) * 100);
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-2 min-w-0">
            <div className="w-full flex-1 flex items-end">
              <div
                className="w-full rounded-t-lg bg-gradient-to-t from-teal-600 to-teal-400 relative group transition-all"
                style={{ height: `${Math.max(4, heightPct)}%` }}
              >
                <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-300 opacity-0 group-hover:opacity-100 whitespace-nowrap transition-opacity">
                  {formatValue ? formatValue(d.value) : d.value}
                </span>
              </div>
            </div>
            <span className="text-[10px] text-slate-500 font-semibold truncate w-full text-center">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

/**
 * Dependency-free SVG donut chart with legend.
 */
export function DonutChart({
  segments,
  centerLabel,
  centerValue,
}: {
  segments: DonutSegment[];
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex items-center gap-6">
      <div className="relative w-32 h-32 shrink-0">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="rgb(30 41 59)" strokeWidth="12" />
          {segments.map((seg, i) => {
            const fraction = seg.value / total;
            const dash = fraction * circumference;
            const circle = (
              <circle
                key={i}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="12"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
              />
            );
            offset += dash;
            return circle;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {centerValue && <span className="text-lg font-black text-white leading-none">{centerValue}</span>}
          {centerLabel && <span className="text-[9px] text-slate-500 font-semibold uppercase">{centerLabel}</span>}
        </div>
      </div>
      <div className="space-y-2 min-w-0">
        {segments.map((seg, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: seg.color }} />
            <span className="text-slate-400 truncate">{seg.label}</span>
            <span className="text-white font-bold ml-auto">
              {Math.round((seg.value / total) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
