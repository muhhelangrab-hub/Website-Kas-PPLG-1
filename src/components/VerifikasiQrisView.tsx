import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  X,
  XCircle,
} from 'lucide-react';
import { QrisPaymentStatus, QrisSubmission, UserAccount } from '../types/kas';
import { formatRupiah, formatTanggalJam } from '../utils/format';
import { CLASS_XII_MONTHS } from '../utils/months';

interface VerifikasiQrisViewProps {
  currentUser: UserAccount;
  submissions: QrisSubmission[];
  onApprove: (submissionId: string) => void;
  onReject: (submissionId: string, reason: string) => void;
}

export function VerifikasiQrisView({
  currentUser,
  submissions,
  onApprove,
  onReject,
}: VerifikasiQrisViewProps) {
  const canVerify =
    currentUser.role === 'bendahara' || currentUser.role === 'ketua_kelas';

  const [statusFilter, setStatusFilter] = useState<'semua' | QrisPaymentStatus>(
    'Menunggu Verifikasi'
  );
  const [previewImage, setPreviewImage] = useState<{
    src: string;
    title: string;
  } | null>(null);
  const [rejectTarget, setRejectTarget] = useState<QrisSubmission | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  const counts = useMemo(() => {
    let pending = 0;
    let accepted = 0;
    let rejected = 0;
    for (const s of submissions) {
      if (s.status === 'Menunggu Verifikasi') pending += 1;
      else if (s.status === 'Diterima') accepted += 1;
      else rejected += 1;
    }
    return { pending, accepted, rejected, total: submissions.length };
  }, [submissions]);

  const filteredList = useMemo(() => {
    return [...submissions]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((s) => statusFilter === 'semua' || s.status === statusFilter);
  }, [submissions, statusFilter]);

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    setRejectError('');
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 4) {
      setRejectError('Tuliskan alasan penolakan yang jelas untuk siswa.');
      return;
    }
    onReject(rejectTarget.id, rejectReason.trim());
    setRejectTarget(null);
    setRejectReason('');
  };

  return (
    <div className="space-y-5">
      {/* Header & Filter */}
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Verifikasi Pembayaran QRIS Siswa
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Periksa bukti transfer QRIS yang dikirim siswa sebelum melunasi minggu kas terkait.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-md bg-slate-100 p-1 self-start sm:self-auto">
          {(
            [
              { id: 'Menunggu Verifikasi', label: `Menunggu (${counts.pending})` },
              { id: 'Diterima', label: `Diterima (${counts.accepted})` },
              { id: 'Ditolak', label: `Ditolak (${counts.rejected})` },
              { id: 'semua', label: `Semua (${counts.total})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Submissions Grid */}
      {filteredList.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
          <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />
          <p className="mt-2 text-sm font-semibold text-slate-900">
            Tidak ada antrean pada status ini
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Semua bukti transfer QRIS siswa yang masuk akan tampil di halaman ini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredList.map((item) => {
            const mLabel =
              CLASS_XII_MONTHS.find((m) => m.id === item.monthId)?.label || item.monthId;

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="tabular-nums">
                        Absen {String(item.studentAbsen).padStart(2, '0')}
                      </span>
                      <span>·</span>
                      <span className="tabular-nums-mono">{item.kodeReferensi}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {item.studentName}
                    </h3>
                    <p className="text-xs text-slate-600">
                      {mLabel} · Minggu {item.weekIndices.map((w) => w + 1).join(', ')}
                    </p>
                    <p className="text-lg font-bold text-emerald-700 tabular-nums">
                      {formatRupiah(item.nominal)}
                    </p>
                    {item.catatanSiswa && (
                      <p className="text-xs text-slate-600">
                        Catatan: &ldquo;{item.catatanSiswa}&rdquo;
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Dikirim {formatTanggalJam(item.createdAt)}
                    </p>
                  </div>

                  {/* Clickable Thumbnail */}
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewImage({
                        src: item.buktiGambar,
                        title: `Bukti Transfer QRIS · ${item.studentName} (${formatRupiah(
                          item.nominal
                        )})`,
                      })
                    }
                    className="group relative h-24 w-28 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-50"
                    title="Klik untuk memperbesar bukti transfer"
                  >
                    <img
                      src={item.buktiGambar}
                      alt={`Bukti transfer ${item.studentName}`}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-slate-900/35 opacity-0 transition-opacity group-hover:opacity-100 text-white">
                      <Eye className="h-4 w-4" />
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div>
                    {item.status === 'Diterima' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Diterima ({item.diverifikasiOleh})
                      </span>
                    ) : item.status === 'Ditolak' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600">
                        <XCircle className="h-3.5 w-3.5" />
                        Ditolak: {item.alasanPenolakan}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                        <Clock className="h-3.5 w-3.5" />
                        Menunggu Verifikasi
                      </span>
                    )}
                  </div>

                  {canVerify && item.status === 'Menunggu Verifikasi' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRejectTarget(item);
                          setRejectReason('');
                          setRejectError('');
                        }}
                        className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                      >
                        Tolak
                      </button>
                      <button
                        type="button"
                        onClick={() => onApprove(item.id)}
                        className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-700"
                      >
                        Terima & Lunasi
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Fullscreen Image Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <p className="text-xs font-semibold text-slate-900">{previewImage.title}</p>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex justify-center bg-slate-50 rounded p-2">
              <img
                src={previewImage.src}
                alt={previewImage.title}
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-base font-semibold text-slate-900">
              Tolak Pembayaran QRIS
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {rejectTarget.studentName} · {formatRupiah(rejectTarget.nominal)}
            </p>
            <form onSubmit={handleConfirmReject} className="mt-4 space-y-4">
              {rejectError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {rejectError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Alasan Penolakan *
                </label>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Contoh: Nominal transfer kurang dari Rp 20.000 atau foto bukti buram."
                  className="mt-1.5 block w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-red-600 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700"
                >
                  Tolak Bukti Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
