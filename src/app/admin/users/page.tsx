'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, X, Save, ShieldCheck, UserCog, Mail, Loader2 } from 'lucide-react';
import { useToast } from '@/context/ToastContext';

type Role = 'ADMIN' | 'STAFF';

interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string | null;
  phone: string | null;
  location: string | null;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
}

const ROLE_STYLES: Record<Role, string> = {
  ADMIN: 'bg-teal-500/15 text-teal-400 border border-teal-500/30',
  STAFF: 'bg-sky-500/10 text-sky-400 border border-sky-500/20',
};

const inputCls =
  'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden text-xs disabled:opacity-60';
const labelCls = 'block text-slate-300 font-semibold mb-1 text-xs';

interface FormState {
  name: string;
  email: string;
  role: Role;
  department: string;
  phone: string;
  location: string;
  isActive: boolean;
}

const empty = (): FormState => ({ name: '', email: '', role: 'STAFF', department: '', phone: '', location: '', isActive: true });

/** Parse a JSON API response, throwing the server's error message on failure. */
async function readJson(res: Response) {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error || `Request failed (${res.status})`);
  return body;
}

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(empty());
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await readJson(await fetch('/api/users'));
      setUsers(data as StaffUser[]);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const openAdd = () => {
    setEditingId(null);
    setForm(empty());
    setModalOpen(true);
  };

  const openEdit = (u: StaffUser) => {
    setEditingId(u.id);
    setForm({ name: u.name, email: u.email, role: u.role, department: u.department ?? '', phone: u.phone ?? '', location: u.location ?? '', isActive: u.isActive });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || (!editingId && !form.email.trim())) {
      showToast('Name and email are required', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        const data = await readJson(
          await fetch(`/api/users/${editingId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: form.name.trim(),
              department: form.department.trim() || undefined,
              phone: form.phone.trim() || undefined,
              location: form.location.trim() || undefined,
              role: form.role,
              isActive: form.isActive,
            }),
          })
        );
        setUsers((list) => list.map((u) => (u.id === editingId ? (data.user as StaffUser) : u)));
        showToast('Staff member updated', 'success');
      } else {
        const data = await readJson(
          await fetch('/api/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: form.name.trim(),
              email: form.email.trim(),
              department: form.department.trim() || undefined,
              phone: form.phone.trim() || undefined,
              location: form.location.trim() || undefined,
              role: form.role,
              isActive: form.isActive,
            }),
          })
        );
        setUsers((list) => [...list, data.user as StaffUser]);
        showToast(
          data.invited
            ? 'Staff invited — password setup email sent'
            : 'Staff created, but the invite email failed. Use “Resend invite”.',
          data.invited ? 'success' : 'error'
        );
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u: StaffUser) => {
    if (!confirm(`Remove ${u.name}? They will lose console access immediately.`)) return;
    setBusyId(u.id);
    try {
      await readJson(await fetch(`/api/users/${u.id}`, { method: 'DELETE' }));
      setUsers((list) => list.filter((x) => x.id !== u.id));
      showToast('Staff member removed', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Remove failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleResend = async (u: StaffUser) => {
    setBusyId(u.id);
    try {
      await readJson(await fetch(`/api/users/${u.id}`, { method: 'POST' }));
      showToast(`Invite re-sent to ${u.email}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not resend invite', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Staff &amp; Roles{!loading && ` (${users.length})`}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage console access. Invited staff set their own password via email. Customers self-register on the storefront.
          </p>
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

      {loadError && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 text-xs text-rose-300">
          {loadError}
        </div>
      )}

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
            {loading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500">
                  <Loader2 className="w-5 h-5 animate-spin inline" />
                </td>
              </tr>
            ) : users.length === 0 && !loadError ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500">
                  No staff yet. Click “Add Staff” to invite your first team member.
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-900/50">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-800 text-teal-400 font-black text-xs flex items-center justify-center">
                        {u.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <span className="font-bold text-white">{u.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-slate-400">
                    <div>{u.email}</div>
                    {u.phone && <div className="text-[10px] text-slate-500">{u.phone}</div>}
                  </td>
                  <td className="p-4 text-slate-400">
                    <div>{u.department || '—'}</div>
                    {u.location && <div className="text-[10px] text-slate-500">{u.location}</div>}
                  </td>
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
                      <button
                        onClick={() => handleResend(u)}
                        disabled={busyId === u.id}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-sky-400 disabled:opacity-50"
                        title="Resend password-setup invite"
                      >
                        <Mail className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openEdit(u)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-400"
                        title="Edit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(u)}
                        disabled={busyId === u.id}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-rose-400 disabled:opacity-50"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full my-8 text-white max-h-[90vh] overflow-y-auto">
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
                <input
                  type="email"
                  className={inputCls}
                  value={form.email}
                  onChange={(e) => set('email', e.target.value)}
                  required
                  disabled={!!editingId}
                />
                {editingId && (
                  <p className="text-[10px] text-slate-500 mt-1">Email is the login identity and can&apos;t be changed.</p>
                )}
              </div>
              <div>
                <label className={labelCls}>Department</label>
                <input className={inputCls} value={form.department} onChange={(e) => set('department', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Phone Number</label>
                <input type="tel" className={inputCls} value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="optional" />
              </div>
              <div>
                <label className={labelCls}>Location / Address</label>
                <input className={inputCls} value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="optional" />
              </div>
              <div>
                <label className={labelCls}>Role</label>
                <select className={inputCls} value={form.role} onChange={(e) => set('role', e.target.value as Role)}>
                  <option value="STAFF">Staff — operations only</option>
                  <option value="ADMIN">Admin — full access</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => set('isActive', e.target.checked)}
                  className="accent-teal-500 w-4 h-4"
                />
                Active (can sign in)
              </label>
              {!editingId && (
                <p className="text-[11px] text-slate-500 bg-slate-950 border border-slate-800 rounded-xl p-3">
                  An email invite with a link to set their password will be sent to this address.
                </p>
              )}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-700 text-slate-300 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {editingId ? 'Save' : 'Send Invite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
