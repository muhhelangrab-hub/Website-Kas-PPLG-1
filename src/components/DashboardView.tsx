import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  CalendarOff,
  CheckCircle2,
  Clock,
  Eye,
  FileImage,
  FileText,
  History,
  MessageSquare,
  QrCode,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  Wallet,
} from 'lucide-react';
import {
  AuditLogEntry,
  FeedbackPost,
  KasSettings,
  MonthId,
  NavTab,
  QrisSubmission,
  Student,
  Transaction,
  UserAccount,
  WeeklyChecklist,
} from '../types/kas';
import { formatRupiah, formatTanggal } from '../utils/format';
import {
  compressImageToDataUrl,
  DEFAULT_QRIS_DATA_URL,
} from '../utils/imageCompress';
import {
  CLASS_XII_MONTHS,
  getChecklistForMonth,
  getHolidayChecklist,
  getMonthArrearsAmount,
  getMonthPaidAmount,
  getMonthTargetAmount,
  getMonthlyPaymentStatus,
} from '../utils/months';

interface DashboardViewProps {
  currentUser: UserAccount;
  students: Student[];
  transactions: Transaction[];
  holidayWeeks: Record<MonthId, WeeklyChecklist>;
  qrisSubmissions: QrisSubmission[];
  qrisImage: string | null;
  feedbacks: FeedbackPost[];
  auditLogs: AuditLogEntry[];
  settings: KasSettings;
  onNavigate: (tab: NavTab) => void;
  onSelectTransaction: (trx: Transaction) => void;
  onUpdateQrisImage: (base64: string | null) => void;
}

export function DashboardView({
  currentUser,
  students,
  transactions,
  holidayWeeks,
  qrisSubmissions,
  qrisImage,
  feedbacks,
  auditLogs,
  settings,
  onNavigate,
  onSelectTransaction,
  onUpdateQrisImage,
}: DashboardViewProps) {
  const [hoveredMonthId, setHoveredMonthId] = useState<MonthId | null>(null);
  const [qrisUploading, setQrisUploading] = useState(false);
  const [qrisUploadError, setQrisUploadError] = useState('');

  const handleQrisImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQrisUploadError('');
    setQrisUploading(true);
    try {
      const compressedBase64 = await compressImageToDataUrl(file, 500, 0.8);
      onUpdateQrisImage(compressedBase64);
    } catch (err) {
      setQrisUploadError(
        err instanceof Error ? err.message : 'Gagal memproses gambar QRIS.'
      );
    } finally {
      setQrisUploading(false);
      e.target.value = '';
    }
  };

  const canVerifyQris =
    currentUser.role === 'bendahara' || currentUser.role === 'ketua_kelas';

  const activeMonth = useMemo(
    () =>
      CLASS_XII_MONTHS.find((m) => m.id === settings.bulanAktifId) ||
      CLASS_XII_MONTHS[CLASS_XII_MONTHS.length - 1],
    [settings.bulanAktifId]
  );

  const financials = useMemo(() => {
    let pemasukan = 0;
    let pengeluaran = 0;
    for (const t of transactions) {
      if (t.jenis === 'pemasukan') pemasukan += t.nominal;
      else pengeluaran += t.nominal;
    }
    return {
      pemasukan,
      pengeluaran,
      saldo: pemasukan - pengeluaran,
    };
  }, [transactions]);

  const pendingQrisList = useMemo(
    () => qrisSubmissions.filter((q) => q.status === 'Menunggu Verifikasi'),
    [qrisSubmissions]
  );

  const activeMonthHolidays = useMemo(
    () => getHolidayChecklist(holidayWeeks, activeMonth.id),
    [holidayWeeks, activeMonth.id]
  );

  const monthStats = useMemo(() => {
    const total = students.length;
    if (total === 0) {
      return {
        lunasCount: 0,
        menungguCount: 0,
        kurangCount: 0,
        belumCount: 0,
        lunasPct: 0,
        weeklyCounts: [0, 0, 0, 0],
        incompleteStudents: [] as Student[],
      };
    }

    let lunasCount = 0;
    let menungguCount = 0;
    let kurangCount = 0;
    let belumCount = 0;
    const weeklyCounts = [0, 0, 0, 0];
    const incompleteStudents: Student[] = [];

    for (const stu of students) {
      const checks = getChecklistForMonth(stu, activeMonth.id);
      checks.forEach((paid, idx) => {
        if (paid && !activeMonthHolidays[idx]) weeklyCounts[idx] += 1;
      });
      const status = getMonthlyPaymentStatus(
        stu,
        activeMonth.id,
        holidayWeeks,
        qrisSubmissions
      );
      if (status === 'Lunas') {
        lunasCount += 1;
      } else {
        incompleteStudents.push(stu);
        if (status === 'Menunggu Verifikasi') menungguCount += 1;
        else if (status === 'Kurang') kurangCount += 1;
        else belumCount += 1;
      }
    }

    return {
      lunasCount,
      menungguCount,
      kurangCount,
      belumCount,
      lunasPct: Math.round((lunasCount / total) * 100),
      weeklyCounts,
      incompleteStudents,
    };
  }, [students, activeMonth.id, activeMonthHolidays, holidayWeeks, qrisSubmissions]);

  // Personal status for Siswa / Student Officers
  const personalStudent = useMemo(() => {
    if (!currentUser.studentId) return undefined;
    return students.find((s) => s.id === currentUser.studentId);
  }, [currentUser.studentId, students]);

  const personalMonthSummary = useMemo(() => {
    if (!personalStudent) return null;
    const checks = getChecklistForMonth(personalStudent, activeMonth.id);
    const paidAmount = getMonthPaidAmount(
      personalStudent,
      activeMonth.id,
      settings.nominalPerMinggu,
      holidayWeeks
    );
    const arrearsAmount = getMonthArrearsAmount(
      personalStudent,
      activeMonth.id,
      holidayWeeks,
      settings.nominalPerMinggu
    );
    const status = getMonthlyPaymentStatus(
      personalStudent,
      activeMonth.id,
      holidayWeeks,
      qrisSubmissions
    );
    return {
      checks,
      paidAmount,
      arrearsAmount,
      status,
    };
  }, [
    personalStudent,
    activeMonth.id,
    settings.nominalPerMinggu,
    holidayWeeks,
    qrisSubmissions,
  ]);

  // Cumulative July - November 2026 Progress for Personal Student Card
  const personalCumulative = useMemo(() => {
    if (!personalStudent) return null;
    let totalPaid = 0;
    let totalTarget = 0;
    const kurangDetails: string[] = [];

    for (const m of CLASS_XII_MONTHS) {
      const mPaid = getMonthPaidAmount(
        personalStudent,
        m.id,
        settings.nominalPerMinggu,
        holidayWeeks
      );
      const mTarget = getMonthTargetAmount(
        holidayWeeks,
        m.id,
        settings.nominalPerMinggu
      );
      totalPaid += mPaid;
      totalTarget += mTarget;

      const mArrears = getMonthArrearsAmount(
        personalStudent,
        m.id,
        holidayWeeks,
        settings.nominalPerMinggu
      );
      if (mArrears > 0) {
        const missingWeeks = Math.round(mArrears / settings.nominalPerMinggu);
        const monthOnly = m.label.split(' ')[0];
        kurangDetails.push(`Kurang ${missingWeeks} Minggu di Bulan ${monthOnly}`);
      }
    }

    const progressPct =
      totalTarget > 0 ? Math.min(100, Math.round((totalPaid / totalTarget) * 100)) : 100;

    return {
      totalPaid,
      totalTarget,
      progressPct,
      statusSummary:
        kurangDetails.length === 0
          ? 'Lunas Penuh (Juli – November 2026)'
          : kurangDetails.join(', '),
    };
  }, [personalStudent, settings.nominalPerMinggu, holidayWeeks]);

  // Monthly cashflow chart data across Juli - November 2026
  const monthlyCashflow = useMemo(() => {
    const items = CLASS_XII_MONTHS.map((m) => {
      let masuk = 0;
      let keluar = 0;
      for (const t of transactions) {
        if (t.monthId === m.id) {
          if (t.jenis === 'pemasukan') masuk += t.nominal;
          else keluar += t.nominal;
        }
      }
      return {
        month: m,
        masuk,
        keluar,
        selisih: masuk - keluar,
      };
    });
    const maxVal = Math.max(
      100000,
      ...items.map((item) => Math.max(item.masuk, item.keluar))
    );
    return { items, maxVal };
  }, [transactions]);

  // Expense distribution by category
  const expenseCategories = useMemo(() => {
    const map = new Map<string, number>();
    let totalExp = 0;
    for (const t of transactions) {
      if (t.jenis === 'pengeluaran') {
        totalExp += t.nominal;
        map.set(t.kategori, (map.get(t.kategori) || 0) + t.nominal);
      }
    }
    return Array.from(map.entries())
      .map(([kategori, total]) => ({
        kategori,
        total,
        persen: totalExp > 0 ? Math.round((total / totalExp) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [transactions]);

  const recentTransactions = useMemo(
    () =>
      [...transactions]
        .sort(
          (a, b) =>
            b.tanggal.localeCompare(a.tanggal) || b.createdAt.localeCompare(a.createdAt)
        )
        .slice(0, 6),
    [transactions]
  );

  const openFeedbackCount = feedbacks.filter(
    (f) => f.moderationStatus === 'Disetujui' && f.status !== 'Selesai'
  ).length;

  const hoveredChartItem = hoveredMonthId
    ? monthlyCashflow.items.find((i) => i.month.id === hoveredMonthId) || null
    : null;

  return (
    <div className="space-y-6">
      {/* Wali Kelas Read-Only Executive Banner */}
      {currentUser.role === 'wali_kelas' && (
        <div className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <BookOpen className="h-4 w-4 text-slate-900" />
              <span>Monitoring Wali Kelas · Mode Hanya Lihat (Read-Only)</span>
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              Selamat datang, {currentUser.nama}
            </h2>
            <p className="text-xs leading-relaxed text-slate-600">
              Pada bulan berjalan{' '}
              <span className="font-semibold text-slate-900">{activeMonth.label}</span>, sebanyak{' '}
              <span className="font-semibold text-emerald-700 tabular-nums">
                {monthStats.lunasCount} siswa Lunas
              </span>
              , {monthStats.menungguCount} menunggu verifikasi QRIS, {monthStats.kurangCount}{' '}
              kurang, dan {monthStats.belumCount} belum bayar. Juli–Oktober 2026 tercatat 100% lunas.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('audit_log')}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <History className="h-3.5 w-3.5" />
              Log Aktivitas ({auditLogs.length})
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cetak')}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" />
              Laporan Resmi
            </button>
          </div>
        </div>
      )}

      {/* Pending QRIS Verification Banner for Bendahara & Ketua Kelas */}
      {canVerifyQris && pendingQrisList.length > 0 && (
        <div className="flex flex-col justify-between gap-4 rounded-lg border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {pendingQrisList.length} Bukti Pembayaran QRIS Menunggu Verifikasi
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Periksa bukti transfer dari siswa agar checklist kas dan saldo masuk otomatis diperbarui.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('verifikasi_qris')}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Buka Verifikasi QRIS
          </button>
        </div>
      )}

      {/* Pengaturan QRIS Kelas Card for Bendahara & Ketua Kelas */}
      {canVerifyQris && (
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-2.5 flex-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <QrCode className="h-4 w-4" />
                <span>Pengaturan QRIS Kelas</span>
              </div>
              <h2 className="text-base font-semibold text-slate-900">
                Gambar QRIS Pembayaran Kas XII PPLG 1
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 max-w-xl">
                Sumber data QRIS tersimpan terpusat di perangkat (<span className="font-mono text-[11px] text-slate-700">kas_pplg1_qris</span>). Unggah foto QRIS asli agar otomatis diperkecil proporsional (lebar maks. 500px, kualitas 0.8) dan langsung ter-update di halaman &amp; modal <strong className="text-slate-800">Bayar Kas QRIS</strong> seluruh siswa.
              </p>

              {qrisUploadError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {qrisUploadError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap">
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {qrisUploading
                      ? 'Mengompresi QRIS...'
                      : 'Ganti / Upload Gambar QRIS Asli'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleQrisImageUpload}
                    disabled={qrisUploading}
                    className="sr-only"
                  />
                </label>

                {qrisImage && (
                  <button
                    type="button"
                    onClick={() => onUpdateQrisImage(null)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Kembalikan Default
                  </button>
                )}

                <span className="text-[11px] text-slate-500 tabular-nums">
                  {qrisImage
                    ? `QRIS Asli aktif tersimpan (~${Math.max(
                        1,
                        Math.round((qrisImage.length * 0.75) / 1024)
                      )} KB)`
                    : 'Menggunakan ilustrasi QRIS default (belum upload QRIS asli)'}
                </span>
              </div>
            </div>

            {/* Active QRIS Preview */}
            <div className="shrink-0 flex flex-col items-center">
              <div
                style={{ background: '#FFFFFF', padding: '12px', borderRadius: '8px' }}
                className="border border-slate-200 flex flex-col items-center"
              >
                <img
                  src={qrisImage || DEFAULT_QRIS_DATA_URL}
                  alt="Preview QRIS Aktif Kas PPLG 1"
                  className="h-40 w-40 object-contain"
                />
                <span
                  className={`mt-1.5 text-[11px] font-medium ${
                    qrisImage ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {qrisImage ? 'QRIS Asli Aktif' : 'Ilustrasi Default'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Personal Monthly & Cumulative (Juli–November 2026) Status Card */}
      {personalStudent && personalMonthSummary && personalCumulative && (
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div className="space-y-1.5 flex-1">
              <p className="text-xs font-medium text-slate-500">
                Kartu Status Kas Pribadi · Absen {String(personalStudent.absen).padStart(2, '0')} · Juli–November 2026
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-base font-bold text-slate-900">
                  {personalStudent.nama}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${
                    personalMonthSummary.status === 'Lunas'
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {personalMonthSummary.status === 'Lunas' ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {activeMonth.label}: Lunas
                    </>
                  ) : (
                    <>
                      <Clock className="h-3.5 w-3.5" />
                      {activeMonth.label}: {personalMonthSummary.status}
                    </>
                  )}
                </span>
              </div>

              <p className="text-sm font-semibold text-slate-800 tabular-nums">
                Total Terbayar:{' '}
                <span className="text-emerald-700">
                  {formatRupiah(personalCumulative.totalPaid)}
                </span>{' '}
                / {formatRupiah(personalCumulative.totalTarget)} —{' '}
                <span
                  className={
                    personalCumulative.progressPct === 100
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }
                >
                  {personalCumulative.statusSummary}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {personalMonthSummary.arrearsAmount > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('bayar_qris')}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-700 whitespace-nowrap"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  Bayar via QRIS
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('bayar_qris')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <FileText className="h-3.5 w-3.5" />
                Kwitansi Saya
              </button>
              <button
                type="button"
                onClick={() => onNavigate('pembayaran')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Users className="h-3.5 w-3.5" />
                Checklist Kas
              </button>
              <button
                type="button"
                onClick={() => onNavigate('forum')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Forum ({openFeedbackCount})
              </button>
            </div>
          </div>

          {/* Emerald Cumulative Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-500">
                Progres Kelunasan Semester Ganjil (Jul–Nov 2026)
              </span>
              <span className="font-bold text-emerald-700 tabular-nums">
                {personalCumulative.progressPct}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${personalCumulative.progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="text-[11px] font-medium text-slate-500 mr-1">
              Rincian {activeMonth.label}:
            </span>
            {personalMonthSummary.checks.map((paid, idx) => {
              const isHoliday = activeMonthHolidays[idx];
              return (
                <span
                  key={idx}
                  className={`rounded border px-2 py-0.5 text-[11px] font-medium tabular-nums ${
                    isHoliday
                      ? 'border-slate-200 bg-slate-100 text-slate-500'
                      : paid
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  M{idx + 1}: {isHoliday ? 'Libur' : paid ? 'Lunas' : 'Belum'}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Saldo Kas</span>
            <Wallet className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatRupiah(financials.saldo)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">Dana bersih tersedia saat ini</p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Pemasukan</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tracking-tight text-emerald-700 tabular-nums">
            {formatRupiah(financials.pemasukan)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {transactions.filter((t) => t.jenis === 'pemasukan').length} transaksi masuk (Jul–Nov 2026)
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Pengeluaran</span>
            <ArrowDownRight className="h-4 w-4 text-red-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatRupiah(financials.pengeluaran)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {transactions.filter((t) => t.jenis === 'pengeluaran').length} pengeluaran berbukti nota
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Lunas Penuh ({activeMonth.shortLabel})
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {monthStats.lunasPct}%
            </p>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              ({monthStats.lunasCount}/{students.length} siswa)
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${monthStats.lunasPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Cashflow SVG Chart (Jul-Nov 2026) & Weekly Progress */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Monthly Cashflow Interactive SVG Bar Chart */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Arus Kas Kelas XII PPLG 1 (Juli – November 2026)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Perbandingan pemasukan dan pengeluaran bulanan semester ganjil
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
                Pemasukan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-800" />
                Pengeluaran
              </span>
            </div>
          </div>

          <div className="mt-4">
            {/* Hover Info Strip */}
            <div className="mb-3 flex min-h-[28px] items-center justify-between rounded-md bg-slate-50 px-3 py-1.5 text-xs">
              {hoveredChartItem ? (
                <>
                  <span className="font-semibold text-slate-900">
                    {hoveredChartItem.month.label}
                  </span>
                  <div className="flex flex-wrap items-center gap-4 tabular-nums">
                    <span className="text-emerald-700 font-medium">
                      Masuk: {formatRupiah(hoveredChartItem.masuk)}
                    </span>
                    <span className="text-slate-700 font-medium">
                      Keluar: {formatRupiah(hoveredChartItem.keluar)}
                    </span>
                    <span className="font-semibold text-slate-900">
                      Surplus: {formatRupiah(hoveredChartItem.selisih)}
                    </span>
                  </div>
                </>
              ) : (
                <span className="text-slate-500">
                  Arahkan kursor ke batang bulan untuk melihat rincian pemasukan & pengeluaran.
                </span>
              )}
            </div>

            <svg
              viewBox="0 0 560 190"
              className="w-full h-48 overflow-visible"
              role="img"
              aria-label="Grafik Arus Kas Juli hingga November 2026"
            >
              {/* Horizontal Guide Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = 155 - ratio * 130;
                return (
                  <g key={ratio}>
                    <line
                      x1="48"
                      y1={y}
                      x2="548"
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray={ratio === 0 ? undefined : '3 3'}
                      strokeWidth="1"
                    />
                    <text
                      x="42"
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-400 text-[9px] tabular-nums"
                    >
                      {ratio === 0
                        ? '0'
                        : `${Math.round((monthlyCashflow.maxVal * ratio) / 1000)}rb`}
                    </text>
                  </g>
                );
              })}

              {/* Bars per Month */}
              {monthlyCashflow.items.map((item, idx) => {
                const groupX = 68 + idx * 96;
                const hMasuk = Math.max(
                  3,
                  (item.masuk / monthlyCashflow.maxVal) * 130
                );
                const hKeluar = Math.max(
                  3,
                  (item.keluar / monthlyCashflow.maxVal) * 130
                );
                const isHovered = hoveredMonthId === item.month.id;

                return (
                  <g
                    key={item.month.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredMonthId(item.month.id)}
                    onMouseLeave={() => setHoveredMonthId(null)}
                  >
                    {isHovered && (
                      <rect
                        x={groupX - 8}
                        y={18}
                        width={68}
                        height={145}
                        rx={6}
                        fill="#F8FAFC"
                      />
                    )}
                    {/* Pemasukan bar */}
                    <rect
                      x={groupX}
                      y={155 - hMasuk}
                      width={24}
                      height={hMasuk}
                      rx={3}
                      fill={isHovered ? '#047857' : '#059669'}
                    />
                    {/* Pengeluaran bar */}
                    <rect
                      x={groupX + 28}
                      y={155 - hKeluar}
                      width={24}
                      height={hKeluar}
                      rx={3}
                      fill={isHovered ? '#020617' : '#1E293B'}
                    />
                    <text
                      x={groupX + 26}
                      y={174}
                      textAnchor="middle"
                      className={`text-[11px] font-medium ${
                        isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-600'
                      }`}
                    >
                      {item.month.shortLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Expense Breakdown */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Distribusi Pengeluaran Kas
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Alokasi penggunaan dana kelas berdasarkan kategori
            </p>
          </div>

          {expenseCategories.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              Belum ada data pengeluaran yang tercatat.
            </p>
          ) : (
            <div className="mt-4 space-y-3.5">
              {expenseCategories.map((item) => (
                <div key={item.kategori} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-700 truncate">
                      {item.kategori}
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatRupiah(item.total)}{' '}
                      <span className="font-normal text-slate-400">({item.persen}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full bg-slate-800"
                      style={{ width: `${item.persen}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Weekly Progress for Active Month */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Realisasi Iuran Mingguan · {activeMonth.label}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Rincian kelunasan 4 minggu ({formatRupiah(settings.nominalPerMinggu)}/minggu aktif)
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pembayaran')}
            className="text-xs font-semibold text-emerald-700 hover:underline whitespace-nowrap"
          >
            Buka Checklist Kas
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {monthStats.weeklyCounts.map((paidCount, idx) => {
            const isHoliday = activeMonthHolidays[idx];
            const pct =
              !isHoliday && students.length > 0
                ? Math.round((paidCount / students.length) * 100)
                : 0;
            const collected = isHoliday ? 0 : paidCount * settings.nominalPerMinggu;

            return (
              <div
                key={idx}
                className={`rounded-md border p-3.5 space-y-2 ${
                  isHoliday
                    ? 'border-slate-200 bg-slate-100/80'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">Minggu {idx + 1}</span>
                  {isHoliday ? (
                    <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                      <CalendarOff className="h-3 w-3" />
                      Libur
                    </span>
                  ) : (
                    <span className="font-medium text-emerald-700 tabular-nums">{pct}%</span>
                  )}
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full ${isHoliday ? 'bg-slate-400' : 'bg-emerald-600'}`}
                    style={{ width: isHoliday ? '100%' : `${pct}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-600 tabular-nums">
                  {isHoliday ? (
                    <p className="font-medium text-slate-500">Tidak dihitung tagihan</p>
                  ) : (
                    <>
                      <p className="font-semibold text-slate-900">{formatRupiah(collected)}</p>
                      <p>
                        {paidCount}/{students.length} siswa
                      </p>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-Column Split: Recent Transactions & Incomplete Students */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Riwayat Transaksi Terbaru
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Klik transaksi untuk melihat rincian dan bukti nota pengeluaran
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transaksi')}
              className="text-xs font-semibold text-emerald-700 hover:underline whitespace-nowrap"
            >
              Lihat Semua
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentTransactions.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-slate-500">
                Belum ada transaksi tercatat.
              </p>
            ) : (
              recentTransactions.map((trx) => {
                const isMasuk = trx.jenis === 'pemasukan';
                return (
                  <button
                    key={trx.id}
                    type="button"
                    onClick={() => onSelectTransaction(trx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-3 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {trx.judul}
                        </p>
                        {trx.fotoNota && (
                          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 shrink-0">
                            <FileImage className="h-2.5 w-2.5" />
                            Nota
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {formatTanggal(trx.tanggal)} · {trx.kategori} · {trx.penanggungJawab}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`text-sm font-semibold tabular-nums ${
                          isMasuk ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {isMasuk ? '+' : '-'}
                        {formatRupiah(trx.nominal)}
                      </span>
                      <Eye className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Belum Lunas ({activeMonth.label})
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {monthStats.incompleteStudents.length} siswa berstatus Kurang, Menunggu QRIS, atau Belum Bayar
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pembayaran')}
              className="text-xs font-semibold text-emerald-700 hover:underline whitespace-nowrap"
            >
              Kelola Kas
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {monthStats.incompleteStudents.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600" />
                <p className="mt-2 text-sm font-medium text-slate-900">
                  Seluruh Siswa Lunas Penuh
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  100% anggota telah melunasi tagihan aktif {activeMonth.label}.
                </p>
              </div>
            ) : (
              monthStats.incompleteStudents.map((stu) => {
                const totalTagihanBulanIni = getMonthTargetAmount(
                  holidayWeeks,
                  activeMonth.id,
                  settings.nominalPerMinggu
                );
                const totalSudahDibayar = getMonthPaidAmount(
                  stu,
                  activeMonth.id,
                  settings.nominalPerMinggu,
                  holidayWeeks
                );
                const sisaKurang = Math.max(
                  0,
                  totalTagihanBulanIni - totalSudahDibayar
                );
                const status = getMonthlyPaymentStatus(
                  stu,
                  activeMonth.id,
                  holidayWeeks,
                  qrisSubmissions
                );
                const pendingQrisTotal =
                  status === 'Menunggu Verifikasi'
                    ? qrisSubmissions
                        .filter(
                          (q) =>
                            q.studentId === stu.id &&
                            q.monthId === activeMonth.id &&
                            q.status === 'Menunggu Verifikasi'
                        )
                        .reduce((sum, q) => sum + q.nominal, 0)
                    : 0;

                return (
                  <div
                    key={stu.id}
                    className="flex items-center justify-between gap-3 px-5 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        <span className="mr-2 text-xs text-slate-400 tabular-nums">
                          {String(stu.absen).padStart(2, '0')}
                        </span>
                        {stu.nama}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      {status === 'Menunggu Verifikasi' ? (
                        <div className="leading-tight">
                          <span className="block text-xs font-semibold text-amber-700 tabular-nums">
                            Menunggu QRIS
                          </span>
                          {pendingQrisTotal > 0 && (
                            <span className="block mt-0.5 text-[11px] text-slate-500 tabular-nums">
                              (Ajuan {formatRupiah(pendingQrisTotal)})
                            </span>
                          )}
                        </div>
                      ) : totalSudahDibayar > 0 && sisaKurang > 0 ? (
                        <div className="leading-tight">
                          <span className="block text-xs font-semibold text-amber-700 tabular-nums">
                            Kurang {formatRupiah(sisaKurang)}
                          </span>
                          <span className="block mt-0.5 text-[11px] text-slate-500 tabular-nums">
                            (Sudah bayar {formatRupiah(totalSudahDibayar)})
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-red-600 tabular-nums">
                          Belum Bayar (Kurang {formatRupiah(totalTagihanBulanIni)})
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
