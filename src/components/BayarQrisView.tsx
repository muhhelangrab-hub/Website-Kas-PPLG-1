import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  ImagePlus,
  Printer,
  QrCode,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  QRIS_STORAGE_KEY,
  QRIS_UPDATED_EVENT,
  storageService,
} from '../services/storageService';
import {
  KasSettings,
  MonthId,
  QrisSubmission,
  Student,
  UserAccount,
  WeeklyChecklist,
} from '../types/kas';
import { formatRupiah, formatTanggalJam } from '../utils/format';
import { compressImageToDataUrl } from '../utils/imageCompress';
import {
  CLASS_XII_MONTHS,
  getChecklistForMonth,
  getHolidayChecklist,
} from '../utils/months';

interface BayarQrisViewProps {
  currentUser: UserAccount;
  students: Student[];
  holidayWeeks: Record<MonthId, WeeklyChecklist>;
  qrisSubmissions: QrisSubmission[];
  qrisImage: string | null;
  settings: KasSettings;
  onSubmitQris: (payload: {
    studentId: string;
    monthId: MonthId;
    weekIndices: number[];
    nominal: number;
    kodeReferensi: string;
    buktiGambar: string;
    catatanSiswa: string;
  }) => void;
}

export function BayarQrisView({
  currentUser,
  students,
  holidayWeeks,
  qrisSubmissions,
  qrisImage,
  settings,
  onSubmitQris,
}: BayarQrisViewProps) {
  const [storedQris, setStoredQris] = useState<string>(() =>
    storageService.getEffectiveQrisImage()
  );
  const [isCustomQris, setIsCustomQris] = useState<boolean>(() =>
    Boolean(storageService.loadQrisImage())
  );

  useEffect(() => {
    const syncFromStorage = () => {
      const custom = storageService.loadQrisImage();
      setIsCustomQris(Boolean(custom));
      setStoredQris(storageService.getEffectiveQrisImage());
    };
    syncFromStorage();

    const onStorage = (e: StorageEvent) => {
      if (e.key === QRIS_STORAGE_KEY || e.key === null) {
        syncFromStorage();
      }
    };
    window.addEventListener(QRIS_UPDATED_EVENT, syncFromStorage);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(QRIS_UPDATED_EVENT, syncFromStorage);
      window.removeEventListener('storage', onStorage);
    };
  }, [qrisImage]);

  const effectiveQrisImage = qrisImage || storedQris;
  const usingCustomQris = Boolean(qrisImage) || isCustomQris;

  const targetStudent = useMemo(
    () => students.find((s) => s.id === currentUser.studentId) || students[0],
    [students, currentUser.studentId]
  );

  const [selectedMonthId, setSelectedMonthId] = useState<MonthId>(settings.bulanAktifId);
  const [selectedWeeks, setSelectedWeeks] = useState<number[]>([]);
  const [qrisModalOpen, setQrisModalOpen] = useState(false);
  const [kodeRef, setKodeRef] = useState('');
  const [catatanSiswa, setCatatanSiswa] = useState('');
  const [buktiGambar, setBuktiGambar] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [activeReceipt, setActiveReceipt] = useState<{
    kodeReferensi: string;
    studentName: string;
    studentAbsen: number;
    kelas: string;
    rincianPembayaran: string;
    nominal: number;
    tanggalVerifikasi: string;
    bendaharaPengesah: string;
  } | null>(null);

  const activeMonth = useMemo(
    () =>
      CLASS_XII_MONTHS.find((m) => m.id === selectedMonthId) ||
      CLASS_XII_MONTHS[CLASS_XII_MONTHS.length - 1],
    [selectedMonthId]
  );

  const checks = getChecklistForMonth(targetStudent, activeMonth.id);
  const holidays = getHolidayChecklist(holidayWeeks, activeMonth.id);

  const pendingWeeksSet = useMemo(() => {
    const set = new Set<number>();
    qrisSubmissions
      .filter(
        (q) =>
          q.studentId === targetStudent.id &&
          q.monthId === activeMonth.id &&
          q.status === 'Menunggu Verifikasi'
      )
      .forEach((q) => q.weekIndices.forEach((w) => set.add(w)));
    return set;
  }, [qrisSubmissions, targetStudent.id, activeMonth.id]);

  const availableWeekIndices = useMemo(() => {
    const list: number[] = [];
    for (let i = 0; i < 4; i++) {
      if (!checks[i] && !holidays[i] && !pendingWeeksSet.has(i)) {
        list.push(i);
      }
    }
    return list;
  }, [checks, holidays, pendingWeeksSet]);

  const toggleWeekSelection = (idx: number) => {
    setSelectedWeeks((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx].sort()
    );
  };

  const handleSelectAllAvailable = () => {
    setSelectedWeeks(availableWeekIndices);
  };

  const nominalTagihan = selectedWeeks.length * settings.nominalPerMinggu;

  const openQrisModal = () => {
    if (selectedWeeks.length === 0) return;
    const randCode = Math.random().toString(36).substring(2, 6).toUpperCase();
    const absenCode = String(targetStudent.absen).padStart(2, '0');
    setKodeRef(`QRIS-PPLG1-${activeMonth.id.replace('-', '').slice(2)}-${absenCode}${randCode}`);
    setBuktiGambar('');
    setCatatanSiswa('');
    setUploadError('');
    setQrisModalOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setCompressing(true);
    try {
      const compressed = await compressImageToDataUrl(file, 600, 0.7);
      setBuktiGambar(compressed);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal memproses gambar bukti transfer.'
      );
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmitProof = (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError('');
    if (!buktiGambar) {
      setUploadError('Silakan unggah foto/screenshot bukti transfer QRIS terlebih dahulu.');
      return;
    }

    onSubmitQris({
      studentId: targetStudent.id,
      monthId: activeMonth.id,
      weekIndices: selectedWeeks,
      nominal: nominalTagihan,
      kodeReferensi: kodeRef,
      buktiGambar,
      catatanSiswa: catatanSiswa.trim(),
    });

    setQrisModalOpen(false);
    setSelectedWeeks([]);
  };

  const mySubmissions = useMemo(
    () =>
      qrisSubmissions
        .filter((q) => q.studentId === targetStudent.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [qrisSubmissions, targetStudent.id]
  );

  return (
    <div className="space-y-6">
      {/* Header & Student Week Selector */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Bayar Kas via QRIS Resmi PPLG 1
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Siswa: <strong className="text-slate-800">{targetStudent.nama}</strong> (Absen{' '}
              {String(targetStudent.absen).padStart(2, '0')}) · Pilih minggu atau 1 bulan penuh lalu unggah bukti transfer.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="qris-month" className="text-xs font-medium text-slate-600">
              Bulan:
            </label>
            <select
              id="qris-month"
              value={selectedMonthId}
              onChange={(e) => {
                setSelectedMonthId(e.target.value);
                setSelectedWeeks([]);
              }}
              className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
            >
              {[...CLASS_XII_MONTHS].reverse().map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* QRIS Preview Banner on Bayar Kas QRIS Page */}
        <div className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div
              style={{
                background: '#FFFFFF',
                padding: '10px',
                borderRadius: '8px',
              }}
              className="shrink-0 border border-slate-200"
            >
              <img
                src={effectiveQrisImage}
                alt="QRIS Kas XII PPLG 1"
                className="h-24 w-24 object-contain"
              />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-emerald-700">
                {usingCustomQris
                  ? 'QRIS Resmi Kas XII PPLG 1 Aktif'
                  : 'Ilustrasi QRIS Default (Menunggu QRIS Asli dari Bendahara)'}
              </p>
              <p className="text-sm font-semibold text-slate-900">
                Scan Langsung atau Pilih Minggu di Bawah Ini
              </p>
              <p className="text-xs text-slate-500">
                Pilih minggu yang belum lunas, klik tombol <strong className="text-slate-700">Tampilkan QRIS &amp; Bayar</strong> untuk membuka ukuran penuh, lalu unggah bukti transfernya.
              </p>
            </div>
          </div>
        </div>

        {/* 4 Week Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => {
            const isPaid = checks[idx];
            const isHoliday = holidays[idx];
            const isPending = pendingWeeksSet.has(idx);
            const isSelected = selectedWeeks.includes(idx);
            const disabled = isPaid || isHoliday || isPending;

            return (
              <button
                key={idx}
                type="button"
                disabled={disabled}
                onClick={() => toggleWeekSelection(idx)}
                className={`flex flex-col justify-between rounded-lg border p-4 text-left transition-colors ${
                  isPaid
                    ? 'border-emerald-200 bg-emerald-50/50 cursor-default'
                    : isHoliday
                    ? 'border-slate-200 bg-slate-50 opacity-75 cursor-default'
                    : isPending
                    ? 'border-amber-200 bg-amber-50/60 cursor-default'
                    : isSelected
                    ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-600/20'
                    : 'border-slate-200 bg-white hover:border-slate-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">
                    Minggu {idx + 1}
                  </span>
                  {isPaid ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : isPending ? (
                    <Clock className="h-4 w-4 text-amber-600" />
                  ) : isSelected ? (
                    <span className="flex h-4 w-4 items-center justify-center rounded bg-emerald-600 text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  ) : null}
                </div>

                <div className="mt-3">
                  <p className="text-base font-bold text-slate-900 tabular-nums">
                    {isHoliday ? 'Libur' : formatRupiah(settings.nominalPerMinggu)}
                  </p>
                  <p className="mt-0.5 text-xs font-medium">
                    {isPaid ? (
                      <span className="text-emerald-700">Sudah Lunas</span>
                    ) : isHoliday ? (
                      <span className="text-slate-500">Libur Sekolah (Gratis)</span>
                    ) : isPending ? (
                      <span className="text-amber-700">Menunggu Verifikasi</span>
                    ) : isSelected ? (
                      <span className="text-emerald-700">Dipilih untuk dibayar</span>
                    ) : (
                      <span className="text-slate-500">Klik untuk pilih</span>
                    )}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Action Strip */}
        <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            {availableWeekIndices.length > 0 && (
              <button
                type="button"
                onClick={handleSelectAllAvailable}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Pilih Semua Minggu Kosong ({availableWeekIndices.length} Minggu ={' '}
                {formatRupiah(availableWeekIndices.length * settings.nominalPerMinggu)})
              </button>
            )}
            <span className="text-xs text-slate-600 tabular-nums">
              Total dipilih:{' '}
              <strong className="text-sm font-bold text-slate-900">
                {formatRupiah(nominalTagihan)}
              </strong>
            </span>
          </div>

          <button
            type="button"
            disabled={selectedWeeks.length === 0}
            onClick={openQrisModal}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 whitespace-nowrap"
          >
            <QrCode className="h-4 w-4" />
            Tampilkan QRIS & Bayar ({formatRupiah(nominalTagihan)})
          </button>
        </div>
      </div>

      {/* Student's QRIS Submission History */}
      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Riwayat Pengajuan Pembayaran QRIS Anda ({mySubmissions.length})
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Status verifikasi dari Bendahara (Cahaya Sabnah / Nur Aisyah) tampil secara langsung di sini.
          </p>
        </div>

        {mySubmissions.length === 0 ? (
          <p className="px-5 py-10 text-center text-xs text-slate-500">
            Anda belum pernah mengirim bukti transfer QRIS.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {mySubmissions.map((item) => {
              const mLabel =
                CLASS_XII_MONTHS.find((m) => m.id === item.monthId)?.label || item.monthId;
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-900 tabular-nums-mono">
                        {item.kodeReferensi}
                      </span>
                      <span>·</span>
                      <span>{mLabel}</span>
                      <span>·</span>
                      <span>
                        Minggu {item.weekIndices.map((w) => w + 1).join(', ')}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 tabular-nums">
                      {formatRupiah(item.nominal)}
                    </p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Dikirim {formatTanggalJam(item.createdAt)}
                      {item.diverifikasiOleh ? ` · Diperiksa ${item.diverifikasiOleh}` : ''}
                    </p>
                    {item.status === 'Ditolak' && item.alasanPenolakan && (
                      <p className="text-xs font-medium text-red-600">
                        Alasan penolakan: {item.alasanPenolakan}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {item.status === 'Diterima' ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" />
                          Diterima &amp; Lunas
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveReceipt({
                              kodeReferensi: item.kodeReferensi,
                              studentName: item.studentName,
                              studentAbsen: item.studentAbsen,
                              kelas: settings.namaKelas,
                              rincianPembayaran: `${mLabel} · Minggu ${item.weekIndices
                                .map((w) => w + 1)
                                .join(', ')}`,
                              nominal: item.nominal,
                              tanggalVerifikasi: item.tanggalVerifikasi || item.createdAt,
                              bendaharaPengesah:
                                item.diverifikasiOleh || 'CAHAYA SABNAH SAHFITRI',
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white whitespace-nowrap"
                        >
                          <FileCheck2 className="h-3.5 w-3.5" />
                          Lihat Kwitansi
                        </button>
                      </>
                    ) : item.status === 'Ditolak' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600">
                        <XCircle className="h-4 w-4" />
                        Ditolak
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                        <Clock className="h-4 w-4" />
                        Menunggu Verifikasi
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Verified / Lunas Monthly Cash History with Digital E-Receipts */}
      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Riwayat Kas Lunas &amp; Kwitansi Digital (Juli – November 2026)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Klik <strong className="text-slate-700">Lihat Kwitansi</strong> pada bulan yang berstatus lunas/terverifikasi untuk mengunduh atau mencetak struk digital resmi.
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {[...CLASS_XII_MONTHS].reverse().map((m) => {
            const mChecks = getChecklistForMonth(targetStudent, m.id);
            const mHols = getHolidayChecklist(holidayWeeks, m.id);
            const paidWeekNums: number[] = [];
            let activeCount = 0;
            for (let i = 0; i < 4; i++) {
              if (!mHols[i]) {
                activeCount += 1;
                if (mChecks[i]) paidWeekNums.push(i + 1);
              }
            }
            const paidAmt = paidWeekNums.length * settings.nominalPerMinggu;
            const isFullLunas = activeCount > 0 && paidWeekNums.length === activeCount;
            if (paidWeekNums.length === 0) return null;

            const refNo = `KAS-PPLG1-${m.id.replace('-', '')}-${String(
              targetStudent.absen
            ).padStart(2, '0')}`;
            const verifiedDate =
              m.id === '2026-07'
                ? '2026-07-28T15:00:00Z'
                : m.id === '2026-08'
                ? '2026-08-28T15:00:00Z'
                : m.id === '2026-09'
                ? '2026-09-29T15:00:00Z'
                : m.id === '2026-10'
                ? '2026-10-30T15:00:00Z'
                : '2026-11-26T15:00:00Z';
            const bendaharaName =
              m.id === '2026-09'
                ? 'NUR AISYAH MEL SABILA'
                : 'CAHAYA SABNAH SAHFITRI';

            return (
              <div
                key={m.id}
                className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {m.label}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400 tabular-nums-mono">
                      {refNo}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 tabular-nums">
                    Minggu {paidWeekNums.join(', ')} · Terbayar{' '}
                    <strong className="text-slate-900">{formatRupiah(paidAmt)}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      isFullLunas ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isFullLunas ? 'Lunas Terverifikasi' : 'Terbayar Sebagian'}
                  </span>
                  {isFullLunas && (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveReceipt({
                          kodeReferensi: refNo,
                          studentName: targetStudent.nama,
                          studentAbsen: targetStudent.absen,
                          kelas: settings.namaKelas,
                          rincianPembayaran: `${m.label} · Minggu ${paidWeekNums.join(', ')}`,
                          nominal: paidAmt,
                          tanggalVerifikasi: verifiedDate,
                          bendaharaPengesah: bendaharaName,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white whitespace-nowrap"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Lihat Kwitansi
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* QRIS Payment & Upload Modal (Large & Sharp Attached QRIS Image) */}
      {qrisModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto w-full max-w-2xl rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  QRIS Resmi Kas PPLG 1
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Scan kode QR di bawah ini melalui aplikasi e-wallet atau mobile banking, lalu unggah bukti transfernya.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrisModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitProof} className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-12">
              {/* Left: Sharp, Large QRIS Image from centralized localStorage */}
              <div className="md:col-span-6 flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div
                  style={{
                    background: '#FFFFFF',
                    padding: '16px',
                    borderRadius: '8px',
                  }}
                  className="w-full max-w-[300px] border border-slate-200"
                >
                  <img
                    src={effectiveQrisImage}
                    alt="QRIS Resmi Kas PPLG 1"
                    className="h-auto w-full object-contain"
                  />
                </div>
                <p className="mt-2.5 text-center text-[11px] font-medium text-slate-600">
                  {usingCustomQris ? (
                    <>
                      QRIS Resmi Kas{' '}
                      <span className="font-semibold text-slate-900">
                        {settings.namaKelas}
                      </span>
                    </>
                  ) : (
                    <span>
                      Ilustrasi QRIS Default · Hubungi Bendahara jika belum diganti QRIS asli
                    </span>
                  )}
                </p>
              </div>

              {/* Right: Bill Details & Proof Upload */}
              <div className="md:col-span-6 flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Nominal Tagihan</span>
                      <span className="tabular-nums-mono font-medium text-slate-700">
                        {kodeRef}
                      </span>
                    </div>
                    <p className="text-2xl font-bold text-emerald-700 tabular-nums">
                      {formatRupiah(nominalTagihan)}
                    </p>
                    <p className="text-xs text-slate-600">
                      {activeMonth.label} · Minggu{' '}
                      {selectedWeeks.map((w) => w + 1).join(', ')}
                    </p>
                  </div>

                  {uploadError && (
                    <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                      {uploadError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Unggah Bukti Transfer / Screenshot QRIS *
                    </label>
                    <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-slate-300 bg-white px-4 py-4 text-center transition-colors hover:border-emerald-600 hover:bg-emerald-50/30">
                      {compressing ? (
                        <span className="text-xs text-slate-500">
                          Mengompresi gambar...
                        </span>
                      ) : buktiGambar ? (
                        <div className="space-y-2 w-full">
                          <img
                            src={buktiGambar}
                            alt="Preview bukti transfer QRIS"
                            className="mx-auto max-h-32 rounded border border-slate-200 object-contain"
                          />
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                            <ImagePlus className="h-3.5 w-3.5" />
                            Ganti foto bukti transfer
                          </span>
                        </div>
                      ) : (
                        <>
                          <Upload className="h-5 w-5 text-slate-400" />
                          <span className="mt-1.5 text-xs font-medium text-slate-700">
                            Pilih file screenshot bukti bayar
                          </span>
                          <span className="mt-0.5 text-[11px] text-slate-400">
                            JPG/PNG · Otomatis dikompresi ringan
                          </span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Catatan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={catatanSiswa}
                      onChange={(e) => setCatatanSiswa(e.target.value)}
                      placeholder="Contoh: Transfer via DANA a.n. Harits"
                      className="mt-1.5 block w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setQrisModalOpen(false)}
                    className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={compressing}
                    className="rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Kirim Bukti Pembayaran
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Digital E-Receipt (Kwitansi Digital) Modal */}
      {activeReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveReceipt(null)}
        >
          <div
            className="my-auto w-full max-w-md rounded-lg border border-slate-200 bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  Kwitansi Digital Resmi
                </p>
                <h3 className="mt-0.5 text-base font-bold text-slate-900">
                  Kas {activeReceipt.kelas}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded border-2 border-emerald-600 bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold tracking-widest text-emerald-700">
                  LUNAS
                </span>
                <button
                  type="button"
                  onClick={() => setActiveReceipt(null)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 no-print"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-2.5">
                <span className="text-slate-500">Nomor Referensi</span>
                <span className="font-semibold text-slate-900 tabular-nums-mono">
                  {activeReceipt.kodeReferensi}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-2.5">
                <span className="text-slate-500">Nama Siswa</span>
                <span className="font-semibold text-slate-900 text-right">
                  {activeReceipt.studentName} (Absen{' '}
                  {String(activeReceipt.studentAbsen).padStart(2, '0')})
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-2.5">
                <span className="text-slate-500">Kelas</span>
                <span className="font-semibold text-slate-900">
                  {activeReceipt.kelas}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4 border-b border-dashed border-slate-200 pb-2.5">
                <span className="text-slate-500 shrink-0">Rincian Pembayaran</span>
                <span className="font-semibold text-slate-900 text-right">
                  {activeReceipt.rincianPembayaran}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-2.5">
                <span className="text-slate-500">Tanggal Verifikasi</span>
                <span className="font-medium text-slate-800 tabular-nums">
                  {formatTanggalJam(activeReceipt.tanggalVerifikasi)}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-2.5">
                <span className="text-slate-500">Disahkan oleh Bendahara</span>
                <span className="font-semibold text-slate-900 text-right">
                  {activeReceipt.bendaharaPengesah}
                </span>
              </div>

              <div className="rounded-md border border-emerald-200 bg-emerald-50/70 p-3.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-900">
                  Total Nominal Sah
                </span>
                <span className="text-lg font-bold text-emerald-700 tabular-nums">
                  {formatRupiah(activeReceipt.nominal)}
                </span>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Cetak Struk
              </button>
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
