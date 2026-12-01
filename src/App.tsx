import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuditLogView } from './components/AuditLogView';
import { AuthPage } from './components/AuthPage';
import { BayarQrisView } from './components/BayarQrisView';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardView } from './components/DashboardView';
import { ForumMasukanView } from './components/ForumMasukanView';
import { Layout } from './components/Layout';
import { PembayaranKasView } from './components/PembayaranKasView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { ToastContainer } from './components/ToastContainer';
import { TransactionsView } from './components/TransactionsView';
import { VerifikasiQrisView } from './components/VerifikasiQrisView';
import {
  INITIAL_ACCOUNTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_FEEDBACKS,
  INITIAL_HOLIDAY_WEEKS,
  INITIAL_QRIS_SUBMISSIONS,
  INITIAL_SETTINGS,
  INITIAL_STUDENTS,
  INITIAL_TRANSACTIONS,
} from './data/initialData';
import { storageService } from './services/storageService';
import {
  AuditCategory,
  AuditLogEntry,
  FeedbackCategory,
  FeedbackPost,
  FeedbackStatus,
  KasSettings,
  MonthId,
  NavTab,
  QrisSubmission,
  Student,
  StudentRole,
  ToastMessage,
  Transaction,
  TransactionCategory,
  UserAccount,
  UserRole,
  WeeklyChecklist,
} from './types/kas';
import { formatRupiah, getRoleLabel } from './utils/format';
import {
  CLASS_XII_MONTHS,
  getChecklistForMonth,
  getHolidayChecklist,
} from './utils/months';

interface PendingConfirm {
  judul: string;
  deskripsi: string;
  labelKonfirmasi: string;
  bahaya: boolean;
  onConfirm: () => void;
}

export default function App() {
  const [accounts, setAccounts] = useState<UserAccount[]>(() =>
    storageService.loadAccounts(INITIAL_ACCOUNTS)
  );
  const [students, setStudents] = useState<Student[]>(() =>
    storageService.loadStudents(INITIAL_STUDENTS)
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    storageService.loadTransactions(INITIAL_TRANSACTIONS)
  );
  const [qrisSubmissions, setQrisSubmissions] = useState<QrisSubmission[]>(() =>
    storageService.loadQris(INITIAL_QRIS_SUBMISSIONS)
  );
  const [holidayWeeks, setHolidayWeeks] = useState<Record<MonthId, WeeklyChecklist>>(() =>
    storageService.loadHolidays(INITIAL_HOLIDAY_WEEKS)
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() =>
    storageService.loadAuditLogs(INITIAL_AUDIT_LOGS)
  );
  const [feedbacks, setFeedbacks] = useState<FeedbackPost[]>(() =>
    storageService.loadFeedbacks(INITIAL_FEEDBACKS)
  );
  const [settings, setSettings] = useState<KasSettings>(() =>
    storageService.loadSettings(INITIAL_SETTINGS)
  );
  const [sessionUserId, setSessionUserId] = useState<string | null>(() =>
    storageService.loadSessionUserId()
  );
  const [qrisImage, setQrisImage] = useState<string | null>(() =>
    storageService.loadQrisImage()
  );

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedMonthId, setSelectedMonthId] = useState<MonthId>(
    settings.bulanAktifId
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [quickCreateTrigger, setQuickCreateTrigger] = useState(0);
  const [selectedTrxModal, setSelectedTrxModal] = useState<Transaction | null>(null);
  const [changePassModalOpen, setChangePassModalOpen] = useState(false);

  // Persist changes to storageService (localStorage)
  useEffect(() => {
    storageService.saveAccounts(accounts);
  }, [accounts]);

  useEffect(() => {
    storageService.saveStudents(students);
  }, [students]);

  useEffect(() => {
    storageService.saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    storageService.saveQris(qrisSubmissions);
  }, [qrisSubmissions]);

  useEffect(() => {
    storageService.saveHolidays(holidayWeeks);
  }, [holidayWeeks]);

  useEffect(() => {
    storageService.saveAuditLogs(auditLogs);
  }, [auditLogs]);

  useEffect(() => {
    storageService.saveFeedbacks(feedbacks);
  }, [feedbacks]);

  useEffect(() => {
    storageService.saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    storageService.saveSessionUserId(sessionUserId);
  }, [sessionUserId]);

  const handleUpdateQrisImage = (base64: string | null) => {
    if (base64) {
      const saved = storageService.saveQrisImage(base64);
      if (!saved) {
        addToast(
          'error',
          'Penyimpanan Penuh',
          'Gagal menyimpan gambar QRIS ke localStorage browser.'
        );
        return;
      }
      setQrisImage(base64);
      appendAuditLog(
        'QRIS',
        'Mengunggah dan mengaktifkan gambar QRIS resmi kelas untuk pembayaran siswa.'
      );
      addToast(
        'success',
        'QRIS Kelas Diperbarui',
        'Gambar QRIS aktif kini sudah tampil di halaman Bayar Kas QRIS siswa.'
      );
    } else {
      storageService.saveQrisImage(null);
      setQrisImage(null);
      appendAuditLog('QRIS', 'Menghapus gambar QRIS aktif kelas.');
      addToast('info', 'QRIS Dihapus', 'Gambar QRIS aktif telah dihapus.');
    }
  };

  const currentUser = useMemo(
    () => accounts.find((a) => a.id === sessionUserId) || null,
    [accounts, sessionUserId]
  );

  const totalSaldo = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    for (const t of transactions) {
      if (t.jenis === 'pemasukan') masuk += t.nominal;
      else keluar += t.nominal;
    }
    return masuk - keluar;
  }, [transactions]);

  const addToast = useCallback(
    (tipe: ToastMessage['tipe'], judul: string, pesan?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, tipe, judul, pesan }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const appendAuditLog = useCallback(
    (
      category: AuditCategory,
      actionText: string,
      customActor?: { nama: string; role: UserRole }
    ) => {
      const actor = customActor || currentUser;
      if (!actor) return;
      const entry: AuditLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorName: actor.nama,
        actorRole: actor.role,
        category,
        actionText,
      };
      setAuditLogs((prev) => [entry, ...prev]);
    },
    [currentUser]
  );

  // Authentication Handlers
  const handleLogin = (account: UserAccount) => {
    setSessionUserId(account.id);
    setActiveTab('dashboard');
    addToast(
      'success',
      `Selamat datang, ${account.nama}`,
      `Masuk sebagai ${getRoleLabel(account.role)}.`
    );
  };

  const handleLogout = () => {
    setSessionUserId(null);
    setActiveTab('dashboard');
    setSelectedTrxModal(null);
    setChangePassModalOpen(false);
    addToast('info', 'Sesi Diakhiri', 'Anda telah keluar dari akun Kas PPLG 1.');
  };

  const handleRegisterStudent = ({
    studentId,
    username,
    password,
  }: {
    studentId: string;
    username: string;
    password: string;
  }): { ok: boolean; error?: string } => {
    const targetStudent = students.find((s) => s.id === studentId);
    if (!targetStudent) {
      return { ok: false, error: 'Data siswa tidak ditemukan.' };
    }
    if (
      targetStudent.accountId ||
      accounts.some((a) => a.studentId === targetStudent.id)
    ) {
      return {
        ok: false,
        error: 'Siswa tersebut sudah memiliki akun terdaftar.',
      };
    }

    const normalizedUsername = username.trim().toLowerCase();
    if (accounts.some((a) => a.username.toLowerCase() === normalizedUsername)) {
      return {
        ok: false,
        error: 'Username sudah dipakai oleh pengguna lain. Gunakan username berbeda.',
      };
    }

    const newAccId = `acc-siswa-${Date.now()}`;
    const newAccount: UserAccount = {
      id: newAccId,
      username: username.trim(),
      password,
      nama: targetStudent.nama,
      role: targetStudent.role,
      studentId: targetStudent.id,
      createdAt: new Date().toISOString(),
    };

    setAccounts((prev) => [...prev, newAccount]);
    setStudents((prev) =>
      prev.map((s) =>
        s.id === targetStudent.id ? { ...s, accountId: newAccId } : s
      )
    );
    appendAuditLog(
      'Akun & Keamanan',
      `Siswa ${targetStudent.nama} melakukan registrasi akun mandiri (@${username.trim()}).`,
      { nama: targetStudent.nama, role: targetStudent.role }
    );
    setSessionUserId(newAccId);
    setActiveTab('dashboard');
    addToast(
      'success',
      'Registrasi Akun Berhasil',
      `Akun untuk ${targetStudent.nama} siap digunakan.`
    );
    return { ok: true };
  };

  const handleChangeOwnPassword = (
    currentPassword: string,
    newPassword: string
  ): { ok: boolean; error?: string } => {
    if (!currentUser) return { ok: false, error: 'Sesi tidak ditemukan.' };
    if (currentUser.password !== currentPassword) {
      return { ok: false, error: 'Kata sandi saat ini tidak sesuai.' };
    }
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === currentUser.id ? { ...a, password: newPassword } : a
      )
    );
    appendAuditLog(
      'Akun & Keamanan',
      `${currentUser.nama} memperbarui kata sandi akun pribadinya.`
    );
    addToast(
      'success',
      'Password Diperbarui',
      'Kata sandi baru berhasil disimpan.'
    );
    return { ok: true };
  };

  // QRIS Submission & Verification Handlers
  const handleSubmitQris = (payload: {
    studentId: string;
    monthId: MonthId;
    weekIndices: number[];
    nominal: number;
    kodeReferensi: string;
    buktiGambar: string;
    catatanSiswa: string;
  }) => {
    const stu = students.find((s) => s.id === payload.studentId);
    if (!stu) return;
    const monthLabel =
      CLASS_XII_MONTHS.find((m) => m.id === payload.monthId)?.label ||
      payload.monthId;

    const submission: QrisSubmission = {
      id: `qris-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kodeReferensi: payload.kodeReferensi,
      studentId: stu.id,
      studentName: stu.nama,
      studentAbsen: stu.absen,
      monthId: payload.monthId,
      weekIndices: payload.weekIndices,
      nominal: payload.nominal,
      buktiGambar: payload.buktiGambar,
      catatanSiswa: payload.catatanSiswa || undefined,
      status: 'Menunggu Verifikasi',
      createdAt: new Date().toISOString(),
    };

    setQrisSubmissions((prev) => [submission, ...prev]);
    appendAuditLog(
      'QRIS',
      `Mengunggah bukti pembayaran QRIS ${formatRupiah(payload.nominal)} (Ref: ${payload.kodeReferensi}) untuk ${monthLabel}.`
    );
    addToast(
      'success',
      'Bukti QRIS Terkirim',
      `Pembayaran ${formatRupiah(payload.nominal)} berstatus Menunggu Verifikasi Bendahara.`
    );
  };

  const handleApproveQris = (submissionId: string) => {
    if (!currentUser || (currentUser.role !== 'bendahara' && currentUser.role !== 'ketua_kelas')) {
      return;
    }
    const target = qrisSubmissions.find((q) => q.id === submissionId);
    if (!target || target.status !== 'Menunggu Verifikasi') return;

    const monthLabel =
      CLASS_XII_MONTHS.find((m) => m.id === target.monthId)?.label ||
      target.monthId;
    const weekLabels = target.weekIndices.map((i) => `M${i + 1}`).join(', ');
    const nowIso = new Date().toISOString();

    // 1. Mark requested weeks paid on student record
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== target.studentId) return s;
        const curr = [...getChecklistForMonth(s, target.monthId)] as WeeklyChecklist;
        target.weekIndices.forEach((wIdx) => {
          if (wIdx >= 0 && wIdx <= 3) curr[wIdx] = true;
        });
        return {
          ...s,
          pembayaranBulanan: {
            ...s.pembayaranBulanan,
            [target.monthId]: curr,
          },
        };
      })
    );

    // 2. Append income transaction
    const newTrx: Transaction = {
      id: `trx-qris-${Date.now()}`,
      tanggal: nowIso.slice(0, 10),
      monthId: target.monthId,
      jenis: 'pemasukan',
      kategori: 'Pembayaran QRIS',
      judul: `Pembayaran QRIS — ${target.studentName} (${monthLabel})`,
      keterangan: `Verifikasi pembayaran QRIS untuk ${weekLabels} bulan ${monthLabel}.`,
      nominal: target.nominal,
      penanggungJawab: currentUser.nama,
      buktiCatatan: `Ref ${target.kodeReferensi}`,
      fotoNota: target.buktiGambar,
      createdAt: nowIso,
    };
    setTransactions((prev) => [newTrx, ...prev]);

    // 3. Update QRIS status
    setQrisSubmissions((prev) =>
      prev.map((q) =>
        q.id === submissionId
          ? {
              ...q,
              status: 'Diterima',
              diverifikasiOleh: currentUser.nama,
              tanggalVerifikasi: nowIso,
            }
          : q
      )
    );

    appendAuditLog(
      'QRIS',
      `Memverifikasi & menerima QRIS ${formatRupiah(target.nominal)} dari ${target.studentName} (${monthLabel}: ${weekLabels}).`
    );
    addToast(
      'success',
      'Pembayaran QRIS Diterima',
      `Kas ${target.studentName} (${weekLabels}) dilunasi dan masuk ke saldo kelas.`
    );
  };

  const handleRejectQris = (submissionId: string, reason: string) => {
    if (!currentUser || (currentUser.role !== 'bendahara' && currentUser.role !== 'ketua_kelas')) {
      return;
    }
    const target = qrisSubmissions.find((q) => q.id === submissionId);
    if (!target || target.status !== 'Menunggu Verifikasi') return;
    const nowIso = new Date().toISOString();

    setQrisSubmissions((prev) =>
      prev.map((q) =>
        q.id === submissionId
          ? {
              ...q,
              status: 'Ditolak',
              alasanPenolakan: reason,
              diverifikasiOleh: currentUser.nama,
              tanggalVerifikasi: nowIso,
            }
          : q
      )
    );

    appendAuditLog(
      'QRIS',
      `Menolak bukti QRIS ${formatRupiah(target.nominal)} dari ${target.studentName} dengan alasan: "${reason}".`
    );
    addToast(
      'warning',
      'Bukti QRIS Ditolak',
      `Penolakan telah diberitahukan ke riwayat QRIS ${target.studentName}.`
    );
  };

  // Holiday Week Toggle
  const handleToggleHolidayWeek = (monthId: MonthId, weekIndex: 0 | 1 | 2 | 3) => {
    if (!currentUser || (currentUser.role !== 'bendahara' && currentUser.role !== 'ketua_kelas')) {
      return;
    }
    const curr = [...getHolidayChecklist(holidayWeeks, monthId)] as WeeklyChecklist;
    const nextState = !curr[weekIndex];
    curr[weekIndex] = nextState;
    setHolidayWeeks((prev) => ({
      ...prev,
      [monthId]: curr,
    }));

    const monthLabel =
      CLASS_XII_MONTHS.find((m) => m.id === monthId)?.label || monthId;
    appendAuditLog(
      'Hari Libur',
      `Menandai Minggu ${weekIndex + 1} (${monthLabel}) sebagai ${
        nextState ? 'Minggu Libur (bebas tagihan)' : 'Minggu Aktif'
      }.`
    );
    addToast(
      'info',
      nextState ? 'Minggu Libur Diaktifkan' : 'Minggu Aktif Dikembalikan',
      `Minggu ${weekIndex + 1} (${monthLabel}) ${
        nextState ? 'tidak dihitung dalam tunggakan siswa.' : 'kembali aktif ditagihkan.'
      }`
    );
  };

  // Bayar Rapel (Auto-Allocation across oldest unpaid non-holiday weeks)
  const handlePayRapel = (studentId: string, nominal: number) => {
    if (!currentUser || (currentUser.role !== 'bendahara' && currentUser.role !== 'ketua_kelas')) {
      return;
    }
    const targetStu = students.find((s) => s.id === studentId);
    if (!targetStu) return;

    const maxWeeksToPay = Math.floor(nominal / settings.nominalPerMinggu);
    if (maxWeeksToPay <= 0) return;

    const allocatedSlots: { monthId: MonthId; monthLabel: string; weekIndex: number }[] = [];
    const updatedBulanan: Record<MonthId, WeeklyChecklist> = {
      ...targetStu.pembayaranBulanan,
    };

    for (const m of CLASS_XII_MONTHS) {
      const checks = [...getChecklistForMonth(targetStu, m.id)] as WeeklyChecklist;
      const holidays = getHolidayChecklist(holidayWeeks, m.id);
      let changed = false;
      for (let w = 0; w < 4; w++) {
        if (allocatedSlots.length >= maxWeeksToPay) break;
        if (!holidays[w] && !checks[w]) {
          checks[w] = true;
          changed = true;
          allocatedSlots.push({ monthId: m.id, monthLabel: m.label, weekIndex: w });
        }
      }
      if (changed) {
        updatedBulanan[m.id] = checks;
      }
      if (allocatedSlots.length >= maxWeeksToPay) break;
    }

    if (allocatedSlots.length === 0) {
      addToast('info', 'Tidak Ada Tunggakan', `${targetStu.nama} sudah lunas di seluruh bulan.`);
      return;
    }

    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId ? { ...s, pembayaranBulanan: updatedBulanan } : s
      )
    );

    // Group transactions per allocated month so monthly cashflow remains exact
    const byMonth = new Map<
      MonthId,
      { monthLabel: string; weeks: number[] }
    >();
    for (const slot of allocatedSlots) {
      const entry = byMonth.get(slot.monthId) || {
        monthLabel: slot.monthLabel,
        weeks: [],
      };
      entry.weeks.push(slot.weekIndex + 1);
      byMonth.set(slot.monthId, entry);
    }

    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);
    const createdTransactions: Transaction[] = [];

    byMonth.forEach((info, mId) => {
      const amt = info.weeks.length * settings.nominalPerMinggu;
      createdTransactions.push({
        id: `trx-rapel-${Date.now()}-${mId}`,
        tanggal: today,
        monthId: mId,
        jenis: 'pemasukan',
        kategori: 'Bayar Rapel',
        judul: `Bayar Rapel — ${targetStu.nama} (${info.monthLabel})`,
        keterangan: `Pelunasan otomatis rapel untuk Minggu ${info.weeks.join(', ')} (${info.monthLabel}).`,
        nominal: amt,
        penanggungJawab: currentUser.nama,
        buktiCatatan: `Auto-Alokasi Rapel ${info.weeks.length} minggu`,
        createdAt: nowIso,
      });
    });

    setTransactions((prev) => [...createdTransactions, ...prev]);

    const totalAllocatedAmount = allocatedSlots.length * settings.nominalPerMinggu;
    const summaryLabel = Array.from(byMonth.values())
      .map((v) => `${v.monthLabel} (M${v.weeks.join(',M')})`)
      .join('; ');

    appendAuditLog(
      'Pembayaran Kas',
      `Mencatat Bayar Rapel ${formatRupiah(totalAllocatedAmount)} untuk ${targetStu.nama}: ${summaryLabel}.`
    );
    addToast(
      'success',
      'Bayar Rapel Berhasil Dialokasikan',
      `${allocatedSlots.length} minggu (${formatRupiah(totalAllocatedAmount)}) untuk ${targetStu.nama} otomatis dilunasi.`
    );
  };

  // Checklist Weekly Kas Handlers
  const handleToggleWeekCheck = (
    studentId: string,
    monthId: MonthId,
    weekIndex: 0 | 1 | 2 | 3
  ) => {
    if (!currentUser) return;
    const targetStu = students.find((s) => s.id === studentId);
    if (!targetStu) return;

    const holidays = getHolidayChecklist(holidayWeeks, monthId);
    if (holidays[weekIndex]) {
      addToast(
        'warning',
        'Minggu Libur',
        'Minggu ini ditandai libur dan tidak dapat ditagihkan.'
      );
      return;
    }

    const currentChecks = getChecklistForMonth(targetStu, monthId);
    const nextState = !currentChecks[weekIndex];
    const updatedChecks = [...currentChecks] as WeeklyChecklist;
    updatedChecks[weekIndex] = nextState;

    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? {
              ...s,
              pembayaranBulanan: {
                ...s.pembayaranBulanan,
                [monthId]: updatedChecks,
              },
            }
          : s
      )
    );

    const monthLabel =
      CLASS_XII_MONTHS.find((m) => m.id === monthId)?.label || monthId;

    if (nextState) {
      const nowIso = new Date().toISOString();
      const newTrx: Transaction = {
        id: `trx-kas-${Date.now()}`,
        tanggal: nowIso.slice(0, 10),
        monthId,
        jenis: 'pemasukan',
        kategori: 'Iuran Kas Mingguan',
        judul: `Kas M${weekIndex + 1} (${monthLabel}) — ${targetStu.nama}`,
        keterangan: `Setoran tunai iuran kas Minggu ${weekIndex + 1} bulan ${monthLabel}.`,
        nominal: settings.nominalPerMinggu,
        penanggungJawab: currentUser.nama,
        buktiCatatan: `Absen ${String(targetStu.absen).padStart(2, '0')} · M${weekIndex + 1}`,
        createdAt: nowIso,
      };
      setTransactions((prev) => [newTrx, ...prev]);
    }

    appendAuditLog(
      'Pembayaran Kas',
      `${nextState ? 'Menandai lunas' : 'Membatalkan status'} Kas M${
        weekIndex + 1
      } (${monthLabel}) untuk ${targetStu.nama}.`
    );

    addToast(
      'success',
      nextState ? 'Iuran Mingguan Dicatat' : 'Checklist Mingguan Dibatalkan',
      `${targetStu.nama} · Minggu ${weekIndex + 1} (${monthLabel})`
    );
  };

  const handleBulkPayWeek = (
    studentIds: string[],
    monthId: MonthId,
    weekIndex: 0 | 1 | 2 | 3
  ) => {
    if (!currentUser || studentIds.length === 0) return;
    const holidays = getHolidayChecklist(holidayWeeks, monthId);
    if (holidays[weekIndex]) {
      addToast('warning', 'Minggu Libur', 'Minggu ini ditandai libur.');
      return;
    }

    const targetsToPay = students.filter(
      (s) =>
        studentIds.includes(s.id) &&
        !getChecklistForMonth(s, monthId)[weekIndex]
    );
    if (targetsToPay.length === 0) {
      addToast(
        'info',
        'Sudah Lunas',
        `Semua siswa terpilih sudah lunas pada Minggu ${weekIndex + 1}.`
      );
      return;
    }

    setStudents((prev) =>
      prev.map((s) => {
        if (!studentIds.includes(s.id)) return s;
        const nextChecks = [...getChecklistForMonth(s, monthId)] as WeeklyChecklist;
        nextChecks[weekIndex] = true;
        return {
          ...s,
          pembayaranBulanan: {
            ...s.pembayaranBulanan,
            [monthId]: nextChecks,
          },
        };
      })
    );

    const monthLabel =
      CLASS_XII_MONTHS.find((m) => m.id === monthId)?.label || monthId;
    const totalAmt = targetsToPay.length * settings.nominalPerMinggu;
    const nowIso = new Date().toISOString();

    const newTrx: Transaction = {
      id: `trx-bulkw-${Date.now()}`,
      tanggal: nowIso.slice(0, 10),
      monthId,
      jenis: 'pemasukan',
      kategori: 'Iuran Kas Mingguan',
      judul: `Setoran Massal M${weekIndex + 1} ${monthLabel} (${targetsToPay.length} Siswa)`,
      keterangan: `Pelunasan massal Minggu ${weekIndex + 1} untuk ${targetsToPay.length} siswa.`,
      nominal: totalAmt,
      penanggungJawab: currentUser.nama,
      buktiCatatan: `Aksi Massal M${weekIndex + 1} · ${targetsToPay.length} siswa`,
      createdAt: nowIso,
    };
    setTransactions((prev) => [newTrx, ...prev]);

    appendAuditLog(
      'Pembayaran Kas',
      `Pelunasan massal Minggu ${weekIndex + 1} (${monthLabel}) untuk ${targetsToPay.length} siswa (${formatRupiah(totalAmt)}).`
    );
    addToast(
      'success',
      'Pelunasan Massal Berhasil',
      `${targetsToPay.length} siswa ditandai lunas M${weekIndex + 1} (+${formatRupiah(totalAmt)}).`
    );
  };

  const handleBulkPayFullMonth = (studentIds: string[], monthId: MonthId) => {
    if (!currentUser || studentIds.length === 0) return;
    const holidays = getHolidayChecklist(holidayWeeks, monthId);

    let totalNewlyPaidWeeks = 0;
    let affectedStudentsCount = 0;

    students.forEach((s) => {
      if (!studentIds.includes(s.id)) return;
      const checks = getChecklistForMonth(s, monthId);
      let unpaidActive = 0;
      for (let i = 0; i < 4; i++) {
        if (!holidays[i] && !checks[i]) unpaidActive += 1;
      }
      if (unpaidActive > 0) {
        totalNewlyPaidWeeks += unpaidActive;
        affectedStudentsCount += 1;
      }
    });

    if (totalNewlyPaidWeeks === 0) {
      addToast(
        'info',
        'Sudah Lunas Penuh',
        'Seluruh siswa terpilih sudah melunasi semua minggu aktif bulan ini.'
      );
      return;
    }

    setStudents((prev) =>
      prev.map((s) => {
        if (!studentIds.includes(s.id)) return s;
        const curr = [...getChecklistForMonth(s, monthId)] as WeeklyChecklist;
        const next: WeeklyChecklist = [
          holidays[0] ? curr[0] : true,
          holidays[1] ? curr[1] : true,
          holidays[2] ? curr[2] : true,
          holidays[3] ? curr[3] : true,
        ];
        return {
          ...s,
          pembayaranBulanan: {
            ...s.pembayaranBulanan,
            [monthId]: next,
          },
        };
      })
    );

    const monthLabel =
      CLASS_XII_MONTHS.find((m) => m.id === monthId)?.label || monthId;
    const totalAmt = totalNewlyPaidWeeks * settings.nominalPerMinggu;
    const nowIso = new Date().toISOString();

    const newTrx: Transaction = {
      id: `trx-bulkm-${Date.now()}`,
      tanggal: nowIso.slice(0, 10),
      monthId,
      jenis: 'pemasukan',
      kategori: 'Iuran Kas Bulanan',
      judul: `Pelunasan Penuh ${monthLabel} (${affectedStudentsCount} Siswa)`,
      keterangan: `Pelunasan seluruh minggu aktif tersisa (${totalNewlyPaidWeeks} minggu) untuk ${affectedStudentsCount} siswa.`,
      nominal: totalAmt,
      penanggungJawab: currentUser.nama,
      buktiCatatan: `Pelunasan Massal ${monthLabel}`,
      createdAt: nowIso,
    };
    setTransactions((prev) => [newTrx, ...prev]);

    appendAuditLog(
      'Pembayaran Kas',
      `Menandai Lunas Penuh bulan ${monthLabel} untuk ${affectedStudentsCount} siswa (${formatRupiah(totalAmt)}).`
    );
    addToast(
      'success',
      'Pelunasan Penuh Berhasil',
      `${affectedStudentsCount} siswa lunas ${monthLabel} (+${formatRupiah(totalAmt)}).`
    );
  };

  const handleBulkResetMonth = (studentIds: string[], monthId: MonthId) => {
    const monthLabel =
      CLASS_XII_MONTHS.find((m) => m.id === monthId)?.label || monthId;
    setPendingConfirm({
      judul: `Reset Checklist ${monthLabel}?`,
      deskripsi: `${studentIds.length} siswa terpilih akan dikembalikan statusnya menjadi Belum Bayar untuk bulan ${monthLabel}.`,
      labelKonfirmasi: 'Ya, Reset Status',
      bahaya: true,
      onConfirm: () => {
        setStudents((prev) =>
          prev.map((s) =>
            studentIds.includes(s.id)
              ? {
                  ...s,
                  pembayaranBulanan: {
                    ...s.pembayaranBulanan,
                    [monthId]: [false, false, false, false],
                  },
                }
              : s
          )
        );
        appendAuditLog(
          'Pembayaran Kas',
          `Mereset checklist kas ${monthLabel} untuk ${studentIds.length} siswa.`
        );
        addToast(
          'info',
          'Status Checklist Direset',
          `${studentIds.length} siswa pada ${monthLabel} telah direset.`
        );
        setPendingConfirm(null);
      },
    });
  };

  const handleBulkChangeRole = (studentIds: string[], newRole: StudentRole) => {
    setStudents((prev) =>
      prev.map((s) => (studentIds.includes(s.id) ? { ...s, role: newRole } : s))
    );
    setAccounts((prev) =>
      prev.map((a) =>
        a.studentId && studentIds.includes(a.studentId)
          ? { ...a, role: newRole }
          : a
      )
    );
    appendAuditLog(
      'Data Siswa',
      `Mengubah peran ${studentIds.length} siswa menjadi ${getRoleLabel(newRole)}.`
    );
    addToast(
      'success',
      'Peran Siswa Diperbarui',
      `${studentIds.length} siswa kini berperan sebagai ${getRoleLabel(newRole)}.`
    );
  };

  const handleBulkDeleteStudents = (studentIds: string[]) => {
    setPendingConfirm({
      judul: `Hapus ${studentIds.length} Data Siswa?`,
      deskripsi:
        'Data siswa terpilih beserta akun terdaftar terkait akan dihapus secara permanen.',
      labelKonfirmasi: 'Ya, Hapus Terpilih',
      bahaya: true,
      onConfirm: () => {
        setStudents((prev) => prev.filter((s) => !studentIds.includes(s.id)));
        setAccounts((prev) =>
          prev.filter((a) => !a.studentId || !studentIds.includes(a.studentId))
        );
        appendAuditLog(
          'Data Siswa',
          `Menghapus massal ${studentIds.length} data siswa.`
        );
        addToast(
          'success',
          'Data Siswa Dihapus',
          `${studentIds.length} data siswa berhasil dihapus.`
        );
        setPendingConfirm(null);
      },
    });
  };

  const handleAddStudent = (payload: {
    absen: number;
    nama: string;
    role: StudentRole;
  }) => {
    const newId = `siswa-${Date.now()}`;
    const newStudent: Student = {
      id: newId,
      absen: payload.absen,
      nama: payload.nama,
      role: payload.role,
      pembayaranBulanan: {},
    };
    setStudents((prev) => [...prev, newStudent]);
    appendAuditLog(
      'Data Siswa',
      `Menambahkan siswa baru: ${payload.nama} (Absen ${payload.absen}).`
    );
    addToast(
      'success',
      'Siswa Ditambahkan',
      `${payload.nama} (Absen ${payload.absen}) berhasil ditambahkan.`
    );
  };

  const handleUpdateStudent = (
    studentId: string,
    payload: { absen: number; nama: string; role: StudentRole }
  ) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, ...payload } : s))
    );
    setAccounts((prev) =>
      prev.map((a) =>
        a.studentId === studentId
          ? { ...a, nama: payload.nama, role: payload.role }
          : a
      )
    );
    appendAuditLog(
      'Data Siswa',
      `Memperbarui data siswa ${payload.nama} (Absen ${payload.absen}, Peran: ${getRoleLabel(payload.role)}).`
    );
    addToast(
      'success',
      'Data Siswa Diperbarui',
      `Perubahan data untuk ${payload.nama} telah disimpan.`
    );
  };

  const handleDeleteStudent = (studentId: string) => {
    const target = students.find((s) => s.id === studentId);
    if (!target) return;
    setPendingConfirm({
      judul: `Hapus Data ${target.nama}?`,
      deskripsi:
        'Siswa akan dihapus dari daftar kas PPLG 1 beserta akun terdaftarnya jika ada.',
      labelKonfirmasi: 'Ya, Hapus Siswa',
      bahaya: true,
      onConfirm: () => {
        setStudents((prev) => prev.filter((s) => s.id !== studentId));
        setAccounts((prev) => prev.filter((a) => a.studentId !== studentId));
        appendAuditLog(
          'Data Siswa',
          `Menghapus data siswa ${target.nama} (Absen ${target.absen}).`
        );
        addToast(
          'success',
          'Siswa Dihapus',
          `${target.nama} telah dihapus dari daftar.`
        );
        setPendingConfirm(null);
      },
    });
  };

  // Transactions CRUD
  const handleCreateTransaction = (payload: Omit<Transaction, 'id' | 'createdAt'>) => {
    if (payload.jenis === 'pengeluaran' && payload.nominal > totalSaldo) {
      addToast(
        'error',
        'Transaksi ditolak: Saldo kas tidak mencukupi.',
        `Saldo kas saat ini hanya ${formatRupiah(totalSaldo)}.`
      );
      return;
    }
    const newTrx: Transaction = {
      ...payload,
      id: `trx-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => [newTrx, ...prev]);
    appendAuditLog(
      'Transaksi',
      `Mencatat ${
        payload.jenis === 'pemasukan' ? 'pemasukan' : 'pengeluaran'
      } "${payload.judul}" sebesar ${formatRupiah(payload.nominal)}${
        payload.fotoNota ? ' beserta foto nota' : ''
      }.`
    );
    addToast(
      'success',
      payload.jenis === 'pemasukan' ? 'Pemasukan Dicatat' : 'Pengeluaran Dicatat',
      `${payload.judul} (${formatRupiah(payload.nominal)})`
    );
  };

  const handleUpdateTransaction = (
    id: string,
    payload: Omit<Transaction, 'id' | 'createdAt'>
  ) => {
    const prevTrx = transactions.find((t) => t.id === id);
    if (prevTrx) {
      const saldoWithoutOld =
        totalSaldo - (prevTrx.jenis === 'pemasukan' ? prevTrx.nominal : -prevTrx.nominal);
      const nextSaldo =
        saldoWithoutOld + (payload.jenis === 'pemasukan' ? payload.nominal : -payload.nominal);
      if (nextSaldo < 0) {
        addToast(
          'error',
          'Transaksi ditolak: Saldo kas tidak mencukupi.',
          `Saldo kas tersedia hanya ${formatRupiah(Math.max(0, saldoWithoutOld))}.`
        );
        return;
      }
    }
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...payload } : t))
    );
    appendAuditLog(
      'Transaksi',
      `Memperbarui transaksi "${payload.judul}" (${formatRupiah(payload.nominal)}).`
    );
    addToast(
      'success',
      'Transaksi Diperbarui',
      `${payload.judul} berhasil diperbarui.`
    );
  };

  const handleDeleteTransaction = (id: string) => {
    const target = transactions.find((t) => t.id === id);
    if (!target) return;
    setPendingConfirm({
      judul: 'Hapus Transaksi Ini?',
      deskripsi: `"${target.judul}" sebesar ${formatRupiah(target.nominal)} akan dihapus permanen dari buku kas.`,
      labelKonfirmasi: 'Ya, Hapus Transaksi',
      bahaya: true,
      onConfirm: () => {
        setTransactions((prev) => prev.filter((t) => t.id !== id));
        if (selectedTrxModal?.id === id) setSelectedTrxModal(null);
        appendAuditLog(
          'Transaksi',
          `Menghapus transaksi "${target.judul}" sebesar ${formatRupiah(target.nominal)}.`
        );
        addToast(
          'success',
          'Transaksi Dihapus',
          `${target.judul} telah dihapus dari buku kas.`
        );
        setPendingConfirm(null);
      },
    });
  };

  const handleBulkDeleteTransactions = (ids: string[]) => {
    setPendingConfirm({
      judul: `Hapus ${ids.length} Transaksi Terpilih?`,
      deskripsi:
        'Semua transaksi yang dicentang akan dihapus permanen dan saldo kas otomatis disesuaikan.',
      labelKonfirmasi: 'Ya, Hapus Semua Terpilih',
      bahaya: true,
      onConfirm: () => {
        setTransactions((prev) => prev.filter((t) => !ids.includes(t.id)));
        appendAuditLog(
          'Transaksi',
          `Menghapus massal ${ids.length} transaksi dari buku kas.`
        );
        addToast(
          'success',
          'Transaksi Dihapus',
          `${ids.length} transaksi berhasil dihapus.`
        );
        setPendingConfirm(null);
      },
    });
  };

  const handleBulkUpdateCategory = (
    ids: string[],
    kategori: TransactionCategory
  ) => {
    setTransactions((prev) =>
      prev.map((t) => (ids.includes(t.id) ? { ...t, kategori } : t))
    );
    appendAuditLog(
      'Transaksi',
      `Mengubah kategori ${ids.length} transaksi menjadi "${kategori}".`
    );
    addToast(
      'success',
      'Kategori Diperbarui',
      `${ids.length} transaksi diubah ke kategori "${kategori}".`
    );
  };

  // Forum & Masukan + Anonymous Moderation
  const handleCreateFeedback = (payload: {
    kategori: FeedbackCategory;
    judul: string;
    pesan: string;
    isAnonymous: boolean;
  }) => {
    if (!currentUser) return;
    const isAnon = payload.isAnonymous;
    const newPost: FeedbackPost = {
      id: `fb-${Date.now()}`,
      kategori: payload.kategori,
      judul: payload.judul,
      pesan: payload.pesan,
      authorId: currentUser.id,
      authorName: currentUser.nama,
      authorRole: currentUser.role,
      isAnonymous: isAnon,
      moderationStatus: isAnon ? 'Menunggu Moderasi' : 'Disetujui',
      status: 'Menunggu',
      createdAt: new Date().toISOString(),
    };
    setFeedbacks((prev) => [newPost, ...prev]);

    if (isAnon) {
      appendAuditLog(
        'Forum Moderasi',
        `Kiriman anonim berjudul "${payload.judul}" masuk ke antrean moderasi Ketua Kelas.`
      );
      addToast(
        'info',
        'Masukan Anonim Dikirim ke Moderasi',
        'Pesan anonim akan tampil ke seluruh kelas setelah disetujui Ketua Kelas.'
      );
    } else {
      addToast(
        'success',
        'Laporan & Masukan Terbit',
        'Pesan Anda langsung tampil secara terbuka di forum kelas.'
      );
    }
  };

  const handleModerateAnonymous = (feedbackId: string, approve: boolean) => {
    const target = feedbacks.find((f) => f.id === feedbackId);
    if (!target) return;

    if (approve) {
      setFeedbacks((prev) =>
        prev.map((f) =>
          f.id === feedbackId ? { ...f, moderationStatus: 'Disetujui' } : f
        )
      );
      appendAuditLog(
        'Forum Moderasi',
        `Menyetujui publikasi kiriman anonim "${target.judul}" di Forum Masukan.`
      );
      addToast(
        'success',
        'Kiriman Anonim Disetujui',
        'Pesan sekarang tampil secara publik sebagai "Anonim".'
      );
    } else {
      setPendingConfirm({
        judul: 'Tolak & Hapus Kiriman Anonim?',
        deskripsi: `Kiriman "${target.judul}" tidak akan dipublikasikan ke forum kelas.`,
        labelKonfirmasi: 'Ya, Tolak & Hapus',
        bahaya: true,
        onConfirm: () => {
          setFeedbacks((prev) => prev.filter((f) => f.id !== feedbackId));
          appendAuditLog(
            'Forum Moderasi',
            `Menolak kiriman anonim "${target.judul}" dari antrean moderasi.`
          );
          addToast(
            'info',
            'Kiriman Anonim Ditolak',
            'Pesan telah dihapus dari antrean moderasi.'
          );
          setPendingConfirm(null);
        },
      });
    }
  };

  const handleReplyFeedback = (
    feedbackId: string,
    status: FeedbackStatus,
    balasanKetua: string
  ) => {
    if (!currentUser) return;
    setFeedbacks((prev) =>
      prev.map((f) =>
        f.id === feedbackId
          ? {
              ...f,
              status,
              balasanKetua: balasanKetua || undefined,
              dibalasOleh: balasanKetua ? currentUser.nama : f.dibalasOleh,
              tanggalBalas: balasanKetua
                ? new Date().toISOString().slice(0, 10)
                : f.tanggalBalas,
            }
          : f
      )
    );
    appendAuditLog(
      'Forum Moderasi',
      `Memperbarui tanggapan forum (Status: ${status}).`
    );
    addToast(
      'success',
      'Tanggapan Disimpan',
      'Status dan tanggapan Ketua Kelas telah diperbarui.'
    );
  };

  const handleDeleteFeedback = (feedbackId: string) => {
    const target = feedbacks.find((f) => f.id === feedbackId);
    if (!target) return;
    setPendingConfirm({
      judul: 'Hapus Masukan Ini?',
      deskripsi: `"${target.judul}" akan dihapus dari Forum Laporan & Masukan.`,
      labelKonfirmasi: 'Ya, Hapus',
      bahaya: true,
      onConfirm: () => {
        setFeedbacks((prev) => prev.filter((f) => f.id !== feedbackId));
        appendAuditLog(
          'Forum Moderasi',
          `Menghapus kiriman forum "${target.judul}".`
        );
        addToast('success', 'Masukan Dihapus', 'Kiriman forum telah dihapus.');
        setPendingConfirm(null);
      },
    });
  };

  // Settings & Admin Account Management
  const handleSaveSettings = (next: KasSettings) => {
    setSettings(next);
    setSelectedMonthId(next.bulanAktifId);
    appendAuditLog(
      'Akun & Keamanan',
      `Memperbarui pengaturan kas (Iuran: ${formatRupiah(next.nominalPerMinggu)}/minggu, Bulan Aktif: ${next.bulanAktifId}).`
    );
    addToast(
      'success',
      'Pengaturan Disimpan',
      'Identitas kelas, nominal iuran, dan bulan aktif telah diperbarui.'
    );
  };

  const handleUpdateAccountRole = (accountId: string, role: UserRole) => {
    const targetAcc = accounts.find((a) => a.id === accountId);
    if (!targetAcc) return;
    setAccounts((prev) =>
      prev.map((a) => (a.id === accountId ? { ...a, role } : a))
    );
    if (targetAcc.studentId && role !== 'wali_kelas') {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === targetAcc.studentId ? { ...s, role } : s
        )
      );
    }
    appendAuditLog(
      'Akun & Keamanan',
      `Mengubah hak akses ${targetAcc.nama} menjadi ${getRoleLabel(role)}.`
    );
    addToast(
      'success',
      'Hak Akses Diperbarui',
      `${targetAcc.nama} sekarang memiliki akses ${getRoleLabel(role)}.`
    );
  };

  const handleAdminResetPassword = (accountId: string, newPassword: string) => {
    const target = accounts.find((a) => a.id === accountId);
    if (!target) return;
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === accountId ? { ...a, password: newPassword } : a
      )
    );
    appendAuditLog(
      'Akun & Keamanan',
      `Mereset kata sandi akun ${target.nama} (@${target.username}).`
    );
    addToast(
      'success',
      'Password Direset',
      `Kata sandi baru untuk ${target.nama} telah disimpan.`
    );
  };

  const handleDeleteAccount = (accountId: string) => {
    const target = accounts.find((a) => a.id === accountId);
    if (!target) return;
    setPendingConfirm({
      judul: `Hapus Akun ${target.nama}?`,
      deskripsi:
        'Akun login akan dihapus. Jika merupakan siswa, siswa tersebut dapat melakukan registrasi ulang.',
      labelKonfirmasi: 'Ya, Hapus Akun',
      bahaya: true,
      onConfirm: () => {
        setAccounts((prev) => prev.filter((a) => a.id !== accountId));
        if (target.studentId) {
          setStudents((prev) =>
            prev.map((s) =>
              s.id === target.studentId ? { ...s, accountId: undefined } : s
            )
          );
        }
        appendAuditLog(
          'Akun & Keamanan',
          `Menghapus akun pengguna ${target.nama} (@${target.username}).`
        );
        addToast(
          'success',
          'Akun Dihapus',
          `Akun ${target.nama} telah dihapus.`
        );
        setPendingConfirm(null);
      },
    });
  };

  const handleResetAllData = () => {
    setPendingConfirm({
      judul: 'Reset Data ke Awal Presentasi?',
      deskripsi:
        'Semua perubahan transaksi, status kas Juli–Oktober 2026 (100% lunas), variasi November 2026, verifikasi QRIS, hari libur, log aktivitas, forum laporan, dan akun siswa tambahan akan dikembalikan ke kondisi awal presentasi.',
      labelKonfirmasi: 'Ya, Reset ke Awal',
      bahaya: true,
      onConfirm: () => {
        storageService.clearAll();
        setAccounts(INITIAL_ACCOUNTS);
        setStudents(INITIAL_STUDENTS);
        setTransactions(INITIAL_TRANSACTIONS);
        setQrisSubmissions(INITIAL_QRIS_SUBMISSIONS);
        setHolidayWeeks(INITIAL_HOLIDAY_WEEKS);
        setAuditLogs(INITIAL_AUDIT_LOGS);
        setFeedbacks(INITIAL_FEEDBACKS);
        setSettings(INITIAL_SETTINGS);
        setSelectedMonthId(INITIAL_SETTINGS.bulanAktifId);
        setQrisImage(null);
        setSessionUserId('acc-ketua-1');
        setActiveTab('dashboard');
        addToast(
          'info',
          'Data Demo Direset',
          'Seluruh data aplikasi kembali ke kondisi awal presentasi.'
        );
        setPendingConfirm(null);
      },
    });
  };

  const pendingQrisCount = useMemo(
    () => qrisSubmissions.filter((q) => q.status === 'Menunggu Verifikasi').length,
    [qrisSubmissions]
  );

  const pendingForumBadgeCount = useMemo(() => {
    const waitingModeration = feedbacks.filter(
      (f) => f.moderationStatus === 'Menunggu Moderasi'
    ).length;
    const waitingReply = feedbacks.filter(
      (f) => f.moderationStatus === 'Disetujui' && f.status === 'Menunggu'
    ).length;
    return waitingModeration + waitingReply;
  }, [feedbacks]);

  return (
    <>
      {!currentUser ? (
        <AuthPage
          accounts={accounts}
          students={students}
          settings={settings}
          totalSaldo={totalSaldo}
          onLogin={handleLogin}
          onRegisterStudent={handleRegisterStudent}
        />
      ) : (
        <Layout
          currentUser={currentUser}
          activeTab={activeTab}
          settings={settings}
          pendingQrisCount={pendingQrisCount}
          pendingForumBadgeCount={pendingForumBadgeCount}
          onChangeTab={setActiveTab}
          onLogout={handleLogout}
          onOpenChangePassword={() => setChangePassModalOpen(true)}
          onQuickNewTransaction={() => {
            setActiveTab('transaksi');
            setQuickCreateTrigger((n) => n + 1);
          }}
        >
          {activeTab === 'dashboard' && (
            <DashboardView
              currentUser={currentUser}
              students={students}
              transactions={transactions}
              holidayWeeks={holidayWeeks}
              qrisSubmissions={qrisSubmissions}
              qrisImage={qrisImage}
              feedbacks={feedbacks}
              auditLogs={auditLogs}
              settings={settings}
              onNavigate={setActiveTab}
              onSelectTransaction={(trx) => {
                setSelectedTrxModal(trx);
                setActiveTab('transaksi');
              }}
              onUpdateQrisImage={handleUpdateQrisImage}
            />
          )}

          {activeTab === 'pembayaran' && (
            <PembayaranKasView
              currentUser={currentUser}
              students={students}
              holidayWeeks={holidayWeeks}
              qrisSubmissions={qrisSubmissions}
              settings={settings}
              selectedMonthId={selectedMonthId}
              onSelectMonthId={setSelectedMonthId}
              onToggleWeekCheck={handleToggleWeekCheck}
              onToggleHolidayWeek={handleToggleHolidayWeek}
              onPayRapel={handlePayRapel}
              onBulkPayWeek={handleBulkPayWeek}
              onBulkPayFullMonth={handleBulkPayFullMonth}
              onBulkResetMonth={handleBulkResetMonth}
              onBulkChangeRole={handleBulkChangeRole}
              onBulkDeleteStudents={handleBulkDeleteStudents}
              onAddStudent={handleAddStudent}
              onUpdateStudent={handleUpdateStudent}
              onDeleteStudent={handleDeleteStudent}
              onCopyWhatsAppSuccess={() =>
                addToast(
                  'success',
                  'Teks Pengingat Disalin',
                  'Pesan rekap tunggakan siap ditempel ke grup WhatsApp kelas.'
                )
              }
            />
          )}

          {activeTab === 'bayar_qris' && (
            <BayarQrisView
              currentUser={currentUser}
              students={students}
              holidayWeeks={holidayWeeks}
              qrisSubmissions={qrisSubmissions}
              qrisImage={qrisImage}
              settings={settings}
              onSubmitQris={handleSubmitQris}
            />
          )}

          {activeTab === 'verifikasi_qris' && (
            <VerifikasiQrisView
              currentUser={currentUser}
              submissions={qrisSubmissions}
              onApprove={handleApproveQris}
              onReject={handleRejectQris}
            />
          )}

          {activeTab === 'transaksi' && (
            <TransactionsView
              currentUser={currentUser}
              transactions={transactions}
              externalCreateTrigger={quickCreateTrigger}
              selectedTransactionModal={selectedTrxModal}
              onSetSelectedTransactionModal={setSelectedTrxModal}
              onCreateTransaction={handleCreateTransaction}
              onUpdateTransaction={handleUpdateTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onBulkDeleteTransactions={handleBulkDeleteTransactions}
              onBulkUpdateCategory={handleBulkUpdateCategory}
            />
          )}

          {activeTab === 'forum' && (
            <ForumMasukanView
              currentUser={currentUser}
              feedbacks={feedbacks}
              onCreateFeedback={handleCreateFeedback}
              onModerateAnonymous={handleModerateAnonymous}
              onReplyFeedback={handleReplyFeedback}
              onDeleteFeedback={handleDeleteFeedback}
            />
          )}

          {activeTab === 'audit_log' && <AuditLogView logs={auditLogs} />}

          {activeTab === 'cetak' && (
            <ReportsView
              students={students}
              transactions={transactions}
              holidayWeeks={holidayWeeks}
              qrisSubmissions={qrisSubmissions}
              settings={settings}
            />
          )}

          {activeTab === 'pengaturan' && (
            <SettingsView
              currentUser={currentUser}
              settings={settings}
              accounts={accounts}
              onSaveSettings={handleSaveSettings}
              onUpdateAccountRole={handleUpdateAccountRole}
              onAdminResetPassword={handleAdminResetPassword}
              onDeleteAccount={handleDeleteAccount}
              onResetAllData={handleResetAllData}
            />
          )}
        </Layout>
      )}

      {/* Global Change Password Modal */}
      {currentUser && (
        <ChangePasswordModal
          open={changePassModalOpen}
          currentUser={currentUser}
          onClose={() => setChangePassModalOpen(false)}
          onChangePassword={handleChangeOwnPassword}
        />
      )}

      {/* Global Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(pendingConfirm)}
        judul={pendingConfirm?.judul || ''}
        deskripsi={pendingConfirm?.deskripsi || ''}
        labelKonfirmasi={pendingConfirm?.labelKonfirmasi}
        bahaya={pendingConfirm?.bahaya}
        onConfirm={() => pendingConfirm?.onConfirm()}
        onCancel={() => setPendingConfirm(null)}
      />

      {/* Global Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
