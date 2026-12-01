import {
  MonthId,
  MonthPeriod,
  QrisSubmission,
  Student,
  Transaction,
  UserRole,
  WeeklyChecklist,
} from '../types/kas';
import {
  getMonthArrearsAmount,
  getMonthPaidAmount,
  getMonthlyPaymentStatus,
} from './months';

export function formatRupiah(nominal: number): string {
  const absVal = Math.abs(Math.round(nominal));
  const formatted = new Intl.NumberFormat('id-ID').format(absVal);
  return nominal < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatTanggal(isoDate: string): string {
  if (!isoDate) return '-';
  const date = new Date(isoDate + (isoDate.length === 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatTanggalJam(isoDateTime: string): string {
  if (!isoDateTime) return '-';
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return isoDateTime;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatTanggalLengkap(isoDate: string): string {
  if (!isoDate) return '-';
  const date = new Date(isoDate + (isoDate.length === 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'ketua_kelas':
      return 'Ketua Kelas';
    case 'wali_kelas':
      return 'Wali Kelas';
    case 'bendahara':
      return 'Bendahara';
    case 'siswa':
      return 'Siswa';
  }
}

export function buildWhatsAppArrearsText(
  students: Student[],
  month: MonthPeriod,
  holidayWeeks: Record<MonthId, WeeklyChecklist>,
  qrisSubmissions: QrisSubmission[],
  nominalPerMinggu: number
): string {
  const unpaidList = [...students]
    .sort((a, b) => a.absen - b.absen)
    .map((s) => ({
      student: s,
      arrears: getMonthArrearsAmount(s, month.id, holidayWeeks, nominalPerMinggu),
      status: getMonthlyPaymentStatus(s, month.id, holidayWeeks, qrisSubmissions),
    }))
    .filter((item) => item.arrears > 0);

  if (unpaidList.length === 0) {
    return `*REKAP KAS XII PPLG 1 — ${month.label.toUpperCase()}*\nAlhamdulillah, seluruh 36 siswa sudah *LUNAS 100%* untuk bulan ${month.label}. Terima kasih atas kerja samanya!`;
  }

  const lines = unpaidList.map((item, idx) => {
    const suffix =
      item.status === 'Menunggu Verifikasi' ? ' _(QRIS Menunggu Verifikasi)_' : '';
    return `${idx + 1}. ${item.student.nama} — Kurang *${formatRupiah(item.arrears)}*${suffix}`;
  });

  const totalKurang = unpaidList.reduce((sum, i) => sum + i.arrears, 0);

  return [
    `*PENGINGAT KAS XII PPLG 1 — ${month.label.toUpperCase()}*`,
    `Assalamu'alaikum / Selamat pagi teman-teman. Berikut daftar kas yang belum lunas bulan ${month.label}:`,
    '',
    ...lines,
    '',
    `Total tagihan belum masuk: *${formatRupiah(totalKurang)}*`,
    `Pembayaran dapat dilakukan tunai ke Bendahara (Cahaya / Nur Aisyah) atau scan *QRIS Kas PPLG 1* di aplikasi.`,
  ].join('\n');
}

export function exportTransactionsToCSV(transactions: Transaction[], filename: string): void {
  const headers = [
    'Tanggal',
    'Bulan',
    'Jenis',
    'Kategori',
    'Judul Transaksi',
    'Keterangan',
    'Nominal (Rp)',
    'Penanggung Jawab',
    'Bukti / Catatan',
  ];

  const escapeCell = (val: string | number | undefined): string => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((t) => [
    escapeCell(t.tanggal),
    escapeCell(t.monthId),
    escapeCell(t.jenis === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'),
    escapeCell(t.kategori),
    escapeCell(t.judul),
    escapeCell(t.keterangan),
    escapeCell(t.nominal),
    escapeCell(t.penanggungJawab),
    escapeCell(t.buktiCatatan || '-'),
  ]);

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportMonthlyStudentsToCSV(
  students: Student[],
  month: MonthPeriod,
  holidayWeeks: Record<MonthId, WeeklyChecklist>,
  qrisSubmissions: QrisSubmission[],
  nominalPerMinggu: number,
  filename: string
): void {
  const headers = [
    'No Absen',
    'Nama Siswa',
    'Peran',
    'Minggu 1 (5K)',
    'Minggu 2 (5K)',
    'Minggu 3 (5K)',
    'Minggu 4 (5K)',
    'Total Terbayar (Rp)',
    'Tunggakan (Rp)',
    'Status Bulan Ini',
  ];

  const holidays = holidayWeeks[month.id] || [false, false, false, false];

  const escapeCell = (val: string | number): string => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = students.map((s) => {
    const checks = s.pembayaranBulanan[month.id] || [false, false, false, false];
    const totalPaid = getMonthPaidAmount(s, month.id, nominalPerMinggu, holidayWeeks);
    const arrears = getMonthArrearsAmount(s, month.id, holidayWeeks, nominalPerMinggu);
    const status = getMonthlyPaymentStatus(s, month.id, holidayWeeks, qrisSubmissions);

    const weekCell = (idx: number) => {
      if (holidays[idx]) return 'Libur';
      return checks[idx] ? 'Lunas' : 'Belum';
    };

    return [
      escapeCell(s.absen),
      escapeCell(s.nama),
      escapeCell(getRoleLabel(s.role)),
      escapeCell(weekCell(0)),
      escapeCell(weekCell(1)),
      escapeCell(weekCell(2)),
      escapeCell(weekCell(3)),
      escapeCell(totalPaid),
      escapeCell(arrears),
      escapeCell(status),
    ];
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
