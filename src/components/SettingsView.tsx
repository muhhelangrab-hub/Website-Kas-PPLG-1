import React, { useState } from 'react';
import { KeyRound, RotateCcw, Save, Shield, Trash2, X } from 'lucide-react';
import { KasSettings, UserAccount, UserRole } from '../types/kas';
import { formatRupiah, getRoleLabel } from '../utils/format';
import { CLASS_XII_MONTHS } from '../utils/months';

interface SettingsViewProps {
  currentUser: UserAccount;
  settings: KasSettings;
  accounts: UserAccount[];
  onSaveSettings: (next: KasSettings) => void;
  onUpdateAccountRole: (accountId: string, role: UserRole) => void;
  onAdminResetPassword: (accountId: string, newPassword: string) => void;
  onDeleteAccount: (accountId: string) => void;
  onResetAllData: () => void;
}

export function SettingsView({
  currentUser,
  settings,
  accounts,
  onSaveSettings,
  onUpdateAccountRole,
  onAdminResetPassword,
  onDeleteAccount,
  onResetAllData,
}: SettingsViewProps) {
  const [namaKelas, setNamaKelas] = useState(settings.namaKelas);
  const [waliKelas, setWaliKelas] = useState(settings.waliKelas);
  const [ketuaKelas, setKetuaKelas] = useState(settings.ketuaKelas);
  const [nominalMingguan, setNominalMingguan] = useState(
    String(settings.nominalPerMinggu)
  );
  const [nominalBulanan, setNominalBulanan] = useState(
    String(settings.nominalPerBulan)
  );
  const [bulanAktifId, setBulanAktifId] = useState(settings.bulanAktifId);
  const [tahunAjaranAktif, setTahunAjaranAktif] = useState(settings.tahunAjaranAktif);

  // Admin reset password modal
  const [resetTargetAcc, setResetTargetAcc] = useState<UserAccount | null>(null);
  const [resetPassValue, setResetPassValue] = useState('');
  const [resetPassErr, setResetPassErr] = useState('');

  if (currentUser.role !== 'ketua_kelas') {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
        <Shield className="mx-auto h-8 w-8 text-slate-400" />
        <h2 className="mt-3 text-base font-semibold text-slate-900">
          Akses Terbatas untuk Ketua Kelas
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Pengaturan kas, manajemen akun, dan reset password siswa hanya dapat diakses oleh Ketua Kelas (Muhammad Elang Rabbani).
        </p>
      </div>
    );
  }

  const parsedMingguan = Number(nominalMingguan);
  const parsedBulanan = Number(nominalBulanan);

  const settingsErrors = {
    namaKelas: !namaKelas.trim() ? 'Nama kelas wajib diisi.' : '',
    waliKelas: !waliKelas.trim() ? 'Nama wali kelas wajib diisi.' : '',
    ketuaKelas: !ketuaKelas.trim() ? 'Nama ketua kelas wajib diisi.' : '',
    nominalMingguan:
      !nominalMingguan.trim()
        ? 'Nominal per minggu wajib diisi.'
        : !Number.isFinite(parsedMingguan) || parsedMingguan <= 0
        ? 'Nominal harus lebih dari Rp 0.'
        : '',
    nominalBulanan:
      !nominalBulanan.trim()
        ? 'Nominal per bulan wajib diisi.'
        : !Number.isFinite(parsedBulanan) || parsedBulanan <= 0
        ? 'Nominal harus lebih dari Rp 0.'
        : '',
    tahunAjaranAktif: !tahunAjaranAktif.trim() ? 'Tahun ajaran wajib diisi.' : '',
  };

  const isSettingsValid =
    !settingsErrors.namaKelas &&
    !settingsErrors.waliKelas &&
    !settingsErrors.ketuaKelas &&
    !settingsErrors.nominalMingguan &&
    !settingsErrors.nominalBulanan &&
    !settingsErrors.tahunAjaranAktif;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSettingsValid) return;
    onSaveSettings({
      namaKelas: namaKelas.trim(),
      waliKelas: waliKelas.trim(),
      ketuaKelas: ketuaKelas.trim(),
      nominalPerMinggu: parsedMingguan,
      nominalPerBulan: parsedBulanan,
      bulanAktifId,
      tahunAjaranAktif: tahunAjaranAktif.trim(),
    });
  };

  const handleConfirmAdminReset = (e: React.FormEvent) => {
    e.preventDefault();
    setResetPassErr('');
    if (!resetTargetAcc) return;
    if (resetPassValue.length < 6) {
      setResetPassErr('Kata sandi baru minimal 6 karakter.');
      return;
    }
    onAdminResetPassword(resetTargetAcc.id, resetPassValue);
    setResetTargetAcc(null);
    setResetPassValue('');
  };

  return (
    <div className="space-y-6">
      {/* Kas Rules & Identity Settings */}
      <form
        onSubmit={handleSubmit}
        className="rounded-lg border border-slate-200 bg-white p-6 space-y-5"
      >
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Pengaturan Kas & Bulan Aktif Berjalan
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Atur nominal wajib iuran kas mingguan/bulanan dan bulan aktif default di dashboard.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">Nama Kelas *</label>
            <input
              type="text"
              value={namaKelas}
              onChange={(e) => setNamaKelas(e.target.value)}
              className={`mt-1.5 block w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${
                settingsErrors.namaKelas
                  ? 'border-red-400 focus:border-red-600'
                  : 'border-slate-200 focus:border-emerald-600'
              }`}
            />
            {settingsErrors.namaKelas && (
              <p className="mt-1 text-[11px] font-medium text-red-600">
                {settingsErrors.namaKelas}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Wali Kelas *</label>
            <input
              type="text"
              value={waliKelas}
              onChange={(e) => setWaliKelas(e.target.value)}
              className={`mt-1.5 block w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${
                settingsErrors.waliKelas
                  ? 'border-red-400 focus:border-red-600'
                  : 'border-slate-200 focus:border-emerald-600'
              }`}
            />
            {settingsErrors.waliKelas && (
              <p className="mt-1 text-[11px] font-medium text-red-600">
                {settingsErrors.waliKelas}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Ketua Kelas *</label>
            <input
              type="text"
              value={ketuaKelas}
              onChange={(e) => setKetuaKelas(e.target.value)}
              className={`mt-1.5 block w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${
                settingsErrors.ketuaKelas
                  ? 'border-red-400 focus:border-red-600'
                  : 'border-slate-200 focus:border-emerald-600'
              }`}
            />
            {settingsErrors.ketuaKelas && (
              <p className="mt-1 text-[11px] font-medium text-red-600">
                {settingsErrors.ketuaKelas}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Nominal per Minggu (Rp) *
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={nominalMingguan}
              onChange={(e) => setNominalMingguan(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Contoh: 5000"
              className={`mt-1.5 block w-full rounded-md border px-3 py-2 text-sm tabular-nums focus:outline-none ${
                settingsErrors.nominalMingguan
                  ? 'border-red-400 focus:border-red-600'
                  : 'border-slate-200 focus:border-emerald-600'
              }`}
            />
            {settingsErrors.nominalMingguan ? (
              <p className="mt-1 text-[11px] font-medium text-red-600">
                {settingsErrors.nominalMingguan}
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                Saat ini: {formatRupiah(parsedMingguan || 0)}/minggu
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Nominal per Bulan (Rp) *
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={nominalBulanan}
              onChange={(e) => setNominalBulanan(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Contoh: 20000"
              className={`mt-1.5 block w-full rounded-md border px-3 py-2 text-sm tabular-nums focus:outline-none ${
                settingsErrors.nominalBulanan
                  ? 'border-red-400 focus:border-red-600'
                  : 'border-slate-200 focus:border-emerald-600'
              }`}
            />
            {settingsErrors.nominalBulanan ? (
              <p className="mt-1 text-[11px] font-medium text-red-600">
                {settingsErrors.nominalBulanan}
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                Saat ini: {formatRupiah(parsedBulanan || 0)}/bulan
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Bulan Berjalan Aktif
            </label>
            <select
              value={bulanAktifId}
              onChange={(e) => setBulanAktifId(e.target.value)}
              className="mt-1.5 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            >
              {[...CLASS_XII_MONTHS].reverse().map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} (Kelas {m.tingkat})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Tahun Ajaran *</label>
            <input
              type="text"
              value={tahunAjaranAktif}
              onChange={(e) => setTahunAjaranAktif(e.target.value)}
              className={`mt-1.5 block w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${
                settingsErrors.tahunAjaranAktif
                  ? 'border-red-400 focus:border-red-600'
                  : 'border-slate-200 focus:border-emerald-600'
              }`}
            />
            {settingsErrors.tahunAjaranAktif && (
              <p className="mt-1 text-[11px] font-medium text-red-600">
                {settingsErrors.tahunAjaranAktif}
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={!isSettingsValid}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan Pengaturan
          </button>
        </div>
      </form>

      {/* Account Management & Password Reset (Ketua Kelas Super Admin) */}
      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="text-base font-semibold text-slate-900">
            Manajemen Akun & Reset Password ({accounts.length} Terdaftar)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Ubah hak akses akun atau reset kata sandi siswa jika ada anggota yang lupa password.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-5 py-3">Nama Pengguna</th>
                <th className="px-5 py-3">Username</th>
                <th className="px-5 py-3">Peran (Role)</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accounts.map((acc) => {
                const isSelf = acc.id === currentUser.id;
                const isProtectedCore =
                  acc.id === 'acc-ketua-1' || acc.id === 'acc-wali-1';

                return (
                  <tr key={acc.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {acc.nama}{' '}
                      {isSelf && (
                        <span className="text-xs font-semibold text-emerald-700">
                          (Akun Aktif)
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600 tabular-nums-mono">
                      {acc.username}
                    </td>
                    <td className="px-5 py-3">
                      {isProtectedCore ? (
                        <span className="text-xs font-semibold text-slate-700">
                          {getRoleLabel(acc.role)}
                        </span>
                      ) : (
                        <select
                          value={acc.role}
                          onChange={(e) =>
                            onUpdateAccountRole(acc.id, e.target.value as UserRole)
                          }
                          aria-label={`Ubah role ${acc.nama}`}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
                        >
                          <option value="siswa">Siswa</option>
                          <option value="bendahara">Bendahara</option>
                          <option value="ketua_kelas">Ketua Kelas</option>
                        </select>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setResetTargetAcc(acc);
                            setResetPassValue('');
                            setResetPassErr('');
                          }}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Reset Password
                        </button>

                        {!isProtectedCore && !isSelf && (
                          <button
                            type="button"
                            onClick={() => onDeleteAccount(acc.id)}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Hapus
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reset Data Demo Button (Ketua Kelas Only) */}
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Reset Data ke Awal Presentasi
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Mengembalikan seluruh data siswa (Juli–Oktober 2026 lunas, November bervariasi), transaksi, antrean QRIS, log aktivitas, forum laporan, dan akun siswa tambahan ke kondisi awal demo.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetAllData}
          className="inline-flex items-center gap-1.5 self-start rounded-md border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-600 hover:text-white sm:self-center whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Data ke Awal Presentasi
        </button>
      </div>

      {/* Admin Reset Password Modal */}
      {resetTargetAcc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                Reset Kata Sandi
              </h3>
              <button
                type="button"
                onClick={() => setResetTargetAcc(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmAdminReset} className="mt-4 space-y-4">
              <p className="text-xs text-slate-600">
                Atur kata sandi baru untuk akun{' '}
                <strong className="font-semibold text-slate-900">
                  {resetTargetAcc.nama}
                </strong>{' '}
                ({resetTargetAcc.username}).
              </p>

              {resetPassErr && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {resetPassErr}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Kata Sandi Baru (min. 6 karakter)
                </label>
                <input
                  type="text"
                  value={resetPassValue}
                  onChange={(e) => setResetPassValue(e.target.value)}
                  placeholder="Contoh: PPLG1Baru2026"
                  className="mt-1.5 block w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTargetAcc(null)}
                  className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
                >
                  Simpan Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
