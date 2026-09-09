'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, X, Save, ShieldCheck, UserCog } from 'lucide-react';
import { useToast } from '@/context/ToastContext';

type Role = 'ADMIN' | 'STAFF';

interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string;
  isActive: boolean;
}

const STORAGE_KEY = 'curaquip_staff_users';

const SEED: StaffUser[] = [
  { id: 'usr-1', name: 'Administrator', email: 'admin@curaquip.com', role: 'ADMIN', department: 'Management', isActive: true },
  { id: 'usr-2', name: 'Ravi Kumar', email: 'ravi.logistics@curaquip.com', role: 'STAFF', department: 'Logistics & Delivery', isActive: true },
  { id: 'usr-3', name: 'Priya Nair', email: 'priya.support@curaquip.com', role: 'STAFF', department: 'Customer Support', isActive: true },
];

const ROLE_STYLES: Record<Role, string> = {
  ADMIN: 'bg-teal-500/15 text-teal-400 border border-teal-500/30',
  STAFF: 'bg-sky-500/10 text-sky-400 border border-sky-500/20',
};

const inputCls =
  'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden text-xs';
const labelCls = 'block text-slate-300 font-semibold mb-1 text-xs';

type FormState = Omit<StaffUser, 'id'>;

const empty = (): FormState => ({ name: '', email: '', role: 'STAFF', department: '', isActive: true });

function load(): StaffUser[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return SEED;
}

function persist(users: StaffUser[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  } catch {
    /* ignore */
  }
}

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(empty());

  useEffect(() => {
    setUsers(load());
  }, []);

  const commit = (next: StaffUser[]) => {
    setUsers(next);
    persist(next);
  };

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const openAdd = () => {
    setEditingId(null);
    setForm(empty());
    setModalOpen(true);
  };

  const openEdit = (u: StaffUser) => {
    setEditingId(u.id);
    const { id, ...rest } = u;
    void id;
    setForm(rest);
    setModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (!confirm('Remove this staff member?')) return;
    commit(users.filter((u) => u.id !== id));
    showToast('Staff member removed', 'success');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      showToast('Name and email are required', 'error');
      return;
    }
    if (editingId) {
      commit(users.map((u) => (u.id === editingId ? { ...u, ...form } : u)));
      showToast('Staff member updated', 'success');
    } else {
      commit([...users, { ...form, id: `usr-${Date.now()}` }]);
      showToast('Staff member added', 'success');
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Staff & Roles ({users.length})</h1>
          <p className="text-xs text-slate-400 mt-1">Manage console access. Customers self-register on the storefront.</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Staff
        </button>
      </div>

      {/* Role legend */}
      <div className="flex flex-wrap gap-3 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-400" /> <b className="text-teal-400">ADMIN</b> — full access
        </span>
        <span className="inline-flex items-center gap-1.5">
          <UserCog className="w-3.5 h-3.5 text-sky-400" /> <b className="text-sky-400">STAFF</b> — operations only
        </span>
      </div>

      <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider text-[10px]">
              <th className="p-4">Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Department</th>
              <th className="p-4">Role</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-900">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-900/50">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-800 text-teal-400 font-black text-xs flex items-center justify-center">
                      {u.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <span className="font-bold text-white">{u.name}</span>
                  </div>
                </td>
                <td className="p-4 text-slate-400">{u.email}</td>
                <td className="p-4 text-slate-400">{u.department || '—'}</td>
                <td className="p-4">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${ROLE_STYLES[u.role]}`}>
                    {u.role}
                  </span>
                </td>
                <td className="p-4">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                      u.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-700/40 text-slate-400'
                    }`}
                  >
                    {u.isActive ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => openEdit(u)} className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-400" title="Edit">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDelete(u.id)} className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-rose-400" title="Remove">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full my-8 text-white">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
              <h2 className="text-lg font-black">{editingId ? 'Edit Staff Member' : 'Add Staff Member'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className={labelCls}>Full Name *</label>
                <input className={inputCls} value={form.name} onChange={(e) => set('name', e.target.value)} required />
              </div>
              <div>
                <label className={labelCls}>Email *</label>
                <input type="email" className={inputCls} value={form.email} onChange={(e) => set('email', e.target.value)} required />
              </div>
              <div>
                <label className={labelCls}>Department</label>
                <input className={inputCls} value={form.department} onChange={(e) => set('department', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Role</label>
                <select className={inputCls} value={form.role} onChange={(e) => set('role', e.target.value as Role)}>
                  <option value="STAFF">Staff — operations only</option>
                  <option value="ADMIN">Admin — full access</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input type="checkbox" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} className="accent-teal-500 w-4 h-4" />
                Active (can sign in)
              </label>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button type="button" onClick={() => setModalOpen(false)} className="px-5 py-2.5 rounded-xl border border-slate-700 text-slate-300 font-bold text-xs">
                  Cancel
                </button>
                <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs">
                  <Save className="w-4 h-4" /> Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
