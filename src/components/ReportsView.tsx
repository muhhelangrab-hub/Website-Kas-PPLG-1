import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import {
  KasSettings,
  MonthId,
  QrisSubmission,
  Student,
  Transaction,
  WeeklyChecklist,
} from '../types/kas';
import {
  exportMonthlyStudentsToCSV,
  exportTransactionsToCSV,
  formatRupiah,
  formatTanggal,
  formatTanggalLengkap,
} from '../utils/format';
import {
  CLASS_XII_MONTHS,
  getChecklistForMonth,
  getHolidayChecklist,
  getMonthPaidAmount,
  getMonthTargetAmount,
  getMonthlyPaymentStatus,
} from '../utils/months';

interface ReportsViewProps {
  students: Student[];
  transactions: Transaction[];
  holidayWeeks: Record<MonthId, WeeklyChecklist>;
  qrisSubmissions: QrisSubmission[];
  settings: KasSettings;
}

export function ReportsView({
  students,
  transactions,
  holidayWeeks,
  qrisSubmissions,
  settings,
}: ReportsViewProps) {
  const [reportMonthId, setReportMonthId] = useState(settings.bulanAktifId);

  const selectedMonth = useMemo(
    () =>
      CLASS_XII_MONTHS.find((m) => m.id === reportMonthId) ||
      CLASS_XII_MONTHS[CLASS_XII_MONTHS.length - 1],
    [reportMonthId]
  );

  const holidaysForSelected = useMemo(
    () => getHolidayChecklist(holidayWeeks, selectedMonth.id),
    [holidayWeeks, selectedMonth.id]
  );

  const monthTargetPerStudent = useMemo(
    () =>
      getMonthTargetAmount(holidayWeeks, selectedMonth.id, settings.nominalPerMinggu),
    [holidayWeeks, selectedMonth.id, settings.nominalPerMinggu]
  );

  const summary = useMemo(() => {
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

  const weeklySummaryForMonth = useMemo(() => {
    return [0, 1, 2, 3].map((weekIdx) => {
      const isHoliday = holidaysForSelected[weekIdx];
      const paidCount = isHoliday
        ? 0
        : students.filter((s) => getChecklistForMonth(s, selectedMonth.id)[weekIdx]).length;
      const total = students.length;
      return {
        label: `Minggu ${weekIdx + 1}`,
        isHoliday,
        paidCount,
        unpaidCount: isHoliday ? 0 : total - paidCount,
        pct: !isHoliday && total > 0 ? Math.round((paidCount / total) * 100) : 0,
        collected: isHoliday ? 0 : paidCount * settings.nominalPerMinggu,
      };
    });
  }, [students, selectedMonth.id, holidaysForSelected, settings.nominalPerMinggu]);

  const studentStatusBreakdown = useMemo(() => {
    let lunas = 0;
    let menunggu = 0;
    let kurang = 0;
    let belum = 0;
    let totalMonthCollected = 0;
    for (const s of students) {
      totalMonthCollected += getMonthPaidAmount(
        s,
        selectedMonth.id,
        settings.nominalPerMinggu,
        holidayWeeks
      );
      const st = getMonthlyPaymentStatus(
        s,
        selectedMonth.id,
        holidayWeeks,
        qrisSubmissions
      );
      if (st === 'Lunas') lunas += 1;
      else if (st === 'Menunggu Verifikasi') menunggu += 1;
      else if (st === 'Kurang') kurang += 1;
      else belum += 1;
    }
    return { lunas, menunggu, kurang, belum, totalMonthCollected };
  }, [
    students,
    selectedMonth.id,
    settings.nominalPerMinggu,
    holidayWeeks,
    qrisSubmissions,
  ]);

  const sortedTransactions = useMemo(
    () =>
      [...transactions].sort(
        (a, b) => a.tanggal.localeCompare(b.tanggal) || a.createdAt.localeCompare(b.createdAt)
      ),
    [transactions]
  );

  const bendaharaNames = useMemo(() => {
    const list = students.filter((s) => s.role === 'bendahara').map((s) => s.nama);
    return list.length > 0 ? list : ['CAHAYA SABNAH SAHFITRI', 'NUR AISYAH MEL SABILA'];
  }, [students]);

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center no-print">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Cetak & Ekspor Laporan Keuangan {settings.namaKelas}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Laporan resmi transparan untuk Wali Kelas, Pengurus, dan seluruh Siswa PPLG 1 (Juli–November 2026).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={reportMonthId}
            onChange={(e) => setReportMonthId(e.target.value)}
            aria-label="Pilih bulan rekap laporan"
            className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
          >
            {[...CLASS_XII_MONTHS].reverse().map((m) => (
              <option key={m.id} value={m.id}>
                {m.label} (Kls {m.tingkat})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() =>
              exportTransactionsToCSV(
                sortedTransactions,
                `laporan-buku-kas-pplg1-${todayIso}.csv`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            CSV Transaksi
          </button>

          <button
            type="button"
            onClick={() =>
              exportMonthlyStudentsToCSV(
                students,
                selectedMonth,
                holidayWeeks,
                qrisSubmissions,
                settings.nominalPerMinggu,
                `rekap-siswa-${selectedMonth.id}.csv`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            CSV Siswa ({selectedMonth.shortLabel})
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak PDF
          </button>
        </div>
      </div>

      {/* Printable Official Document */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 space-y-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wide text-emerald-700">
              Laporan Resmi Transparansi Keuangan Kelas
            </p>
            <h1 className="mt-1 text-xl font-bold text-slate-900">
              Kas {settings.namaKelas} · {selectedMonth.label}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Wali Kelas: {settings.waliKelas} · Ketua Kelas: {settings.ketuaKelas} ·{' '}
              {students.length} Siswa · Target Aktif {formatRupiah(monthTargetPerStudent)}/bulan
            </p>
          </div>
          <div className="text-left sm:text-right text-xs text-slate-500">
            <p>Tanggal Cetak</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {formatTanggalLengkap(todayIso)}
            </p>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-1 gap-4 border-b border-slate-200 pb-6 sm:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Total Pemasukan Kas</p>
            <p className="mt-1 text-lg font-bold text-emerald-700 tabular-nums">
              {formatRupiah(summary.pemasukan)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Pengeluaran Kas</p>
            <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
              {formatRupiah(summary.pengeluaran)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Saldo Kas Akhir</p>
            <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
              {formatRupiah(summary.saldo)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Status {selectedMonth.shortLabel}</p>
            <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
              {studentStatusBreakdown.lunas} Lunas · {studentStatusBreakdown.kurang} Kurang ·{' '}
              {studentStatusBreakdown.belum + studentStatusBreakdown.menunggu} Belum/Proses
            </p>
          </div>
        </div>

        {/* Monthly Weekly Compliance Table */}
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Rekapitulasi Mingguan · {selectedMonth.label}
          </h3>
          <div className="mt-3 overflow-x-auto rounded-md border border-slate-200">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <th className="px-4 py-2.5">Minggu Ke-</th>
                  <th className="px-4 py-2.5 text-right">Siswa Lunas</th>
                  <th className="px-4 py-2.5 text-right">Belum Bayar</th>
                  <th className="px-4 py-2.5 text-right">Persentase</th>
                  <th className="px-4 py-2.5 text-right">Terkumpul</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {weeklySummaryForMonth.map((row) => (
                  <tr key={row.label} className={row.isHoliday ? 'bg-slate-50/70' : ''}>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {row.label}{' '}
                      {row.isHoliday ? (
                        <span className="text-slate-500">(Minggu Libur)</span>
                      ) : (
                        `(${formatRupiah(settings.nominalPerMinggu)})`
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-emerald-700 tabular-nums">
                      {row.isHoliday ? '-' : `${row.paidCount} siswa`}
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-600 tabular-nums">
                      {row.isHoliday ? '-' : `${row.unpaidCount} siswa`}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                      {row.isHoliday ? 'Libur' : `${row.pct}%`}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                      {row.isHoliday ? 'Rp 0' : formatRupiah(row.collected)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={4} className="px-4 py-2.5 text-right">
                    Total Iuran Terkumpul ({selectedMonth.label})
                  </td>
                  <td className="px-4 py-2.5 text-right text-emerald-700 tabular-nums">
                    {formatRupiah(studentStatusBreakdown.totalMonthCollected)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Full Ledger Table */}
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Rincian Buku Kas Umum ({sortedTransactions.length} Transaksi)
          </h3>
          <div className="mt-3 overflow-x-auto rounded-md border border-slate-200">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <th className="px-4 py-2.5">Tanggal</th>
                  <th className="px-4 py-2.5">Uraian & Bukti</th>
                  <th className="px-4 py-2.5">Kategori</th>
                  <th className="px-4 py-2.5 text-right">Masuk</th>
                  <th className="px-4 py-2.5 text-right">Keluar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedTransactions.map((trx) => (
                  <tr key={trx.id}>
                    <td className="px-4 py-2.5 text-slate-600 tabular-nums whitespace-nowrap">
                      {formatTanggal(trx.tanggal)}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-slate-900">{trx.judul}</p>
                      <p className="text-[11px] text-slate-500">
                        {trx.keterangan}
                        {trx.buktiCatatan ? ` (${trx.buktiCatatan})` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                      {trx.kategori}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-emerald-700 tabular-nums whitespace-nowrap">
                      {trx.jenis === 'pemasukan' ? formatRupiah(trx.nominal) : '-'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {trx.jenis === 'pengeluaran' ? formatRupiah(trx.nominal) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={3} className="px-4 py-3 text-right">
                    Total Keseluruhan
                  </td>
                  <td className="px-4 py-3 text-right text-emerald-700 tabular-nums whitespace-nowrap">
                    {formatRupiah(summary.pemasukan)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-900 tabular-nums whitespace-nowrap">
                    {formatRupiah(summary.pengeluaran)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Sign-off Block */}
        <div className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-8 text-xs text-slate-600 sm:grid-cols-3">
          <div>
            <p>Mengetahui,</p>
            <p className="font-semibold text-slate-900">Wali Kelas {settings.namaKelas}</p>
            <div className="mt-12 border-b border-slate-300 w-44" />
            <p className="mt-1.5 font-semibold text-slate-900">{settings.waliKelas}</p>
          </div>
          <div>
            <p>Disetujui oleh,</p>
            <p className="font-semibold text-slate-900">Ketua Kelas {settings.namaKelas}</p>
            <div className="mt-12 border-b border-slate-300 w-44" />
            <p className="mt-1.5 font-semibold text-slate-900">{settings.ketuaKelas}</p>
          </div>
          <div>
            <p>Disusun oleh,</p>
            <p className="font-semibold text-slate-900">Bendahara Kelas</p>
            <div className="mt-12 border-b border-slate-300 w-44" />
            <p className="mt-1.5 font-semibold text-slate-900">
              {bendaharaNames.join(' & ')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
