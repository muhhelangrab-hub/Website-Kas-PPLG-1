import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Edit2,
  Eye,
  FileImage,
  ImagePlus,
  Plus,
  Printer,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  Transaction,
  TransactionCategory,
  TransactionType,
  UserAccount,
} from '../types/kas';
import {
  exportTransactionsToCSV,
  formatRupiah,
  formatTanggal,
} from '../utils/format';
import { compressImageToDataUrl } from '../utils/imageCompress';
import { CLASS_XII_MONTHS, CURRENT_ACTIVE_MONTH_ID } from '../utils/months';

export const TRANSACTION_CATEGORIES: TransactionCategory[] = [
  'Iuran Kas Mingguan',
  'Iuran Kas Bulanan',
  'Pembayaran QRIS',
  'Bayar Rapel',
  'Iuran Tambahan',
  'Donasi / Sisa Kegiatan',
  'Alat Tulis & Spidol',
  'Kebersihan & Kesehatan',
  'Konsumsi & Galon',
  'Fotokopi & Modul',
  'Perlengkapan Lab / Kelas',
  'Lainnya',
];

interface TransactionsViewProps {
  currentUser: UserAccount;
  transactions: Transaction[];
  externalCreateTrigger?: number;
  selectedTransactionModal: Transaction | null;
  onSetSelectedTransactionModal: (trx: Transaction | null) => void;
  onCreateTransaction: (payload: Omit<Transaction, 'id' | 'createdAt'>) => void;
  onUpdateTransaction: (
    id: string,
    payload: Omit<Transaction, 'id' | 'createdAt'>
  ) => void;
  onDeleteTransaction: (id: string) => void;
  onBulkDeleteTransactions: (ids: string[]) => void;
  onBulkUpdateCategory: (ids: string[], kategori: TransactionCategory) => void;
}

export function TransactionsView({
  currentUser,
  transactions,
  externalCreateTrigger,
  selectedTransactionModal,
  onSetSelectedTransactionModal,
  onCreateTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onBulkDeleteTransactions,
  onBulkUpdateCategory,
}: TransactionsViewProps) {
  const canEdit =
    currentUser.role === 'ketua_kelas' || currentUser.role === 'bendahara';

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'semua' | TransactionType>('semua');
  const [categoryFilter, setCategoryFilter] = useState<string>('semua');
  const [monthFilter, setMonthFilter] = useState<string>('semua');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Create / Edit Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingTrx, setEditingTrx] = useState<Transaction | null>(null);
  const [jenis, setJenis] = useState<TransactionType>('pengeluaran');
  const [tanggal, setTanggal] = useState('2026-11-29');
  const [monthId, setMonthId] = useState<string>(CURRENT_ACTIVE_MONTH_ID);
  const [kategori, setKategori] = useState<TransactionCategory>('Alat Tulis & Spidol');
  const [judul, setJudul] = useState('');
  const [nominal, setNominal] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [buktiCatatan, setBuktiCatatan] = useState('');
  const [fotoNota, setFotoNota] = useState('');
  const [compressingNota, setCompressingNota] = useState(false);
  const [penanggungJawab, setPenanggungJawab] = useState(currentUser.nama);
  const [formError, setFormError] = useState('');
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // Bulk category modal
  const [showBulkCatModal, setShowBulkCatModal] = useState(false);
  const [bulkCatTarget, setBulkCatTarget] = useState<TransactionCategory>('Lainnya');

  const selectAllRef = useRef<HTMLInputElement>(null);

  const currentTotalSaldo = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    for (const t of transactions) {
      if (t.jenis === 'pemasukan') masuk += t.nominal;
      else keluar += t.nominal;
    }
    return masuk - keluar;
  }, [transactions]);

  const availableSaldoForForm = useMemo(() => {
    if (!editingTrx) return currentTotalSaldo;
    return (
      currentTotalSaldo -
      (editingTrx.jenis === 'pemasukan' ? editingTrx.nominal : -editingTrx.nominal)
    );
  }, [currentTotalSaldo, editingTrx]);

  const openCreateModal = () => {
    setEditingTrx(null);
    setJenis('pengeluaran');
    setTanggal(new Date().toISOString().slice(0, 10));
    setMonthId(CURRENT_ACTIVE_MONTH_ID);
    setKategori('Alat Tulis & Spidol');
    setJudul('');
    setNominal('');
    setKeterangan('');
    setBuktiCatatan('');
    setFotoNota('');
    setPenanggungJawab(currentUser.nama);
    setFormError('');
    setTouchedFields({});
    setSubmitAttempted(false);
    setFormOpen(true);
  };

  useEffect(() => {
    if (externalCreateTrigger && externalCreateTrigger > 0 && canEdit) {
      openCreateModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalCreateTrigger]);

  const openEditModal = (trx: Transaction) => {
    setEditingTrx(trx);
    setJenis(trx.jenis);
    setTanggal(trx.tanggal);
    setMonthId(trx.monthId);
    setKategori(trx.kategori);
    setJudul(trx.judul);
    setNominal(String(trx.nominal));
    setKeterangan(trx.keterangan);
    setBuktiCatatan(trx.buktiCatatan || '');
    setFotoNota(trx.fotoNota || '');
    setPenanggungJawab(trx.penanggungJawab);
    setFormError('');
    setTouchedFields({});
    setSubmitAttempted(false);
    setFormOpen(true);
  };

  const handleNotaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setCompressingNota(true);
    try {
      const compressed = await compressImageToDataUrl(file, 600, 0.7);
      setFotoNota(compressed);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal mengompresi foto nota.'
      );
    } finally {
      setCompressingNota(false);
    }
  };

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...transactions]
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.createdAt.localeCompare(a.createdAt))
      .filter((t) => {
        const matchQuery =
          !q ||
          t.judul.toLowerCase().includes(q) ||
          t.keterangan.toLowerCase().includes(q) ||
          t.penanggungJawab.toLowerCase().includes(q) ||
          (t.buktiCatatan || '').toLowerCase().includes(q);
        const matchType = typeFilter === 'semua' || t.jenis === typeFilter;
        const matchCat = categoryFilter === 'semua' || t.kategori === categoryFilter;
        const matchMonth = monthFilter === 'semua' || t.monthId === monthFilter;
        return matchQuery && matchType && matchCat && matchMonth;
      });
  }, [transactions, searchQuery, typeFilter, categoryFilter, monthFilter]);

  useEffect(() => {
    const visibleSet = new Set(filteredTransactions.map((t) => t.id));
    setSelectedIds((prev) => {
      const next = new Set(Array.from(prev).filter((id) => visibleSet.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [filteredTransactions]);

  const allVisibleSelected =
    filteredTransactions.length > 0 &&
    filteredTransactions.every((t) => selectedIds.has(t.id));

  const someVisibleSelected =
    filteredTransactions.some((t) => selectedIds.has(t.id)) && !allVisibleSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredTransactions.map((t) => t.id)));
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

  const filteredTotals = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    for (const t of filteredTransactions) {
      if (t.jenis === 'pemasukan') masuk += t.nominal;
      else keluar += t.nominal;
    }
    return { masuk, keluar };
  }, [filteredTransactions]);

  const parsedNominal = Number(nominal);
  const isInsufficientSaldo =
    jenis === 'pengeluaran' &&
    Boolean(nominal) &&
    Number.isFinite(parsedNominal) &&
    parsedNominal > availableSaldoForForm;

  const fieldErrors = {
    tanggal: !tanggal ? 'Tanggal transaksi wajib diisi.' : '',
    nominal: !nominal.trim()
      ? 'Nominal transaksi wajib diisi.'
      : !Number.isFinite(parsedNominal) || parsedNominal <= 0
      ? 'Nominal harus berupa angka lebih besar dari Rp 0.'
      : isInsufficientSaldo
      ? 'Transaksi ditolak: Saldo kas tidak mencukupi.'
      : '',
    judul: !judul.trim() ? 'Judul transaksi wajib diisi.' : '',
    penanggungJawab: !penanggungJawab.trim()
      ? 'Nama penanggung jawab wajib diisi.'
      : '',
  };

  const hasRequiredFieldsFilled =
    Boolean(tanggal) &&
    Boolean(nominal.trim()) &&
    Number.isFinite(parsedNominal) &&
    parsedNominal > 0 &&
    Boolean(judul.trim()) &&
    Boolean(penanggungJawab.trim());

  const handleSaveTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    setFormError('');

    if (isInsufficientSaldo) {
      setFormError('Transaksi ditolak: Saldo kas tidak mencukupi.');
      return;
    }

    if (
      fieldErrors.tanggal ||
      fieldErrors.nominal ||
      fieldErrors.judul ||
      fieldErrors.penanggungJawab
    ) {
      setFormError(
        fieldErrors.nominal ||
          fieldErrors.judul ||
          fieldErrors.tanggal ||
          fieldErrors.penanggungJawab
      );
      return;
    }

    const payload: Omit<Transaction, 'id' | 'createdAt'> = {
      tanggal,
      monthId: monthId || tanggal.slice(0, 7),
      jenis,
      kategori,
      judul: judul.trim(),
      keterangan: keterangan.trim() || '-',
      nominal: Math.round(parsedNominal),
      penanggungJawab: penanggungJawab.trim(),
      buktiCatatan: buktiCatatan.trim() || undefined,
      fotoNota: fotoNota || undefined,
    };

    if (editingTrx) {
      onUpdateTransaction(editingTrx.id, payload);
    } else {
      onCreateTransaction(payload);
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header Summary Card */}
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Buku Kas Pemasukan, Pengeluaran & Foto Nota
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            Menampilkan {filteredTransactions.length} transaksi · Pemasukan{' '}
            <span className="font-semibold text-emerald-700">
              {formatRupiah(filteredTotals.masuk)}
            </span>{' '}
            · Pengeluaran{' '}
            <span className="font-semibold text-slate-900">
              {formatRupiah(filteredTotals.keluar)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={() =>
              exportTransactionsToCSV(
                filteredTransactions,
                `transaksi-kas-pplg1-${new Date().toISOString().slice(0, 10)}.csv`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Ekspor CSV
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak
          </button>

          {canEdit && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Transaksi
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 xl:flex-row xl:items-center xl:justify-between no-print">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul, nota, atau penginput..."
              className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter kategori"
            className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
          >
            <option value="semua">Semua Kategori</option>
            {TRANSACTION_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter bulan"
            className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
          >
            <option value="semua">Semua Bulan (Jul–Nov)</option>
            {[...CLASS_XII_MONTHS].reverse().map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 self-start rounded-md bg-slate-100 p-1 xl:self-auto">
          {(
            [
              { id: 'semua', label: 'Semua' },
              { id: 'pemasukan', label: 'Pemasukan' },
              { id: 'pengeluaran', label: 'Pengeluaran' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                typeFilter === tab.id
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
      {canEdit && selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 no-print">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
            <span className="tabular-nums">{selectedIds.size} transaksi dipilih</span>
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
            <button
              type="button"
              onClick={() => setShowBulkCatModal(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <Tag className="h-3.5 w-3.5" />
              Ubah Kategori
            </button>

            <button
              type="button"
              onClick={() => {
                onBulkDeleteTransactions(Array.from(selectedIds));
                setSelectedIds(new Set());
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus Data Terpilih
            </button>
          </div>
        </div>
      )}

      {/* Transactions Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                {canEdit && (
                  <th className="w-10 px-4 py-3 text-center no-print">
                    <input
                      ref={selectAllRef}
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={handleToggleSelectAll}
                      aria-label="Pilih semua transaksi"
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                    />
                  </th>
                )}
                <th className="px-4 py-3 whitespace-nowrap">Tanggal</th>
                <th className="px-4 py-3">Transaksi & Bukti Nota</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Jenis</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Nominal</th>
                <th className="px-4 py-3 text-right no-print">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td
                    colSpan={canEdit ? 7 : 6}
                    className="px-6 py-12 text-center text-sm text-slate-500"
                  >
                    Tidak ada transaksi yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((trx) => {
                  const isMasuk = trx.jenis === 'pemasukan';
                  const isSelected = selectedIds.has(trx.id);

                  return (
                    <tr
                      key={trx.id}
                      className={`transition-colors ${
                        isSelected ? 'bg-emerald-50/40' : 'hover:bg-slate-50'
                      }`}
                    >
                      {canEdit && (
                        <td className="px-4 py-3 text-center no-print">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleRow(trx.id)}
                            aria-label={`Pilih ${trx.judul}`}
                            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                          />
                        </td>
                      )}

                      <td className="px-4 py-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatTanggal(trx.tanggal)}
                      </td>

                      <td className="px-4 py-3 max-w-md">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-slate-900">{trx.judul}</p>
                          {trx.fotoNota && (
                            <button
                              type="button"
                              onClick={() => onSetSelectedTransactionModal(trx)}
                              title="Lihat Foto Nota"
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline whitespace-nowrap shrink-0"
                            >
                              <FileImage className="h-3.5 w-3.5" />
                              Nota
                            </button>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {trx.penanggungJawab}
                          {trx.buktiCatatan ? ` · ${trx.buktiCatatan}` : ''}
                        </p>
                      </td>

                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {trx.kategori}
                      </td>

                      <td className="px-4 py-3 text-xs font-semibold whitespace-nowrap">
                        <span className={isMasuk ? 'text-emerald-700' : 'text-red-600'}>
                          {isMasuk ? 'Pemasukan' : 'Pengeluaran'}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap">
                        <span className={isMasuk ? 'text-emerald-700' : 'text-slate-900'}>
                          {isMasuk ? '+' : '-'}
                          {formatRupiah(trx.nominal)}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap no-print">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onSetSelectedTransactionModal(trx)}
                            className="rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                            aria-label={`Lihat rincian ${trx.judul}`}
                            title="Lihat Rincian & Foto Nota"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          {canEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(trx)}
                                className="rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                                aria-label={`Edit ${trx.judul}`}
                                title="Edit Transaksi"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteTransaction(trx.id)}
                                className="rounded p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                aria-label={`Hapus ${trx.judul}`}
                                title="Hapus Transaksi"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Transaction Modal (With Compressed Foto Nota Upload) */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                {editingTrx ? 'Edit Transaksi Kas' : 'Catat Transaksi Kas Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTransaction} className="mt-4 space-y-4">
              {formError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1 rounded-md bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setJenis('pemasukan');
                    if (
                      kategori === 'Alat Tulis & Spidol' ||
                      kategori === 'Fotokopi & Modul'
                    ) {
                      setKategori('Iuran Kas Mingguan');
                    }
                  }}
                  className={`rounded py-2 text-xs font-semibold transition-colors ${
                    jenis === 'pemasukan'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pemasukan (+)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setJenis('pengeluaran');
                    if (
                      kategori === 'Iuran Kas Mingguan' ||
                      kategori === 'Iuran Kas Bulanan'
                    ) {
                      setKategori('Alat Tulis & Spidol');
                    }
                  }}
                  className={`rounded py-2 text-xs font-semibold transition-colors ${
                    jenis === 'pengeluaran'
                      ? 'bg-white text-red-600 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pengeluaran (-)
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Tanggal *
                  </label>
                  <input
                    type="date"
                    value={tanggal}
                    onBlur={() => setTouchedFields((p) => ({ ...p, tanggal: true }))}
                    onChange={(e) => {
                      setTanggal(e.target.value);
                      if (e.target.value.length >= 7) {
                        setMonthId(e.target.value.slice(0, 7));
                      }
                    }}
                    className={`mt-1.5 block w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${
                      (submitAttempted || touchedFields.tanggal) && fieldErrors.tanggal
                        ? 'border-red-400 focus:border-red-600'
                        : 'border-slate-200 focus:border-emerald-600'
                    }`}
                  />
                  {(submitAttempted || touchedFields.tanggal) && fieldErrors.tanggal && (
                    <p className="mt-1 text-[11px] font-medium text-red-600">
                      {fieldErrors.tanggal}
                    </p>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Nominal (Rp) *
                    </label>
                    {jenis === 'pengeluaran' && (
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        Saldo: {formatRupiah(availableSaldoForForm)}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={nominal}
                    onBlur={() => setTouchedFields((p) => ({ ...p, nominal: true }))}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
                      setNominal(digitsOnly);
                      setFormError('');
                    }}
                    placeholder="Contoh: 50000"
                    className={`mt-1.5 block w-full rounded-md border px-3 py-2 text-sm tabular-nums focus:outline-none ${
                      isInsufficientSaldo ||
                      ((submitAttempted || touchedFields.nominal) && fieldErrors.nominal)
                        ? 'border-red-400 focus:border-red-600'
                        : 'border-slate-200 focus:border-emerald-600'
                    }`}
                  />
                  {(isInsufficientSaldo ||
                    ((submitAttempted || touchedFields.nominal) && fieldErrors.nominal)) && (
                    <p className="mt-1 text-[11px] font-medium text-red-600">
                      {isInsufficientSaldo
                        ? 'Transaksi ditolak: Saldo kas tidak mencukupi.'
                        : fieldErrors.nominal}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Kategori</label>
                  <select
                    value={kategori}
                    onChange={(e) => setKategori(e.target.value as TransactionCategory)}
                    className="mt-1.5 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    {TRANSACTION_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Bulan Pembukuan
                  </label>
                  <select
                    value={monthId}
                    onChange={(e) => setMonthId(e.target.value)}
                    className="mt-1.5 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    {[...CLASS_XII_MONTHS].reverse().map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Judul Transaksi *
                </label>
                <input
                  type="text"
                  value={judul}
                  onBlur={() => setTouchedFields((p) => ({ ...p, judul: true }))}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder="Contoh: Pembelian Penghapus & Tinta Spidol"
                  className={`mt-1.5 block w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${
                    (submitAttempted || touchedFields.judul) && fieldErrors.judul
                      ? 'border-red-400 focus:border-red-600'
                      : 'border-slate-200 focus:border-emerald-600'
                  }`}
                />
                {(submitAttempted || touchedFields.judul) && fieldErrors.judul && (
                  <p className="mt-1 text-[11px] font-medium text-red-600">
                    {fieldErrors.judul}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Keterangan Detail
                </label>
                <textarea
                  rows={2}
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  placeholder="Jelaskan detail item, jumlah unit, atau tujuan penggunaan dana..."
                  className="mt-1.5 block w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Nomor Nota / Referensi
                  </label>
                  <input
                    type="text"
                    value={buktiCatatan}
                    onChange={(e) => setBuktiCatatan(e.target.value)}
                    placeholder="Contoh: Struk Toko ATK #INV-204"
                    className="mt-1.5 block w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Penanggung Jawab *
                  </label>
                  <input
                    type="text"
                    value={penanggungJawab}
                    onBlur={() =>
                      setTouchedFields((p) => ({ ...p, penanggungJawab: true }))
                    }
                    onChange={(e) => setPenanggungJawab(e.target.value)}
                    className={`mt-1.5 block w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${
                      (submitAttempted || touchedFields.penanggungJawab) &&
                      fieldErrors.penanggungJawab
                        ? 'border-red-400 focus:border-red-600'
                        : 'border-slate-200 focus:border-emerald-600'
                    }`}
                  />
                  {(submitAttempted || touchedFields.penanggungJawab) &&
                    fieldErrors.penanggungJawab && (
                      <p className="mt-1 text-[11px] font-medium text-red-600">
                        {fieldErrors.penanggungJawab}
                      </p>
                    )}
                </div>
              </div>

              {/* Upload Foto Nota / Struk */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700">
                    Lampirkan Foto Struk / Nota (Opsional · Otomatis Kompres)
                  </label>
                  {fotoNota && (
                    <button
                      type="button"
                      onClick={() => setFotoNota('')}
                      className="text-[11px] font-medium text-red-600 hover:underline"
                    >
                      Hapus Foto
                    </button>
                  )}
                </div>
                <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-slate-300 bg-slate-50/50 px-4 py-3 text-xs text-slate-600 hover:border-emerald-600">
                  {compressingNota ? (
                    <span>Mengompresi gambar nota...</span>
                  ) : fotoNota ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={fotoNota}
                        alt="Preview nota"
                        className="h-12 w-16 rounded border border-slate-200 object-cover"
                      />
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                        <ImagePlus className="h-3.5 w-3.5" />
                        Ganti foto nota
                      </span>
                    </div>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 text-slate-400" />
                      <span>Pilih foto struk/nota (JPG/PNG)</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleNotaUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={compressingNota || !hasRequiredFieldsFilled || isInsufficientSaldo}
                  className="rounded-md bg-emerald-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                >
                  {editingTrx ? 'Simpan Perubahan' : 'Simpan Transaksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Category Modal */}
      {showBulkCatModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-base font-semibold text-slate-900">
              Ubah Kategori ({selectedIds.size} Transaksi)
            </h3>
            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700">
                Kategori Baru
              </label>
              <select
                value={bulkCatTarget}
                onChange={(e) => setBulkCatTarget(e.target.value as TransactionCategory)}
                className="mt-1.5 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                {TRANSACTION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkCatModal(false)}
                className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onBulkUpdateCategory(Array.from(selectedIds), bulkCatTarget);
                  setShowBulkCatModal(false);
                  setSelectedIds(new Set());
                }}
                className="rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                Terapkan Kategori
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Detail & Foto Nota Lightbox Modal (Accessible to All Roles) */}
      {selectedTransactionModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  {selectedTransactionModal.jenis === 'pemasukan'
                    ? 'Rincian Pemasukan Kas'
                    : 'Rincian & Foto Nota Pengeluaran'}
                </p>
                <h3 className="mt-0.5 text-base font-semibold text-slate-900">
                  {selectedTransactionModal.judul}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onSetSelectedTransactionModal(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-xs text-slate-500">Nominal</span>
                <span
                  className={`text-lg font-bold tabular-nums ${
                    selectedTransactionModal.jenis === 'pemasukan'
                      ? 'text-emerald-700'
                      : 'text-slate-900'
                  }`}
                >
                  {selectedTransactionModal.jenis === 'pemasukan' ? '+' : '-'}
                  {formatRupiah(selectedTransactionModal.nominal)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-slate-500">Tanggal</p>
                  <p className="mt-0.5 font-medium text-slate-900 tabular-nums">
                    {formatTanggal(selectedTransactionModal.tanggal)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Kategori</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {selectedTransactionModal.kategori}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Penanggung Jawab</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {selectedTransactionModal.penanggungJawab}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Referensi Nota</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {selectedTransactionModal.buktiCatatan || '-'}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-500">Keterangan Transaksi</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  {selectedTransactionModal.keterangan}
                </p>
              </div>

              {selectedTransactionModal.fotoNota && (
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs font-medium text-slate-700 mb-2">
                    Lampiran Foto Nota / Struk
                  </p>
                  <div className="overflow-hidden rounded-md border border-slate-200 bg-slate-50 p-2 flex justify-center">
                    <img
                      src={selectedTransactionModal.fotoNota}
                      alt={`Foto nota ${selectedTransactionModal.judul}`}
                      className="max-h-64 w-auto object-contain"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => onSetSelectedTransactionModal(null)}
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
