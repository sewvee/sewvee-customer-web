'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  CheckCircle2,
  Clock,
  Scissors,
  Sparkles,
  Shirt,
  RotateCcw,
  AlertTriangle,
  Loader2,
  Play,
  Volume2,
  X,
  MessageCircle,
  Ruler,
  Image as ImageIcon,
  FileText,
} from 'lucide-react';

interface JobPhoto {
  id: number;
  url: string;
  label?: string | null;
}

interface JobVoiceNote {
  id: number;
  url: string;
}

interface JobOutfit {
  id: number;
  outfit_index?: number;
  total_outfits?: number;
  outfit_type: string;
  quantity: number;
  urgency: string;
  trial_date?: string | null;
  delivery_date?: string | null;
  customer_notes?: string | null;
  is_measurement_dress_given?: boolean;
  requirements?: {
    lining?: string | null;
    fabric?: string | null;
    embroidery?: string | null;
  };
  measurements: Record<string, any>[];
  photos: JobPhoto[];
  voice_notes: JobVoiceNote[];
}

interface StaffJobData {
  token: string;
  role: 'CUTTING_MASTER' | 'EMBROIDERER' | 'TAILOR' | 'REWORK';
  role_label: string;
  status: 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED';
  staff_name: string;
  rework_reason?: string | null;
  completed_at?: string | null;
  order: {
    id: number;
    order_number: string;
    customer_name: string;
    delivery_date?: string | null;
    status_name: string;
  };
  outfits: JobOutfit[];
}

const API_BASE =
  typeof window !== 'undefined' && window.location.hostname === 'localhost'
    ? process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3021'
    : process.env.NEXT_PUBLIC_API_URL || 'https://api.sewvee.com';

const WA_RETURN_URL = 'https://wa.me/919843381333';

function roleMeta(role: StaffJobData['role']) {
  switch (role) {
    case 'CUTTING_MASTER':
      return {
        icon: Scissors,
        chip: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        accent: 'bg-indigo-600',
      };
    case 'EMBROIDERER':
      return {
        icon: Sparkles,
        chip: 'bg-pink-50 text-pink-700 border-pink-200',
        accent: 'bg-pink-600',
      };
    case 'REWORK':
      return {
        icon: RotateCcw,
        chip: 'bg-rose-50 text-rose-700 border-rose-200',
        accent: 'bg-rose-600',
      };
    default:
      return {
        icon: Shirt,
        chip: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        accent: 'bg-[#075E54]',
      };
  }
}

function formatDate(val?: string | null): string {
  if (!val) return 'TBD';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return 'TBD';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function extractMeasurementPairs(row: Record<string, any>): { label: string; value: string }[] {
  const skip = new Set([
    'id',
    'order_outfit_id',
    'measurement_id',
    'created_at',
    'updated_at',
    'deleted_at',
  ]);
  if (row.name && (row.value !== undefined || row.size !== undefined)) {
    return [{ label: String(row.name), value: String(row.value ?? row.size ?? '') }];
  }
  return Object.entries(row)
    .filter(([k, v]) => !skip.has(k) && v !== null && v !== undefined && String(v).trim() !== '')
    .map(([k, v]) => ({
      label: k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      value: String(v),
    }));
}

export default function StaffJobPage() {
  const params = useParams();
  const token = String(params?.token || '');

  const [job, setJob] = useState<StaffJobData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const fetchJob = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/whatsapp/staff-job/${encodeURIComponent(token)}`, {
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Unable to load job sheet');
      }
      setJob(json.data);
    } catch (err: any) {
      setError(err?.message || 'Job link not found or expired');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchJob();
  }, [fetchJob]);

  const handleStart = async () => {
    if (!token || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(
        `${API_BASE}/whatsapp/staff-job/${encodeURIComponent(token)}/start`,
        { method: 'POST' },
      );
      if (res.ok) {
        setJob((prev) => (prev ? { ...prev, status: 'IN_PROGRESS' } : prev));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleComplete = async () => {
    if (!token || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(
        `${API_BASE}/whatsapp/staff-job/${encodeURIComponent(token)}/complete`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        },
      );
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Failed to mark finished');
      }
      setJob((prev) =>
        prev ? { ...prev, status: 'COMPLETED', completed_at: new Date().toISOString() } : prev,
      );
    } catch (err: any) {
      setError(err?.message || 'Could not update status');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-500">
        <Loader2 className="w-7 h-7 animate-spin text-[#075E54] mb-3" />
        <p className="text-sm font-medium">Loading your job sheet...</p>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 rounded-full bg-rose-50 flex items-center justify-center mb-3">
          <AlertTriangle className="w-6 h-6 text-rose-500" />
        </div>
        <h1 className="text-base font-bold text-slate-900">Job Link Unavailable</h1>
        <p className="text-xs text-slate-500 mt-1 max-w-xs">{error || 'This link may have expired.'}</p>
        <a
          href={WA_RETURN_URL}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#075E54] text-white text-xs font-semibold"
        >
          <MessageCircle className="w-4 h-4" /> Return to WhatsApp
        </a>
      </div>
    );
  }

  const meta = roleMeta(job.role);
  const RoleIcon = meta.icon;
  const isCompleted = job.status === 'COMPLETED';

  return (
    <div className="min-h-screen bg-[#F5F7F8] text-slate-900 pb-28">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
            Order #{job.order.order_number}
          </div>
          <h1 className="text-sm font-bold text-slate-900 truncate">
            {job.order.customer_name} • {job.staff_name}
          </h1>
        </div>
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${meta.chip}`}
        >
          <RoleIcon className="w-3.5 h-3.5" />
          {job.role_label}
        </span>
      </header>

      <main className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Completed Banner */}
        {isCompleted && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
            <h2 className="text-base font-bold text-emerald-900">Work Marked Finished!</h2>
            <p className="text-xs text-emerald-700 mt-1">
              The boutique team has been notified to move #{job.order.order_number} to the next stage.
            </p>
            <a
              href={WA_RETURN_URL}
              className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#075E54] text-white text-xs font-semibold"
            >
              <MessageCircle className="w-4 h-4" /> Return to WhatsApp
            </a>
          </div>
        )}

        {/* Rework Reason Banner */}
        {job.role === 'REWORK' && job.rework_reason && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-[11px] font-bold uppercase text-rose-700">Rework Instruction</div>
              <p className="text-xs text-rose-900 mt-0.5 leading-relaxed">{job.rework_reason}</p>
            </div>
          </div>
        )}

        {/* Summary Strip */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-white rounded-2xl border border-slate-200 p-3">
            <div className="text-[10px] font-bold uppercase text-slate-400">Due Date</div>
            <div className="text-sm font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#5B43EE]" />
              {formatDate(job.order.delivery_date)}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-3">
            <div className="text-[10px] font-bold uppercase text-slate-400">Your Status</div>
            <div className="text-sm font-bold text-slate-900 mt-0.5">
              {job.status === 'COMPLETED'
                ? 'Finished ✅'
                : job.status === 'IN_PROGRESS'
                ? 'In Progress'
                : 'Assigned'}
            </div>
          </div>
        </div>

        {/* Outfits */}
        {job.outfits.map((outfit) => {
          const measurementPairs = outfit.measurements.flatMap(extractMeasurementPairs);
          const reqs = [
            outfit.requirements?.fabric ? { k: 'Fabric', v: outfit.requirements.fabric } : null,
            outfit.requirements?.lining ? { k: 'Lining', v: outfit.requirements.lining } : null,
            outfit.requirements?.embroidery
              ? { k: 'Embroidery', v: outfit.requirements.embroidery }
              : null,
          ].filter(Boolean) as { k: string; v: string }[];

          return (
            <section
              key={outfit.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs"
            >
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    {outfit.total_outfits && outfit.total_outfits > 1 && outfit.outfit_index
                      ? `Outfit ${outfit.outfit_index} of ${outfit.total_outfits} • `
                      : ''}
                    {outfit.outfit_type} {outfit.quantity > 1 ? `× ${outfit.quantity}` : ''}
                  </h2>
                  {outfit.trial_date && (
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Trial: {formatDate(outfit.trial_date)}
                    </div>
                  )}
                </div>
                {outfit.urgency === 'URGENT' && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                    URGENT
                  </span>
                )}
              </div>

              <div className="p-4 space-y-4">
                {outfit.is_measurement_dress_given && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-medium text-amber-900">
                    👗 Sample measurement dress provided by customer
                  </div>
                )}

                {reqs.length > 0 && (
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">
                      Requirements
                    </div>
                    <div className="space-y-1.5">
                      {reqs.map((r) => (
                        <div
                          key={r.k}
                          className="text-xs bg-slate-50 border border-slate-100 rounded-xl px-3 py-2"
                        >
                          <span className="font-bold text-slate-700">{r.k}:</span>{' '}
                          <span className="text-slate-600">{r.v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {outfit.customer_notes && (
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5 flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" /> Instructions / Notes
                    </div>
                    <p className="text-xs text-slate-700 bg-slate-50 border border-slate-100 rounded-xl p-3 whitespace-pre-wrap leading-relaxed">
                      {outfit.customer_notes}
                    </p>
                  </div>
                )}

                {outfit.voice_notes.length > 0 && (
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5 flex items-center gap-1">
                      <Volume2 className="w-3.5 h-3.5" /> Voice Instructions
                    </div>
                    <div className="space-y-2">
                      {outfit.voice_notes.map((vn, idx) => (
                        <div
                          key={vn.id}
                          className="bg-slate-50 border border-slate-200 rounded-xl p-2.5"
                        >
                          <div className="text-[11px] font-semibold text-slate-600 mb-1">
                            Voice Note {idx + 1}
                          </div>
                          <audio controls src={vn.url} className="w-full h-9" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {measurementPairs.length > 0 && (
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5 flex items-center gap-1">
                      <Ruler className="w-3.5 h-3.5" /> Measurements
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {measurementPairs.map((m, idx) => (
                        <div
                          key={`${m.label}-${idx}`}
                          className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1.5 text-xs"
                        >
                          <span className="text-slate-500 truncate mr-2">{m.label}</span>
                          <span className="font-bold text-slate-900 shrink-0">{m.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {outfit.photos.length > 0 && (
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5 flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5" /> Reference Photos ({outfit.photos.length})
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {outfit.photos.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setLightboxUrl(p.url)}
                          className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 focus:outline-none"
                        >
                          <img
                            src={p.url}
                            alt={p.label || 'Reference photo'}
                            className="w-full h-full object-cover"
                          />
                          {p.label && (
                            <span className="absolute bottom-0 inset-x-0 bg-black/55 text-white text-[9px] font-semibold px-1.5 py-0.5 truncate">
                              {p.label}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </main>

      {/* Sticky Bottom Action Bar */}
      {!isCompleted && (
        <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 px-4 py-3 z-20">
          <div className="max-w-lg mx-auto flex gap-2.5">
            {job.status === 'ASSIGNED' && (
              <button
                onClick={handleStart}
                disabled={submitting}
                className="flex-1 py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Play className="w-4 h-4" /> Start Work
              </button>
            )}
            <button
              onClick={handleComplete}
              disabled={submitting}
              className="flex-[1.5] py-3 rounded-xl bg-[#075E54] hover:bg-[#064e46] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              Mark Finished
            </button>
          </div>
        </div>
      )}

      {/* Photo Zoom Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white"
            onClick={() => setLightboxUrl(null)}
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Zoomed reference"
            className="max-w-full max-h-full rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
