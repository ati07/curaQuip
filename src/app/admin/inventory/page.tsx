'use client';

import React, { useState } from 'react';
import {
  Wrench,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  Plus,
  Search,
} from 'lucide-react';

interface SanitizationRecord {
  id: string;
  equipmentId: string;
  equipmentName: string;
  sanitizedBy: string;
  date: string;
  chemicalAgent: string;
  status: 'Passed' | 'Pending Testing';
  nextDueDate: string;
}

export default function AdminInventoryPage() {
  const [sanitizationLogs, setSanitizationLogs] = useState<SanitizationRecord[]>([
    {
      id: 'san-1',
      equipmentId: 'OXY-5L-01',
      equipmentName: 'Philips Respironics EverFlo 5L',
      sanitizedBy: 'Rajesh K. (Biomedical Eng.)',
      date: '2026-03-01',
      chemicalAgent: 'Virkon-S Hospital Disinfectant',
      status: 'Passed',
      nextDueDate: '2026-04-01',
    },
    {
      id: 'san-2',
      equipmentId: 'BED-EL-04',
      equipmentName: 'Paramount 3-Function Motorized Hospital Bed',
      sanitizedBy: 'Anil Kumar (Lead Technician)',
      date: '2026-03-02',
      chemicalAgent: 'Quaternary Ammonium 4th Gen',
      status: 'Passed',
      nextDueDate: '2026-04-02',
    },
    {
      id: 'san-3',
      equipmentId: 'VENT-HAM-02',
      equipmentName: 'Hamilton-C1 Portable Transport Ventilator',
      sanitizedBy: 'Dr. Ramesh (Quality Assurance)',
      date: '2026-03-03',
      chemicalAgent: 'Hydrogen Peroxide Vapor + UV-C',
      status: 'Passed',
      nextDueDate: '2026-04-03',
    },
    {
      id: 'san-4',
      equipmentId: 'BIPAP-AIR-03',
      equipmentName: 'ResMed AirCurve 10 VAuto BiPAP',
      sanitizedBy: 'Rajesh K. (Biomedical Eng.)',
      date: '2026-03-04',
      chemicalAgent: 'Virkon-S Virucide Wash',
      status: 'Passed',
      nextDueDate: '2026-04-04',
    },
  ]);

  const [newEqName, setNewEqName] = useState('');
  const [newEqId, setNewEqId] = useState('');
  const [newAgent, setNewAgent] = useState('Virkon-S Hospital Disinfectant');

  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEqName || !newEqId) return;

    const newRec: SanitizationRecord = {
      id: `san-${Date.now()}`,
      equipmentId: newEqId,
      equipmentName: newEqName,
      sanitizedBy: 'Staff Biomedical Tech',
      date: new Date().toISOString().split('T')[0],
      chemicalAgent: newAgent,
      status: 'Passed',
      nextDueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    };

    setSanitizationLogs([newRec, ...sanitizationLogs]);
    setNewEqName('');
    setNewEqId('');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
          <Wrench className="w-6 h-6 text-teal-400" />
          Fleet Sterilization &amp; Equipment Maintenance
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          7-Stage virucidal disinfection compliance log, biomedical calibration logs, and telemetry.
        </p>
      </div>

      {/* Fleet Status Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Total Fleet Units
          </div>
          <div className="text-2xl font-black text-white">48 Units</div>
          <div className="text-[11px] text-slate-500">Across 8 critical care categories</div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Active in Patient Homes
          </div>
          <div className="text-2xl font-black text-teal-400">32 Units</div>
          <div className="text-[11px] text-teal-400 font-semibold">66.7% Lease Utilization</div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Disinfected &amp; Ready
          </div>
          <div className="text-2xl font-black text-emerald-400">14 Units</div>
          <div className="text-[11px] text-emerald-400">Available for express 2-hr delivery</div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            In Calibration / Maintenance
          </div>
          <div className="text-2xl font-black text-amber-400">2 Units</div>
          <div className="text-[11px] text-amber-400">Turbine replacement testing</div>
        </div>
      </div>

      {/* Sanitization Protocol Log */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-teal-400" />
              ISO 13485 Equipment Sterilization &amp; Calibration Registry
            </h2>
            <p className="text-[11px] text-slate-400">
              Mandatory verification before any unit is sealed and tagged for dispatch.
            </p>
          </div>
        </div>

        {/* Add Sanitization Record Form */}
        <form
          onSubmit={handleAddLog}
          className="p-4 rounded-2xl bg-slate-900 border border-slate-800 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end"
        >
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Equipment Unit ID</label>
            <input
              type="text"
              placeholder="e.g. OXY-5L-09"
              value={newEqId}
              onChange={(e) => setNewEqId(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Equipment Model Name</label>
            <input
              type="text"
              placeholder="e.g. DeVilbiss 5L Oxygen Unit"
              value={newEqName}
              onChange={(e) => setNewEqName(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Disinfection Agent</label>
            <select
              value={newAgent}
              onChange={(e) => setNewAgent(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
            >
              <option value="Virkon-S Hospital Disinfectant">Virkon-S Virucide</option>
              <option value="Hydrogen Peroxide Vapor + UV-C">Vaporized Hydrogen Peroxide</option>
              <option value="Quaternary Ammonium 4th Gen">Quaternary Ammonium</option>
            </select>
          </div>
          <div>
            <button
              type="submit"
              className="w-full py-2 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-colors flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" /> Log Sterilization
            </button>
          </div>
        </form>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="pb-3">Unit Tag</th>
                <th className="pb-3">Equipment Model</th>
                <th className="pb-3">Certified By</th>
                <th className="pb-3">Agent Used</th>
                <th className="pb-3">Date Completed</th>
                <th className="pb-3">Next Due</th>
                <th className="pb-3">Bio-Safety Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {sanitizationLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-900/50">
                  <td className="py-3 font-mono font-bold text-teal-400">{log.equipmentId}</td>
                  <td className="py-3 font-bold text-white">{log.equipmentName}</td>
                  <td className="py-3 text-slate-300">{log.sanitizedBy}</td>
                  <td className="py-3 text-slate-400">{log.chemicalAgent}</td>
                  <td className="py-3 text-slate-300">{log.date}</td>
                  <td className="py-3 text-slate-400">{log.nextDueDate}</td>
                  <td className="py-3">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      <CheckCircle2 className="w-3 h-3" /> {log.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
