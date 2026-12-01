import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarOff,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit2,
  Layers,
  MessageSquareShare,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import {
  KasSettings,
  MonthId,
  QrisSubmission,
  Student,
  StudentRole,
  UserAccount,
  WeeklyChecklist,
} from '../types/kas';
import {
  buildWhatsAppArrearsText,
  exportMonthlyStudentsToCSV,
  formatRupiah,
  getRoleLabel,
} from '../utils/format';
import {
  CLASS_XII_MONTHS,
  getChecklistForMonth,
  getHolidayChecklist,
  getMonthArrearsAmount,
  getMonthPaidAmount,
  getMonthlyPaymentStatus,
} from '../utils/months';

interface PembayaranKasViewProps {
  currentUser: UserAccount;
  students: Student[];
  holidayWeeks: Record<MonthId, WeeklyChecklist>;
  qrisSubmissions: QrisSubmission[];
  settings: KasSettings;
  selectedMonthId: MonthId;
  onSelectMonthId: (monthId: MonthId) => void;
  onToggleWeekCheck: (studentId: string, monthId: MonthId, weekIndex: 0 | 1 | 2 | 3) => void;
  onToggleHolidayWeek: (monthId: MonthId, weekIndex: 0 | 1 | 2 | 3) => void;
  onPayRapel: (studentId: string, nominal: number) => void;
  onBulkPayWeek: (
    studentIds: string[],
    monthId: MonthId,
    weekIndex: 0 | 1 | 2 | 3
  ) => void;
  onBulkPayFullMonth: (studentIds: string[], monthId: MonthId) => void;
  onBulkResetMonth: (studentIds: string[], monthId: MonthId) => void;
  onBulkChangeRole: (studentIds: string[], newRole: StudentRole) => void;
  onBulkDeleteStudents: (studentIds: string[]) => void;
  onAddStudent: (payload: { absen: number; nama: string; role: StudentRole }) => void;
  onUpdateStudent: (
    studentId: string,
    payload: { absen: number; nama: string; role: StudentRole }
  ) => void;
  onDeleteStudent: (studentId: string) => void;
  onCopyWhatsAppSuccess: () => void;
}

export function PembayaranKasView({
  currentUser,
  students,
  holidayWeeks,
  qrisSubmissions,
  settings,
  selectedMonthId,
  onSelectMonthId,
  onToggleWeekCheck,
  onToggleHolidayWeek,
  onPayRapel,
  onBulkPayWeek,
  onBulkPayFullMonth,
  onBulkResetMonth,
  onBulkChangeRole,
  onBulkDeleteStudents,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onCopyWhatsAppSuccess,
}: PembayaranKasViewProps) {
  const isKetua = currentUser.role === 'ketua_kelas';
  const canManagePayment =
    currentUser.role === 'ketua_kelas' || currentUser.role === 'bendahara';

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'semua' | 'lunas' | 'menunggu' | 'kurang' | 'belum'
  >('semua');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkWeekIndex, setBulkWeekIndex] = useState<0 | 1 | 2 | 3>(0);

  // Rapel modal
  const [rapelStudent, setRapelStudent] = useState<Student | null>(null);
  const [rapelNominal, setRapelNominal] = useState('15000');

  // WA preview modal
  const [waModalOpen, setWaModalOpen] = useState(false);

  // Add/Edit Student modal (Ketua Kelas)
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formAbsen, setFormAbsen] = useState<number>(37);
  const [formNama, setFormNama] = useState('');
  const [formRole, setFormRole] = useState<StudentRole>('siswa');
  const [formError, setFormError] = useState('');

  // Bulk Role modal (Ketua Kelas)
  const [showBulkRoleModal, setShowBulkRoleModal] = useState(false);
  const [bulkRoleTarget, setBulkRoleTarget] = useState<StudentRole>('siswa');

  const selectAllRef = useRef<HTMLInputElement>(null);

  const activeMonth = useMemo(
    () =>
      CLASS_XII_MONTHS.find((m) => m.id === selectedMonthId) ||
      CLASS_XII_MONTHS[CLASS_XII_MONTHS.length - 1],
    [selectedMonthId]
  );

  const holidays = getHolidayChecklist(holidayWeeks, activeMonth.id);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...students]
      .sort((a, b) => a.absen - b.absen)
      .filter((s) => {
        const matchQuery =
          !q ||
          s.nama.toLowerCase().includes(q) ||
          String(s.absen).padStart(2, '0').includes(q);

        const status = getMonthlyPaymentStatus(
          s,
          activeMonth.id,
          holidayWeeks,
          qrisSubmissions
        );
        const matchStatus =
          statusFilter === 'semua' ||
          (statusFilter === 'lunas' && status === 'Lunas') ||
          (statusFilter === 'menunggu' && status === 'Menunggu Verifikasi') ||
          (statusFilter === 'kurang' && status === 'Kurang') ||
          (statusFilter === 'belum' && status === 'Belum Bayar');

        return matchQuery && matchStatus;
      });
  }, [students, searchQuery, statusFilter, activeMonth.id, holidayWeeks, qrisSubmissions]);

  useEffect(() => {
    const visibleSet = new Set(filteredStudents.map((s) => s.id));
    setSelectedIds((prev) => {
      const next = new Set(Array.from(prev).filter((id) => visibleSet.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [filteredStudents]);

  const allVisibleSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every((s) => selectedIds.has(s.id));

  const someVisibleSelected =
    filteredStudents.some((s) => selectedIds.has(s.id)) && !allVisibleSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredStudents.map((s) => s.id)));
    }
  };

  const handleToggleRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const monthTotals = useMemo(() => {
    let lunas = 0;
    let menunggu = 0;
    let kurang = 0;
    let belum = 0;
    let collected = 0;
    for (const s of students) {
      collected += getMonthPaidAmount(
        s,
        activeMonth.id,
        settings.nominalPerMinggu,
        holidayWeeks
      );
      const st = getMonthlyPaymentStatus(
        s,
        activeMonth.id,
        holidayWeeks,
        qrisSubmissions
      );
      if (st === 'Lunas') lunas += 1;
      else if (st === 'Menunggu Verifikasi') menunggu += 1;
      else if (st === 'Kurang') kurang += 1;
      else belum += 1;
    }
    return { lunas, menunggu, kurang, belum, collected };
  }, [students, activeMonth.id, settings.nominalPerMinggu, holidayWeeks, qrisSubmissions]);

  // Compute Rapel auto-allocation preview across Jul-Nov 2026
  const rapelPreview = useMemo(() => {
    if (!rapelStudent) return { allocations: [] as string[], weeksCount: 0, totalUsed: 0 };
    const amount = Math.max(0, Number(rapelNominal) || 0);
    const maxWeeks = Math.floor(amount / settings.nominalPerMinggu);
    if (maxWeeks <= 0) return { allocations: [], weeksCount: 0, totalUsed: 0 };

    const allocations: string[] = [];
    for (const m of CLASS_XII_MONTHS) {
      const checks = getChecklistForMonth(rapelStudent, m.id);
      const hols = getHolidayChecklist(holidayWeeks, m.id);
      for (let w = 0; w < 4; w++) {
        if (!hols[w] && !checks[w] && allocations.length < maxWeeks) {
          allocations.push(`${m.shortLabel} Minggu ${w + 1}`);
        }
      }
    }
    return {
      allocations,
      weeksCount: allocations.length,
      totalUsed: allocations.length * settings.nominalPerMinggu,
    };
  }, [rapelStudent, rapelNominal, settings.nominalPerMinggu, holidayWeeks]);

  const waText = useMemo(
    () =>
      buildWhatsAppArrearsText(
        students,
        activeMonth,
        holidayWeeks,
        qrisSubmissions,
        settings.nominalPerMinggu
      ),
    [students, activeMonth, holidayWeeks, qrisSubmissions, settings.nominalPerMinggu]
  );

  const handleCopyWaQuick = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(waText).then(
        () => onCopyWhatsAppSuccess(),
        () => setWaModalOpen(true)
      );
    } else {
      setWaModalOpen(true);
    }
  };

  const openCreateStudent = () => {
    const maxAbsen = students.reduce((max, s) => Math.max(max, s.absen), 0);
    setEditingStudent(null);
    setFormAbsen(maxAbsen + 1);
    setFormNama('');
    setFormRole('siswa');
    setFormError('');
    setStudentModalOpen(true);
  };

  const openEditStudent = (stu: Student) => {
    setEditingStudent(stu);
    setFormAbsen(stu.absen);
    setFormNama(stu.nama);
    setFormRole(stu.role);
    setFormError('');
    setStudentModalOpen(true);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanName = formNama.trim().toUpperCase();
    if (!cleanName) {
      setFormError('Nama lengkap siswa wajib diisi.');
      return;
    }
    if (!formAbsen || formAbsen < 1) {
      setFormError('Nomor absen minimal 1.');
      return;
    }

    if (editingStudent) {
      onUpdateStudent(editingStudent.id, {
        absen: Number(formAbsen),
        nama: cleanName,
        role: formRole,
      });
    } else {
      onAddStudent({
        absen: Number(formAbsen),
        nama: cleanName,
        role: formRole,
      });
    }
    setStudentModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 lg:flex-row lg:items-center">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Checklist & Rekap Iuran Mingguan · {activeMonth.label}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            Kelas XII TA {activeMonth.tahunAjaran} · Terkumpul{' '}
            <span className="font-semibold text-emerald-700">
              {formatRupiah(monthTotals.collected)}
            </span>{' '}
            · {monthTotals.lunas} Lunas, {monthTotals.menunggu} Menunggu QRIS,{' '}
            {monthTotals.kurang} Kurang, {monthTotals.belum} Belum
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManagePayment && (
            <button
              type="button"
              onClick={handleCopyWaQuick}
              onContextMenu={(e) => {
                e.preventDefault();
                setWaModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white whitespace-nowrap"
            >
              <MessageSquareShare className="h-3.5 w-3.5" />
              Salin Rekap Tunggakan (WhatsApp)
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              exportMonthlyStudentsToCSV(
                students,
                activeMonth,
                holidayWeeks,
                qrisSubmissions,
                settings.nominalPerMinggu,
                `rekap-kas-${activeMonth.id}.csv`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Ekspor CSV
          </button>

          {isKetua && (
            <button
              type="button"
              onClick={openCreateStudent}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Siswa
            </button>
          )}
        </div>
      </div>

      {/* Holiday Weeks Control Strip (Bendahara & Ketua Kelas) */}
      {canManagePayment && (
        <div className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <CalendarOff className="h-4 w-4 text-slate-500 shrink-0" />
            <span>
              <strong className="font-semibold text-slate-900">Tandai Minggu Libur:</strong>{' '}
              Minggu libur sekolah tidak dihitung sebagai tunggakan pada {activeMonth.label}.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {([0, 1, 2, 3] as const).map((idx) => {
              const isHol = holidays[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onToggleHolidayWeek(activeMonth.id, idx)}
                  className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    isHol
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {isHol ? `Minggu ${idx + 1}: Libur` : `Minggu ${idx + 1}: Aktif`}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search, Month Selector (Juli - Nov 2026) & Status Filter */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ketik nama atau no. absen (live)..."
              aria-label="Cari nama atau nomor absen siswa"
              className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Bersihkan pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
            {filteredStudents.length}/{students.length} siswa
          </span>

          <div className="flex items-center gap-2">
            <label
              htmlFor="month-select"
              className="text-xs font-medium text-slate-600 whitespace-nowrap"
            >
              Bulan:
            </label>
            <select
              id="month-select"
              value={activeMonth.id}
              onChange={(e) => onSelectMonthId(e.target.value)}
              className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
            >
              {[...CLASS_XII_MONTHS].reverse().map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} {m.id === settings.bulanAktifId ? '(Bulan Berjalan)' : '(100% Lunas)'}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 self-start rounded-md bg-slate-100 p-1 xl:self-auto">
          {(
            [
              { id: 'semua', label: `Semua (${students.length})` },
              { id: 'lunas', label: `Lunas (${monthTotals.lunas})` },
              { id: 'menunggu', label: `QRIS (${monthTotals.menunggu})` },
              { id: 'kurang', label: `Kurang (${monthTotals.kurang})` },
              { id: 'belum', label: `Belum (${monthTotals.belum})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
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

      {/* Multi-Select Bulk Action Bar */}
      {canManagePayment && selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/75 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
            <span className="tabular-nums">{selectedIds.size} siswa dipilih</span>
            <span className="text-slate-400">·</span>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="font-medium text-slate-600 hover:text-slate-900 hover:underline"
            >
              Batalkan pilihan
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-md border border-slate-200 bg-white overflow-hidden">
              <select
                value={bulkWeekIndex}
                onChange={(e) => setBulkWeekIndex(Number(e.target.value) as 0 | 1 | 2 | 3)}
                aria-label="Pilih minggu untuk pelunasan massal"
                className="border-r border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none"
              >
                <option value={0}>Minggu 1</option>
                <option value={1}>Minggu 2</option>
                <option value={2}>Minggu 3</option>
                <option value={3}>Minggu 4</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  onBulkPayWeek(Array.from(selectedIds), activeMonth.id, bulkWeekIndex);
                  setSelectedIds(new Set());
                }}
                className="bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                Lunasi Minggu Terpilih (5K)
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onBulkPayFullMonth(Array.from(selectedIds), activeMonth.id);
                setSelectedIds(new Set());
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
            >
              <Check className="h-3.5 w-3.5" />
              Lunasi 1 Bulan Penuh (20K)
            </button>

            <button
              type="button"
              onClick={() => {
                onBulkResetMonth(Array.from(selectedIds), activeMonth.id);
                setSelectedIds(new Set());
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Kosongkan Bulan Ini
            </button>

            {isKetua && (
              <>
                <button
                  type="button"
                  onClick={() => setShowBulkRoleModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                >
                  <UserCog className="h-3.5 w-3.5" />
                  Ubah Role
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onBulkDeleteStudents(Array.from(selectedIds));
                    setSelectedIds(new Set());
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus Terpilih
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Weekly Checklist Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                {canManagePayment && (
                  <th className="w-10 px-4 py-3 text-center">
                    <input
                      ref={selectAllRef}
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={handleToggleSelectAll}
                      aria-label="Pilih semua siswa"
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                    />
                  </th>
                )}
                <th className="w-12 px-3 py-3 text-center">No</th>
                <th className="px-4 py-3 min-w-[200px]">Nama Lengkap Siswa</th>
                {[0, 1, 2, 3].map((idx) => (
                  <th key={idx} className="px-3 py-3 text-center whitespace-nowrap">
                    M{idx + 1} {holidays[idx] ? '(Libur)' : '(5K)'}
                  </th>
                ))}
                <th className="px-4 py-3 text-right whitespace-nowrap">Terbayar</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Kurang</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                {canManagePayment && <th className="px-4 py-3 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManagePayment ? 11 : 9}
                    className="px-6 py-12 text-center text-sm text-slate-500"
                  >
                    Tidak ada siswa yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((stu) => {
                  const checks = getChecklistForMonth(stu, activeMonth.id);
                  const totalPaid = getMonthPaidAmount(
                    stu,
                    activeMonth.id,
                    settings.nominalPerMinggu,
                    holidayWeeks
                  );
                  const arrears = getMonthArrearsAmount(
                    stu,
                    activeMonth.id,
                    holidayWeeks,
                    settings.nominalPerMinggu
                  );
                  const status = getMonthlyPaymentStatus(
                    stu,
                    activeMonth.id,
                    holidayWeeks,
                    qrisSubmissions
                  );
                  const isSelected = selectedIds.has(stu.id);
                  const isSelf = currentUser.studentId === stu.id;

                  return (
                    <tr
                      key={stu.id}
                      className={`transition-colors ${
                        isSelected
                          ? 'bg-emerald-50/40'
                          : isSelf
                          ? 'bg-slate-50/75'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      {canManagePayment && (
                        <td className="px-4 py-2.5 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleRow(stu.id)}
                            aria-label={`Pilih ${stu.nama}`}
                            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                          />
                        </td>
                      )}

                      <td className="px-3 py-2.5 text-center text-xs font-medium text-slate-500 tabular-nums">
                        {String(stu.absen).padStart(2, '0')}
                      </td>

                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-900">
                          {stu.nama}{' '}
                          {isSelf && (
                            <span className="ml-1 text-xs font-semibold text-emerald-700">
                              (Anda)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {getRoleLabel(stu.role)} ·{' '}
                          {stu.accountId ? 'Akun aktif' : 'Belum registrasi'}
                        </div>
                      </td>

                      {([0, 1, 2, 3] as const).map((weekIdx) => {
                        const isHol = holidays[weekIdx];
                        const checked = checks[weekIdx];
                        if (isHol) {
                          return (
                            <td key={weekIdx} className="px-3 py-2.5 text-center">
                              <span className="inline-flex h-7 items-center justify-center rounded border border-slate-200 bg-slate-100 px-2 text-[11px] font-medium text-slate-500">
                                Libur
                              </span>
                            </td>
                          );
                        }

                        return (
                          <td key={weekIdx} className="px-3 py-2.5 text-center">
                            <button
                              type="button"
                              disabled={!canManagePayment}
                              onClick={() =>
                                canManagePayment &&
                                onToggleWeekCheck(stu.id, activeMonth.id, weekIdx)
                              }
                              aria-label={`${stu.nama} Minggu ${weekIdx + 1}: ${
                                checked ? 'Lunas' : 'Belum'
                              }`}
                              className={`inline-flex h-7 w-7 items-center justify-center rounded border text-xs font-semibold transition-colors ${
                                checked
                                  ? 'border-emerald-600 bg-emerald-600 text-white'
                                  : 'border-slate-300 bg-white text-slate-400'
                              } ${
                                canManagePayment
                                  ? 'cursor-pointer hover:opacity-85'
                                  : 'cursor-default'
                              }`}
                            >
                              {checked ? <Check className="h-3.5 w-3.5" /> : '—'}
                            </button>
                          </td>
                        );
                      })}

                      <td className="px-4 py-2.5 text-right text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatRupiah(totalPaid)}
                      </td>

                      <td className="px-4 py-2.5 text-right text-xs font-semibold tabular-nums whitespace-nowrap">
                        <span className={arrears > 0 ? 'text-red-600' : 'text-slate-400'}>
                          {formatRupiah(arrears)}
                        </span>
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {status === 'Lunas' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Lunas
                          </span>
                        ) : status === 'Menunggu Verifikasi' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                            <Clock className="h-3.5 w-3.5" />
                            Menunggu Verifikasi
                          </span>
                        ) : status === 'Kurang' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                            <AlertCircle className="h-3.5 w-3.5" />
                            Kurang
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600">
                            <Clock className="h-3.5 w-3.5" />
                            Belum Bayar
                          </span>
                        )}
                      </td>

                      {canManagePayment && (
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setRapelStudent(stu);
                                setRapelNominal('15000');
                              }}
                              title="Bayar Rapel (Auto-Alokasi)"
                              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
                            >
                              <Layers className="h-3 w-3" />
                              Rapel
                            </button>

                            {isKetua && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditStudent(stu)}
                                  className="rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                                  aria-label={`Edit ${stu.nama}`}
                                  title="Edit Siswa"
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteStudent(stu.id)}
                                  className="rounded p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                  aria-label={`Hapus ${stu.nama}`}
                                  title="Hapus Siswa"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bayar Rapel (Auto-Alokasi) Modal */}
      {rapelStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Bayar Rapel (Auto-Alokasi)
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {rapelStudent.nama} · Sistem otomatis melunasi minggu terlama yang masih kosong (Juli–November 2026).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRapelStudent(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nominal Pembayaran Rapel (Kelipatan {formatRupiah(settings.nominalPerMinggu)}) *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={rapelNominal}
                  onChange={(e) => setRapelNominal(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder={`Contoh: ${settings.nominalPerMinggu * 3}`}
                  className={`mt-1.5 block w-full rounded-md border px-3 py-2 text-sm tabular-nums focus:outline-none ${
                    !rapelNominal.trim() ||
                    Number(rapelNominal) <= 0 ||
                    Number(rapelNominal) < settings.nominalPerMinggu
                      ? 'border-red-400 focus:border-red-600'
                      : 'border-slate-200 focus:border-emerald-600'
                  }`}
                />
                {!rapelNominal.trim() ? (
                  <p className="mt-1 text-[11px] font-medium text-red-600">
                    Nominal rapel wajib diisi.
                  </p>
                ) : Number(rapelNominal) <= 0 ? (
                  <p className="mt-1 text-[11px] font-medium text-red-600">
                    Nominal tidak boleh Rp 0 atau bernilai negatif.
                  </p>
                ) : Number(rapelNominal) < settings.nominalPerMinggu ? (
                  <p className="mt-1 text-[11px] font-medium text-red-600">
                    Nominal minimal {formatRupiah(settings.nominalPerMinggu)} (1 minggu).
                  </p>
                ) : null}
              </div>

              <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2">
                <p className="font-semibold text-slate-900">
                  Pratinjau Alokasi Otomatis ({rapelPreview.weeksCount} minggu ={' '}
                  {formatRupiah(rapelPreview.totalUsed)}):
                </p>
                {rapelPreview.allocations.length === 0 ? (
                  <p className="text-slate-500">
                    Tidak ada minggu kosong yang tersedia atau nominal kurang dari {formatRupiah(settings.nominalPerMinggu)}.
                  </p>
                ) : (
                  <ul className="space-y-1 text-emerald-700 font-medium">
                    {rapelPreview.allocations.map((label) => (
                      <li key={label} className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5" />
                        <span>{label} ({formatRupiah(settings.nominalPerMinggu)})</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRapelStudent(null)}
                  className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={Number(rapelNominal) <= 0 || rapelPreview.weeksCount === 0}
                  onClick={() => {
                    onPayRapel(rapelStudent.id, rapelPreview.totalUsed);
                    setRapelStudent(null);
                  }}
                  className="rounded-md bg-emerald-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                >
                  Proses Bayar Rapel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Preview Fallback Modal */}
      {waModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                Format Pesan Tagihan WhatsApp
              </h3>
              <button
                type="button"
                onClick={() => setWaModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <textarea
              readOnly
              rows={10}
              value={waText}
              className="mt-4 w-full rounded-md border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWaModalOpen(false)}
                className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(waText);
                  onCopyWhatsAppSuccess();
                  setWaModalOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-700"
              >
                <Copy className="h-3.5 w-3.5" />
                Salin Teks
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Student Modal (Ketua Kelas) */}
      {studentModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                {editingStudent ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setStudentModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="mt-4 space-y-4">
              {formError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700">Nomor Absen</label>
                <input
                  type="number"
                  min={1}
                  value={formAbsen}
                  onChange={(e) => setFormAbsen(Number(e.target.value))}
                  className="mt-1.5 block w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nama Lengkap Siswa
                </label>
                <input
                  type="text"
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  placeholder="Contoh: BUDI SANTOSO"
                  className="mt-1.5 block w-full rounded-md border border-slate-200 px-3 py-2 text-sm uppercase focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Peran di Kelas</label>
                <select
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value as StudentRole)}
                  className="mt-1.5 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  <option value="siswa">Siswa (Anggota Kelas)</option>
                  <option value="bendahara">Bendahara (Pengelola Keuangan)</option>
                  <option value="ketua_kelas">Ketua Kelas (Super Admin)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStudentModalOpen(false)}
                  className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
                >
                  {editingStudent ? 'Simpan Perubahan' : 'Tambah Siswa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Change Role Modal (Ketua Kelas) */}
      {showBulkRoleModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-base font-semibold text-slate-900">
              Ubah Role ({selectedIds.size} Siswa Terpilih)
            </h3>
            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700">Role Baru</label>
              <select
                value={bulkRoleTarget}
                onChange={(e) => setBulkRoleTarget(e.target.value as StudentRole)}
                className="mt-1.5 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                <option value="siswa">Siswa (Anggota Kelas)</option>
                <option value="bendahara">Bendahara (Pengelola Keuangan)</option>
                <option value="ketua_kelas">Ketua Kelas (Super Admin)</option>
              </select>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkRoleModal(false)}
                className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onBulkChangeRole(Array.from(selectedIds), bulkRoleTarget);
                  setShowBulkRoleModal(false);
                  setSelectedIds(new Set());
                }}
                className="rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                Terapkan Role
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
