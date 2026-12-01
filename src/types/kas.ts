export type UserRole = 'ketua_kelas' | 'wali_kelas' | 'bendahara' | 'siswa';

export type StudentRole = 'ketua_kelas' | 'bendahara' | 'siswa';

/** Format: YYYY-MM, e.g. '2026-07' through '2026-11' */
export type MonthId = string;

/** 4 weeks in a month: [Minggu 1 (5K), Minggu 2 (5K), Minggu 3 (5K), Minggu 4 (5K)] */
export type WeeklyChecklist = [boolean, boolean, boolean, boolean];

export interface MonthPeriod {
  id: MonthId;
  label: string; // e.g., "November 2026"
  shortLabel: string; // e.g., "Nov 26"
  year: number;
  monthIndex: number;
  tingkat: 'XII';
  tahunAjaran: '2026/2027';
  semester: 'Ganjil';
}

export interface Student {
  id: string;
  absen: number;
  nama: string;
  role: StudentRole;
  /** Map of MonthId ('YYYY-MM') -> [M1, M2, M3, M4] */
  pembayaranBulanan: Record<MonthId, WeeklyChecklist>;
  /** Linked UserAccount id once registered or pre-seeded */
  accountId?: string;
}

export interface UserAccount {
  id: string;
  username: string;
  password: string;
  nama: string;
  role: UserRole;
  studentId?: string;
  createdAt: string;
}

export type TransactionType = 'pemasukan' | 'pengeluaran';

export type TransactionCategory =
  | 'Iuran Kas Mingguan'
  | 'Iuran Kas Bulanan'
  | 'Pembayaran QRIS'
  | 'Bayar Rapel'
  | 'Iuran Tambahan'
  | 'Donasi / Sisa Kegiatan'
  | 'Alat Tulis & Spidol'
  | 'Kebersihan & Kesehatan'
  | 'Konsumsi & Galon'
  | 'Fotokopi & Modul'
  | 'Perlengkapan Lab / Kelas'
  | 'Lainnya';

export interface Transaction {
  id: string;
  tanggal: string; // YYYY-MM-DD
  monthId: MonthId;
  jenis: TransactionType;
  kategori: TransactionCategory;
  judul: string;
  keterangan: string;
  nominal: number;
  penanggungJawab: string;
  buktiCatatan?: string;
  /** Compressed Data URL of receipt/nota image */
  fotoNota?: string;
  createdAt: string;
}

export type QrisPaymentStatus = 'Menunggu Verifikasi' | 'Diterima' | 'Ditolak';

export interface QrisSubmission {
  id: string;
  kodeReferensi: string;
  studentId: string;
  studentName: string;
  studentAbsen: number;
  monthId: MonthId;
  /** Week indices 0..3 requested by student */
  weekIndices: number[];
  nominal: number;
  /** Compressed Data URL of QRIS transfer proof */
  buktiGambar: string;
  catatanSiswa?: string;
  status: QrisPaymentStatus;
  alasanPenolakan?: string;
  diverifikasiOleh?: string;
  tanggalVerifikasi?: string;
  createdAt: string;
}

export type AuditCategory =
  | 'QRIS'
  | 'Pembayaran Kas'
  | 'Transaksi'
  | 'Data Siswa'
  | 'Hari Libur'
  | 'Akun & Keamanan'
  | 'Forum Moderasi';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  category: AuditCategory;
  actionText: string;
}

export type FeedbackCategory =
  | 'Transparansi Kas'
  | 'Saran Kelas'
  | 'Kendala Pembayaran'
  | 'Lainnya';

export type FeedbackStatus = 'Menunggu' | 'Ditinjau' | 'Selesai';
export type ModerationStatus = 'Menunggu Moderasi' | 'Disetujui' | 'Ditolak';

export interface FeedbackPost {
  id: string;
  kategori: FeedbackCategory;
  judul: string;
  pesan: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  isAnonymous: boolean;
  moderationStatus: ModerationStatus;
  status: FeedbackStatus;
  balasanKetua?: string;
  dibalasOleh?: string;
  tanggalBalas?: string;
  createdAt: string;
}

export interface KasSettings {
  namaKelas: string;
  waliKelas: string;
  ketuaKelas: string;
  nominalPerMinggu: number; // 5000
  nominalPerBulan: number; // 20000
  bulanAktifId: MonthId; // '2026-11'
  tahunAjaranAktif: string;
}

export type NavTab =
  | 'dashboard'
  | 'pembayaran'
  | 'bayar_qris'
  | 'verifikasi_qris'
  | 'transaksi'
  | 'forum'
  | 'audit_log'
  | 'cetak'
  | 'pengaturan';

export interface ToastMessage {
  id: string;
  tipe: 'success' | 'error' | 'info' | 'warning';
  judul: string;
  pesan?: string;
}
