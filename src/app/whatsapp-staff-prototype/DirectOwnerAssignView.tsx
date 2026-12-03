'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Loader2,
  Search,
  Send,
  UserCheck,
  X,
  AlertCircle,
} from 'lucide-react';

type StaffRole = 'CUTTING' | 'EMBROIDERY' | 'TAILOR';

interface LiveOutfitItem {
  outfitId: number;
  orderId: number;
  orderNumber: string;
  orderStatus: string;
  totalAmount: number;
  balanceDue: number;
  customerName: string;
  customerPhone: string;
  outfitType: string;
  urgency: string;
  customerNotes: string;
  deliveryDate: string | null;
  photos: string[];
  assignments: {
    cutting: { id: number; name: string } | null;
    embroidery: { id: number; name: string } | null;
    tailor: { id: number; name: string } | null;
  };
}

interface LiveStaffItem {
  id: number;
  name: string;
  phone: string;
  roleName: string;
  roleCategory: StaffRole;
}

const ROLE_LABELS: Record<StaffRole, string> = {
  CUTTING: 'Cutting Master',
  EMBROIDERY: 'Aari & Embroidery',
  TAILOR: 'Tailor',
};

export default function DirectOwnerAssignView() {
  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://api-stage.sewvee.com';

  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<'all' | 'unassigned' | 'urgent'>('all');
  const [staffSearch, setStaffSearch] = useState('');
  const [showAllStaffRoles, setShowAllStaffRoles] = useState(true);

  const [outfits, setOutfits] = useState<LiveOutfitItem[]>([]);
  const [staffList, setStaffList] = useState<LiveStaffItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedOutfitId, setSelectedOutfitId] = useState<number | null>(null);
  const [selectedRole, setSelectedRole] = useState<StaffRole>('TAILOR');
  const [selectedStaffId, setSelectedStaffId] = useState<number | null>(null);
  const [note, setNote] = useState('');

  const [detailOutfit, setDetailOutfit] = useState<LiveOutfitItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchAssignData = useCallback(
    async (searchVal: string, filterVal: string) => {
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({
          search: searchVal,
          filter: filterVal,
          limit: '80',
        });
        const res = await fetch(`${API_BASE}/api/whatsapp/owner/assign-data?${qs.toString()}`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.message || 'Failed to load orders & staff');
        }
        const list: LiveOutfitItem[] = Array.isArray(data?.outfits) ? data.outfits : [];
        const sList: LiveStaffItem[] = Array.isArray(data?.staff) ? data.staff : [];
        setOutfits(list);
        setStaffList(sList);
        if (list.length > 0 && !list.some((o) => o.outfitId === selectedOutfitId)) {
          setSelectedOutfitId(list[0].outfitId);
        }
      } catch (err: any) {
        setError(err?.message || 'Unable to load orders & staff');
      } finally {
        setLoading(false);
      }
    },
    [API_BASE, selectedOutfitId],
  );

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchAssignData(orderSearch, orderFilter);
    }, 220);
    return () => clearTimeout(t);
  }, [orderSearch, orderFilter, fetchAssignData]);

  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    return staffList.filter((s) => {
      if (!showAllStaffRoles && s.roleCategory !== selectedRole) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.roleName.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q)
      );
    });
  }, [staffList, staffSearch, showAllStaffRoles, selectedRole]);

  const selectedOutfit = outfits.find((o) => o.outfitId === selectedOutfitId) || null;
  const selectedStaff = staffList.find((s) => s.id === selectedStaffId) || null;

  const formatDueDate = (d: string | null) => {
    if (!d) return 'No due date';
    try {
      return new Date(d).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return d;
    }
  };

  const handleAssign = async () => {
    if (!selectedOutfitId || !selectedStaffId || submitting) return;
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/whatsapp/owner/assign-staff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderOutfitId: selectedOutfitId,
          role: selectedRole,
          staffId: selectedStaffId,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data?.message || 'Failed to assign staff');
      }
      setSuccessMsg(
        `Assigned ${data.orderNumber} (${data.outfitType || 'Outfit'}) to ${data.staffName} (${data.roleLabel}) & sent to their WhatsApp!`,
      );
      setNote('');
      await fetchAssignData(orderSearch, orderFilter);
    } catch (err: any) {
      setError(err?.message || 'Assignment failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col max-w-lg mx-auto w-full">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-3.5 flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold text-slate-900">Assign Order to Staff</h1>
          <p className="text-xs text-slate-500">
            {outfits.length} active outfit(s) • {staffList.length} staff member(s)
          </p>
        </div>
        <span className="text-[11px] font-bold text-[#5B43EE] bg-[#5B43EE]/10 px-2.5 py-1 rounded-full">
          Live Sync
        </span>
      </header>

      <div className="flex-1 p-4 space-y-5 pb-28">
        {successMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="font-medium leading-relaxed">{successMsg}</div>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>{error}</div>
          </div>
        )}

        {/* 1. Searchable Order & Outfit List */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-800">
              1. Select Order &amp; Outfit
            </label>
            <div className="flex gap-1.5">
              {(['all', 'unassigned', 'urgent'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setOrderFilter(f)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize transition ${
                    orderFilter === f
                      ? 'bg-[#5B43EE] text-white'
                      : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search order #, customer, phone, outfit..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#5B43EE]"
            />
          </div>

          <div className="max-h-[280px] overflow-y-auto space-y-2 pr-0.5">
            {loading ? (
              <div className="py-8 flex items-center justify-center gap-2 text-slate-500 text-xs">
                <Loader2 className="w-4 h-4 animate-spin text-[#5B43EE]" />
                Loading orders...
              </div>
            ) : outfits.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 bg-white border border-dashed border-slate-200 rounded-xl">
                No matching orders found.
              </div>
            ) : (
              outfits.map((o) => {
                const isSelected = selectedOutfitId === o.outfitId;
                return (
                  <div
                    key={o.outfitId}
                    onClick={() => setSelectedOutfitId(o.outfitId)}
                    className={`rounded-xl border p-3 transition cursor-pointer bg-white ${
                      isSelected
                        ? 'border-2 border-[#5B43EE] bg-[#F5F3FF]/60 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-slate-900">
                            {o.orderNumber}
                          </span>
                          <span className="text-xs font-medium text-slate-600 truncate">
                            • {o.customerName}
                          </span>
                          {String(o.urgency).toUpperCase() === 'URGENT' && (
                            <span className="text-[10px] font-bold bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded">
                              URGENT
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-semibold text-slate-700 mt-0.5">
                          {o.outfitType}
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full shrink-0">
                        {formatDueDate(o.deliveryDate)}
                      </span>
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1 text-[10px]">
                        <span className={`px-1.5 py-0.5 rounded ${o.assignments.cutting ? 'bg-emerald-50 text-emerald-700 font-semibold' : 'bg-slate-100 text-slate-500'}`}>
                          Cut: {o.assignments.cutting?.name || 'Unassigned'}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded ${o.assignments.embroidery ? 'bg-emerald-50 text-emerald-700 font-semibold' : 'bg-slate-100 text-slate-500'}`}>
                          Emb: {o.assignments.embroidery?.name || 'Unassigned'}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded ${o.assignments.tailor ? 'bg-emerald-50 text-emerald-700 font-semibold' : 'bg-slate-100 text-slate-500'}`}>
                          Tailor: {o.assignments.tailor?.name || 'Unassigned'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDetailOutfit(o);
                        }}
                        className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-[#5B43EE] hover:underline px-2 py-1 rounded-lg bg-[#5B43EE]/10"
                      >
                        <Eye className="w-3 h-3" />
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* 2. Work Role */}
        <section className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-800 block">
            2. Select Work Role
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['CUTTING', 'EMBROIDERY', 'TAILOR'] as StaffRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setSelectedRole(r)}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition ${
                  selectedRole === r
                    ? 'bg-[#5B43EE] text-white border-[#5B43EE]'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {ROLE_LABELS[r]}
              </button>
            ))}
          </div>
        </section>

        {/* 3. Searchable Staff Picker */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-800">
              3. Select Staff ({filteredStaff.length})
            </label>
            <button
              type="button"
              onClick={() => setShowAllStaffRoles((v) => !v)}
              className="text-[11px] font-semibold text-[#5B43EE]"
            >
              {showAllStaffRoles ? 'Filter by selected role' : 'Show all staff'}
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={staffSearch}
              onChange={(e) => setStaffSearch(e.target.value)}
              placeholder="Search staff by name, role, phone..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#5B43EE]"
            />
          </div>

          <div className="max-h-[210px] overflow-y-auto space-y-2 pr-0.5">
            {filteredStaff.length === 0 ? (
              <div className="py-5 text-center text-xs text-slate-500 bg-white border border-dashed border-slate-200 rounded-xl">
                No matching staff found.
              </div>
            ) : (
              filteredStaff.map((s) => {
                const isSel = selectedStaffId === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedStaffId(s.id)}
                    className={`w-full text-left rounded-xl border p-3 flex items-center justify-between gap-2 transition bg-white ${
                      isSel
                        ? 'border-2 border-emerald-600 bg-emerald-50/70'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">{s.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {s.roleName} {s.phone ? `• ${s.phone}` : ''}
                      </div>
                    </div>
                    <UserCheck
                      className={`w-4 h-4 shrink-0 ${
                        isSel ? 'text-emerald-600' : 'text-slate-300'
                      }`}
                    />
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* 4. Instruction Note */}
        <section className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-800 block">
            4. Instruction Note (Optional)
          </label>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Heavy zardosi on sleeve border, finish by tomorrow 4 PM"
            className="w-full border border-slate-200 bg-white rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#5B43EE]"
          />
        </section>
      </div>

      {/* Sticky Bottom Action */}
      <div className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-white border-t border-slate-200 p-3.5 z-20">
        <button
          type="button"
          onClick={handleAssign}
          disabled={!selectedOutfit || !selectedStaff || submitting}
          className="w-full py-3 rounded-xl bg-[#5B43EE] hover:bg-[#4A34D4] disabled:bg-slate-300 text-white font-bold text-sm flex items-center justify-center gap-2 transition shadow-sm"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Assigning...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Assign &amp; Send to Staff WhatsApp
            </>
          )}
        </button>
      </div>

      {/* Order & Outfit Details Modal */}
      {detailOutfit && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[88dvh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {detailOutfit.orderNumber} • {detailOutfit.outfitType}
                </h2>
                <p className="text-xs text-slate-500">
                  {detailOutfit.customerName} {detailOutfit.customerPhone ? `• ${detailOutfit.customerPhone}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailOutfit(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-sm">
              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="font-semibold text-slate-600">Status</span>
                  <span className="font-bold text-slate-900">{detailOutfit.orderStatus}</span>
                </div>
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="font-semibold text-slate-600">Delivery Date</span>
                  <span className="font-bold text-slate-900">{formatDueDate(detailOutfit.deliveryDate)}</span>
                </div>
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="font-semibold text-slate-600">Total / Balance</span>
                  <span className="font-bold text-slate-900">
                    ₹{detailOutfit.totalAmount.toFixed(0)} / Due ₹{detailOutfit.balanceDue.toFixed(0)}
                  </span>
                </div>
              </div>

              {detailOutfit.customerNotes && (
                <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-1.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Outfit Specs &amp; Notes
                  </div>
                  <div className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {detailOutfit.customerNotes}
                  </div>
                </div>
              )}

              {detailOutfit.photos.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Reference Photos ({detailOutfit.photos.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {detailOutfit.photos.map((url, idx) => (
                      <a
                        key={idx}
                        href={url.startsWith('http') ? url : `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-20 h-20 rounded-xl border border-slate-200 overflow-hidden bg-slate-100 block"
                      >
                        <img
                          src={url.startsWith('http') ? url : `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`}
                          alt={`Ref ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-3.5 border-t border-slate-200 bg-white flex gap-2">
              <button
                type="button"
                onClick={() => setDetailOutfit(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedOutfitId(detailOutfit.outfitId);
                  setDetailOutfit(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#5B43EE] text-white text-xs font-bold"
              >
                Select This Outfit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
