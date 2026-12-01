import {
  AuditLogEntry,
  FeedbackPost,
  KasSettings,
  MonthId,
  QrisSubmission,
  Student,
  Transaction,
  UserAccount,
  WeeklyChecklist,
} from '../types/kas';
import { createSampleReceiptDataUrl } from '../utils/imageCompress';
import { CURRENT_ACTIVE_MONTH_ID, MONTHLY_DUES, WEEKLY_DUES } from '../utils/months';

export const INITIAL_SETTINGS: KasSettings = {
  namaKelas: 'XII PPLG 1',
  waliKelas: 'Pak Kusnadi',
  ketuaKelas: 'MUHAMMAD ELANG RABBANI',
  nominalPerMinggu: WEEKLY_DUES,
  nominalPerBulan: MONTHLY_DUES,
  bulanAktifId: CURRENT_ACTIVE_MONTH_ID, // '2026-11'
  tahunAjaranAktif: '2026/2027',
};

export const INITIAL_HOLIDAY_WEEKS: Record<MonthId, WeeklyChecklist> = {};

const RAW_STUDENT_NAMES: string[] = [
  'ABDUL HARITS',
  'ABDULLAH RAYHAN AL AYYUBI',
  'ADITYA ANGGARA PUTRA',
  'ADVENT IMANUEL',
  'BADRINA KAMILAH AKHBAARY',
  'CAHAYA SABNAH SAHFITRI',
  'DEFA ASRI KURNIAWATI',
  'FAHRI AFFANDI',
  'FATHAN DENING KAYANA',
  'FIRMAN NUR SOLEH',
  'GIBRANT SYAHREZA WIJAYA',
  'HALWA HASHIFAH',
  'INDIRA MELIANAN ZAHRA',
  'KHARISMA HAJAR ANWAR',
  'LIVO MARCELINO',
  'MASAGUS MOCHAMAD RIFQY',
  'MOCHAMAD FAHLI AL BAASITH',
  'MUHAMAD AFIF DHAIFULLOH',
  'MUHAMMAD ELANG RABBANI',
  'NADIENNIA MAULANA',
  'NATHANIA DAHAYU INDURASMI',
  'NIHAT HERLANGGA',
  'NUR AISYAH MEL SABILA',
  'NUR SYIFA KHOIRUNNISA',
  'RADEN FAJAR BUANA RIZKY',
  'RADITHYA ARDIN SUDRAJAT',
  'RAISYA HAURA ALIFTANIA',
  'RAKA RADITYA',
  'RAKSA DEWA FARABY',
  'RENALDI AHMAD RAMDHAN',
  'RIZELTO ATTARIO',
  'SAKHA PUTRA SOFARI',
  'STEFANY BLEZE NEIRA',
  'SYIFA MAGHFIRA OKTAVIANI',
  'ZAHARA AMELIA PUTRI',
  'ZAHRA KAMILA EFENDI',
];

// November 2026 varied realistic statuses:
// - Pending QRIS (0/4 paid yet, waiting Bendahara): absen 1 (Abdul Harits - 20K), absen 8 (Fahri Affandi - 10K)
// - Belum Bayar (0/4): absen 15, 25, 30, 31 (4 students)
// - Kurang 1 minggu (1/4 = 5K): absen 10, 17, 22, 29 (4 students)
// - Kurang 2 minggu (2/4 = 10K): absen 3, 14, 20, 24, 28, 34 (6 students)
// - Lunas 4 minggu (4/4 = 20K): remaining 20 students
const NOV_ZERO = new Set([1, 8, 15, 25, 30, 31]);
const NOV_ONE_WEEK = new Set([10, 17, 22, 29]);
const NOV_TWO_WEEKS = new Set([3, 14, 20, 24, 28, 34]);

function getInitialNovChecklist(absen: number): WeeklyChecklist {
  if (NOV_ZERO.has(absen)) return [false, false, false, false];
  if (NOV_ONE_WEEK.has(absen)) return [true, false, false, false];
  if (NOV_TWO_WEEKS.has(absen)) return [true, true, false, false];
  return [true, true, true, true];
}

export const INITIAL_STUDENTS: Student[] = RAW_STUDENT_NAMES.map((nama, index) => {
  const absen = index + 1;
  let role: Student['role'] = 'siswa';
  let accountId: string | undefined;

  if (nama === 'CAHAYA SABNAH SAHFITRI') {
    role = 'bendahara';
    accountId = 'acc-bendahara-1';
  } else if (nama === 'NUR AISYAH MEL SABILA') {
    role = 'bendahara';
    accountId = 'acc-bendahara-2';
  } else if (nama === 'MUHAMMAD ELANG RABBANI') {
    role = 'ketua_kelas';
    accountId = 'acc-ketua-1';
  }

  return {
    id: `siswa-${String(absen).padStart(2, '0')}`,
    absen,
    nama,
    role,
    accountId,
    pembayaranBulanan: {
      // Juli, Agustus, September, Oktober 2026: 100% LUNAS seluruh 36 siswa
      '2026-07': [true, true, true, true],
      '2026-08': [true, true, true, true],
      '2026-09': [true, true, true, true],
      '2026-10': [true, true, true, true],
      // November 2026: bervariasi realistis
      '2026-11': getInitialNovChecklist(absen),
    },
  };
});

export const INITIAL_ACCOUNTS: UserAccount[] = [
  {
    id: 'acc-ketua-1',
    username: 'elang.ketua',
    password: 'KetuaPPLG1',
    nama: 'MUHAMMAD ELANG RABBANI',
    role: 'ketua_kelas',
    studentId: 'siswa-19',
    createdAt: '2026-07-15T07:00:00Z',
  },
  {
    id: 'acc-wali-1',
    username: 'pak.kusnadi',
    password: 'WaliPPLG1',
    nama: 'Pak Kusnadi',
    role: 'wali_kelas',
    createdAt: '2026-07-15T07:00:00Z',
  },
  {
    id: 'acc-bendahara-1',
    username: 'cahaya.bendahara',
    password: 'Bendahara1',
    nama: 'CAHAYA SABNAH SAHFITRI',
    role: 'bendahara',
    studentId: 'siswa-06',
    createdAt: '2026-07-15T07:05:00Z',
  },
  {
    id: 'acc-bendahara-2',
    username: 'aisyah.bendahara',
    password: 'Bendahara2',
    nama: 'NUR AISYAH MEL SABILA',
    role: 'bendahara',
    studentId: 'siswa-23',
    createdAt: '2026-07-15T07:05:00Z',
  },
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  // JULI 2026
  {
    id: 'trx-jul-01',
    tanggal: '2026-07-28',
    monthId: '2026-07',
    jenis: 'pemasukan',
    kategori: 'Iuran Kas Bulanan',
    judul: 'Rekap Pelunasan Kas Juli 2026 (36 Siswa Lunas)',
    keterangan: 'Seluruh 36 siswa kelas XII PPLG 1 telah melunasi kas bulan Juli 2026 (Rp 20.000/siswa).',
    nominal: 720000,
    penanggungJawab: 'CAHAYA SABNAH SAHFITRI',
    buktiCatatan: 'Buku Kas Fisik Jul 2026 · 36/36 Lunas',
    createdAt: '2026-07-28T15:00:00Z',
  },
  {
    id: 'trx-jul-02',
    tanggal: '2026-07-29',
    monthId: '2026-07',
    jenis: 'pengeluaran',
    kategori: 'Kebersihan & Kesehatan',
    judul: 'Perlengkapan Kebersihan Awal Tahun (Sapu, Pel & Taplak)',
    keterangan: 'Pembelian 2 sapu ijuk, 1 kain pel, tempat sampah, dan taplak meja guru untuk ruang XII PPLG 1.',
    nominal: 145000,
    penanggungJawab: 'NUR AISYAH MEL SABILA',
    buktiCatatan: 'Nota Toko Perabot Maju #PM-0729',
    fotoNota: createSampleReceiptDataUrl(
      'Nota Toko Perabot Maju #PM-0729',
      '2 Sapu, 1 Kain Pel, Tempat Sampah & Taplak',
      'Rp 145.000',
      '#0f172a'
    ),
    createdAt: '2026-07-29T11:30:00Z',
  },

  // AGUSTUS 2026
  {
    id: 'trx-agu-01',
    tanggal: '2026-08-28',
    monthId: '2026-08',
    jenis: 'pemasukan',
    kategori: 'Iuran Kas Bulanan',
    judul: 'Rekap Pelunasan Kas Agustus 2026 (36 Siswa Lunas)',
    keterangan: 'Seluruh 36 siswa kelas XII PPLG 1 lunas iuran wajib bulan Agustus 2026 (Rp 20.000/siswa).',
    nominal: 720000,
    penanggungJawab: 'CAHAYA SABNAH SAHFITRI',
    buktiCatatan: 'Buku Kas Fisik Agu 2026 · 36/36 Lunas',
    createdAt: '2026-08-28T15:00:00Z',
  },
  {
    id: 'trx-agu-02',
    tanggal: '2026-08-14',
    monthId: '2026-08',
    jenis: 'pengeluaran',
    kategori: 'Perlengkapan Lab / Kelas',
    judul: 'Dekorasi & Perlengkapan Lomba HUT RI ke-81',
    keterangan: 'Pembelian bendera hias, kertas krep merah putih, dan perlengkapan lomba kebersihan kelas.',
    nominal: 185000,
    penanggungJawab: 'MUHAMMAD ELANG RABBANI',
    buktiCatatan: 'Struk Toko Perlengkapan Merdeka #AG-140',
    fotoNota: createSampleReceiptDataUrl(
      'Struk Toko Merdeka #AG-140',
      'Dekorasi HUT RI ke-81 Kelas XII PPLG 1',
      'Rp 185.000',
      '#0f172a'
    ),
    createdAt: '2026-08-14T13:20:00Z',
  },
  {
    id: 'trx-agu-03',
    tanggal: '2026-08-21',
    monthId: '2026-08',
    jenis: 'pengeluaran',
    kategori: 'Alat Tulis & Spidol',
    judul: 'Pembelian 6 Spidol Whiteboard & 2 Penghapus',
    keterangan: 'Stok spidol hitam/biru dan penghapus papan tulis untuk kegiatan KBM semester ganjil.',
    nominal: 72000,
    penanggungJawab: 'NUR AISYAH MEL SABILA',
    buktiCatatan: 'Nota Toko ATK Jaya #INV-0821',
    fotoNota: createSampleReceiptDataUrl(
      'Nota Toko ATK Jaya #INV-0821',
      '6 Spidol Snowman Whiteboard & 2 Penghapus',
      'Rp 72.000',
      '#0f172a'
    ),
    createdAt: '2026-08-21T10:15:00Z',
  },

  // SEPTEMBER 2026
  {
    id: 'trx-sep-01',
    tanggal: '2026-09-29',
    monthId: '2026-09',
    jenis: 'pemasukan',
    kategori: 'Iuran Kas Bulanan',
    judul: 'Rekap Pelunasan Kas September 2026 (36 Siswa Lunas)',
    keterangan: 'Seluruh 36 siswa kelas XII PPLG 1 lunas iuran wajib bulan September 2026.',
    nominal: 720000,
    penanggungJawab: 'NUR AISYAH MEL SABILA',
    buktiCatatan: 'Buku Kas Fisik Sep 2026 · 36/36 Lunas',
    createdAt: '2026-09-29T15:00:00Z',
  },
  {
    id: 'trx-sep-02',
    tanggal: '2026-09-11',
    monthId: '2026-09',
    jenis: 'pengeluaran',
    kategori: 'Fotokopi & Modul',
    judul: 'Fotokopi Modul Pemrograman Web & Basis Data',
    keterangan: 'Penggandaan lembar kerja praktikum SQL dan React dasar untuk 36 siswa.',
    nominal: 110000,
    penanggungJawab: 'CAHAYA SABNAH SAHFITRI',
    buktiCatatan: 'Struk Fotokopi Kampus #FC-911',
    fotoNota: createSampleReceiptDataUrl(
      'Struk Fotokopi Kampus #FC-911',
      'Fotokopi Modul Praktikum (36 Eks)',
      'Rp 110.000',
      '#0f172a'
    ),
    createdAt: '2026-09-11T09:40:00Z',
  },
  {
    id: 'trx-sep-03',
    tanggal: '2026-09-24',
    monthId: '2026-09',
    jenis: 'pengeluaran',
    kategori: 'Konsumsi & Galon',
    judul: 'Isi Ulang Air Galon Dispenser Kelas (4x)',
    keterangan: 'Pengisian air galon dispenser ruang XII PPLG 1 selama September 2026.',
    nominal: 44000,
    penanggungJawab: 'NUR AISYAH MEL SABILA',
    buktiCatatan: 'Kwitansi Depot Air #DP-094',
    createdAt: '2026-09-24T14:00:00Z',
  },

  // OKTOBER 2026
  {
    id: 'trx-okt-01',
    tanggal: '2026-10-30',
    monthId: '2026-10',
    jenis: 'pemasukan',
    kategori: 'Iuran Kas Bulanan',
    judul: 'Rekap Pelunasan Kas Oktober 2026 (36 Siswa Lunas)',
    keterangan: 'Seluruh 36 siswa kelas XII PPLG 1 lunas iuran wajib bulan Oktober 2026.',
    nominal: 720000,
    penanggungJawab: 'CAHAYA SABNAH SAHFITRI',
    buktiCatatan: 'Buku Kas Fisik Okt 2026 · 36/36 Lunas',
    createdAt: '2026-10-30T15:00:00Z',
  },
  {
    id: 'trx-okt-02',
    tanggal: '2026-10-12',
    monthId: '2026-10',
    jenis: 'pengeluaran',
    kategori: 'Kebersihan & Kesehatan',
    judul: 'Perlengkapan Kotak P3K & Obat Ringan Kelas',
    keterangan: 'Pengadaan plester luka, betadine, minyak kayu putih, dan obat maag untuk kotak P3K kelas.',
    nominal: 88000,
    penanggungJawab: 'CAHAYA SABNAH SAHFITRI',
    buktiCatatan: 'Struk Apotek Sehat #AP-1012',
    fotoNota: createSampleReceiptDataUrl(
      'Struk Apotek Sehat #AP-1012',
      'Isi Ulang Kotak P3K XII PPLG 1',
      'Rp 88.000',
      '#0f172a'
    ),
    createdAt: '2026-10-12T16:10:00Z',
  },
  {
    id: 'trx-okt-03',
    tanggal: '2026-10-22',
    monthId: '2026-10',
    jenis: 'pengeluaran',
    kategori: 'Perlengkapan Lab / Kelas',
    judul: 'Kabel Roll 5 Lubang & Stopkontak Meja Proyek',
    keterangan: 'Tambahan terminal listrik untuk laptop siswa saat praktik UKK di kelas.',
    nominal: 95000,
    penanggungJawab: 'NUR AISYAH MEL SABILA',
    buktiCatatan: 'Nota Toko Listrik Sentral #LS-1022',
    createdAt: '2026-10-22T12:15:00Z',
  },

  // NOVEMBER 2026 (Total kas terkumpul: 96 minggu * 5K = Rp 480.000 + Rp 80.000 sisa lomba = Rp 560.000)
  {
    id: 'trx-nov-01',
    tanggal: '2026-11-05',
    monthId: '2026-11',
    jenis: 'pemasukan',
    kategori: 'Iuran Kas Mingguan',
    judul: 'Setoran Kas Minggu 1 — November 2026 (30 Siswa)',
    keterangan: 'Pembayaran kas wajib Minggu 1 bulan November 2026 sebesar Rp 5.000/siswa.',
    nominal: 150000,
    penanggungJawab: 'CAHAYA SABNAH SAHFITRI',
    buktiCatatan: 'Rekap Kas Nov 2026 · M1',
    createdAt: '2026-11-05T14:30:00Z',
  },
  {
    id: 'trx-nov-02',
    tanggal: '2026-11-12',
    monthId: '2026-11',
    jenis: 'pemasukan',
    kategori: 'Iuran Kas Mingguan',
    judul: 'Setoran Kas Minggu 2 — November 2026 (26 Siswa)',
    keterangan: 'Pembayaran kas wajib Minggu 2 bulan November 2026 sebesar Rp 5.000/siswa.',
    nominal: 130000,
    penanggungJawab: 'NUR AISYAH MEL SABILA',
    buktiCatatan: 'Rekap Kas Nov 2026 · M2',
    createdAt: '2026-11-12T14:40:00Z',
  },
  {
    id: 'trx-nov-03',
    tanggal: '2026-11-19',
    monthId: '2026-11',
    jenis: 'pemasukan',
    kategori: 'Iuran Kas Mingguan',
    judul: 'Setoran Kas Minggu 3 & 4 — November 2026 (20 Siswa Lunas)',
    keterangan: 'Pelunasan kas Minggu 3 (20 siswa) dan Minggu 4 (20 siswa) bulan November 2026.',
    nominal: 200000,
    penanggungJawab: 'CAHAYA SABNAH SAHFITRI',
    buktiCatatan: 'Rekap Kas Nov 2026 · M3-M4',
    createdAt: '2026-11-19T15:20:00Z',
  },
  {
    id: 'trx-nov-04',
    tanggal: '2026-11-21',
    monthId: '2026-11',
    jenis: 'pemasukan',
    kategori: 'Donasi / Sisa Kegiatan',
    judul: 'Sisa Dana Lomba Kebersihan Kelas',
    keterangan: 'Pengembalian sisa anggaran panitia kelas ke kas utama XII PPLG 1.',
    nominal: 80000,
    penanggungJawab: 'MUHAMMAD ELANG RABBANI',
    buktiCatatan: 'Berita Acara #BA-1121',
    createdAt: '2026-11-21T10:30:00Z',
  },
  {
    id: 'trx-nov-05',
    tanggal: '2026-11-24',
    monthId: '2026-11',
    jenis: 'pengeluaran',
    kategori: 'Perlengkapan Lab / Kelas',
    judul: 'Kabel HDMI 3 Meter & Adaptor Proyektor',
    keterangan: 'Pengadaan kabel HDMI cadangan untuk presentasi tugas akhir siswa XII PPLG 1.',
    nominal: 95000,
    penanggungJawab: 'NUR AISYAH MEL SABILA',
    buktiCatatan: 'Nota Toko Elektronik Sentra #EL-790',
    fotoNota: createSampleReceiptDataUrl(
      'Nota Toko Elektronik Sentra #EL-790',
      'Kabel HDMI 3M + Adaptor Proyektor',
      'Rp 95.000',
      '#0f172a'
    ),
    createdAt: '2026-11-24T12:00:00Z',
  },
  {
    id: 'trx-nov-06',
    tanggal: '2026-11-26',
    monthId: '2026-11',
    jenis: 'pengeluaran',
    kategori: 'Konsumsi & Galon',
    judul: 'Isi Ulang Galon Air & Kotak Tisu Kelas (Nov)',
    keterangan: 'Pengisian galon air minum (3x) dan 2 kotak tisu untuk ruang kelas.',
    nominal: 52000,
    penanggungJawab: 'CAHAYA SABNAH SAHFITRI',
    buktiCatatan: 'Kwitansi Depot & Minimarket #DP-1126',
    fotoNota: createSampleReceiptDataUrl(
      'Kwitansi Depot & Minimarket #DP-1126',
      '3x Isi Ulang Galon + 2 Kotak Tisu',
      'Rp 52.000',
      '#0f172a'
    ),
    createdAt: '2026-11-26T14:15:00Z',
  },
];

export const INITIAL_QRIS_SUBMISSIONS: QrisSubmission[] = [
  {
    id: 'qris-demo-01',
    kodeReferensi: 'QRIS-PPLG1-2611-01A',
    studentId: 'siswa-01',
    studentName: 'ABDUL HARITS',
    studentAbsen: 1,
    monthId: '2026-11',
    weekIndices: [0, 1, 2, 3],
    nominal: 20000,
    buktiGambar: createSampleReceiptDataUrl(
      'Bukti Transfer QRIS · DANA / GoPay',
      'ABDUL HARITS · Kas Nov 2026 (M1-M4)',
      'Rp 20.000',
      '#059669'
    ),
    catatanSiswa: 'Sudah transfer lunas 1 bulan November via QRIS, mohon dicek ya.',
    status: 'Menunggu Verifikasi',
    createdAt: '2026-11-28T19:15:00Z',
  },
  {
    id: 'qris-demo-02',
    kodeReferensi: 'QRIS-PPLG1-2611-08B',
    studentId: 'siswa-08',
    studentName: 'FAHRI AFFANDI',
    studentAbsen: 8,
    monthId: '2026-11',
    weekIndices: [0, 1],
    nominal: 10000,
    buktiGambar: createSampleReceiptDataUrl(
      'Bukti Transfer QRIS · BCA Mobile',
      'FAHRI AFFANDI · Kas Nov 2026 (M1-M2)',
      'Rp 10.000',
      '#059669'
    ),
    catatanSiswa: 'Bayar untuk Minggu 1 & 2 November dulu ya.',
    status: 'Menunggu Verifikasi',
    createdAt: '2026-11-29T08:40:00Z',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log-01',
    timestamp: '2026-10-30T15:02:00Z',
    actorName: 'CAHAYA SABNAH SAHFITRI',
    actorRole: 'bendahara',
    category: 'Pembayaran Kas',
    actionText: 'Menandai seluruh 36 siswa Lunas Rp 20.000 untuk bulan Oktober 2026.',
  },
  {
    id: 'log-02',
    timestamp: '2026-11-24T12:05:00Z',
    actorName: 'NUR AISYAH MEL SABILA',
    actorRole: 'bendahara',
    category: 'Transaksi',
    actionText: 'Mencatat pengeluaran "Kabel HDMI 3 Meter & Adaptor Proyektor" sebesar Rp 95.000 beserta foto nota.',
  },
  {
    id: 'log-03',
    timestamp: '2026-11-28T19:15:00Z',
    actorName: 'ABDUL HARITS',
    actorRole: 'siswa',
    category: 'QRIS',
    actionText: 'Mengunggah bukti transfer QRIS Rp 20.000 (Ref: QRIS-PPLG1-2611-01A) untuk November 2026.',
  },
  {
    id: 'log-04',
    timestamp: '2026-11-29T08:40:00Z',
    actorName: 'FAHRI AFFANDI',
    actorRole: 'siswa',
    category: 'QRIS',
    actionText: 'Mengunggah bukti transfer QRIS Rp 10.000 (Ref: QRIS-PPLG1-2611-08B) untuk November 2026.',
  },
];

export const INITIAL_FEEDBACKS: FeedbackPost[] = [
  {
    id: 'fb-01',
    kategori: 'Transparansi Kas',
    judul: 'Lokasi penyimpanan kabel HDMI proyektor kelas',
    pesan:
      'Halo pengurus, kabel HDMI yang dibeli tanggal 24 November disimpan di mana ya jika kelas butuh dipakai presentasi pagi?',
    authorId: 'siswa-01',
    authorName: 'ABDUL HARITS',
    authorRole: 'siswa',
    isAnonymous: false,
    moderationStatus: 'Disetujui',
    status: 'Selesai',
    balasanKetua:
      'Terima kasih pertanyaannya. Kabel HDMI dan adaptor disimpan di loker meja guru ruang PPLG 1 agar aman dan mudah diambil saat presentasi.',
    dibalasOleh: 'MUHAMMAD ELANG RABBANI',
    tanggalBalas: '2026-11-25',
    createdAt: '2026-11-24T16:20:00Z',
  },
  {
    id: 'fb-02',
    kategori: 'Saran Kelas',
    judul: 'Usulan pengadaan tempat sampah injak tertutup',
    pesan:
      'Saran dari petugas piket, kalau saldo kas masih mencukupi mohon dipertimbangkan beli tempat sampah tertutup agar kelas tetap rapi dan bersih.',
    authorId: 'siswa-12',
    authorName: 'HALWA HASHIFAH',
    authorRole: 'siswa',
    isAnonymous: true,
    moderationStatus: 'Disetujui',
    status: 'Ditinjau',
    balasanKetua:
      'Usulan disetujui untuk dibahas bersama Bendahara. Estimasi harga sedang dicek untuk pengadaan awal Desember.',
    dibalasOleh: 'MUHAMMAD ELANG RABBANI',
    tanggalBalas: '2026-11-27',
    createdAt: '2026-11-26T09:10:00Z',
  },
  {
    id: 'fb-03',
    kategori: 'Kendala Pembayaran',
    judul: 'Permohonan kelonggaran bayar kas minggu ke-3 dan ke-4',
    pesan:
      'Izin menyampaikan, saya baru bisa melunasi sisa kas bulan November di awal minggu depan setelah uang saku bulanan keluar.',
    authorId: 'siswa-15',
    authorName: 'LIVO MARCELINO',
    authorRole: 'siswa',
    isAnonymous: true,
    moderationStatus: 'Menunggu Moderasi',
    status: 'Menunggu',
    createdAt: '2026-11-29T07:50:00Z',
  },
];
